
#!/usr/bin/env bash

set +x
set -euo pipefail
umask 077

export AWS_REGION=ap-south-1
export AWS_DEFAULT_REGION=ap-south-1
export AWS_PROFILE=default
export AWS_CONFIG_FILE=/dev/null
export AWS_EC2_METADATA_DISABLED=true
export AWS_PAGER=""

unset AWS_ACCESS_KEY_ID
unset AWS_SECRET_ACCESS_KEY
unset AWS_SESSION_TOKEN
unset AWS_DEFAULT_PROFILE

CLUSTER_NAME="eatify-dev-eks"
KUBE_CONTEXT="eatify-eks"
NAMESPACE="eatify"
RELEASE="eatify"
EXPECTED_ACCOUNT="115963246957"

: "${IMAGE_TAG:?IMAGE_TAG is required}"
: "${AWS_SHARED_CREDENTIALS_FILE:?AWS credentials are required}"

WORK_DIR=$(mktemp -d)

export KUBECONFIG="$WORK_DIR/kubeconfig"
export DOCKER_CONFIG="$WORK_DIR/docker"

mkdir -p "$DOCKER_CONFIG"

PF_PID=""

stop_forward() {
    if [[ -n "$PF_PID" ]]; then
        kill "$PF_PID" 2>/dev/null || true
        wait "$PF_PID" 2>/dev/null || true
        PF_PID=""
    fi
}

cleanup() {
    stop_forward
    rm -rf "$WORK_DIR"
}

trap cleanup EXIT

echo "=== AWS identity verification ==="

ACCOUNT_ID=$(aws sts get-caller-identity \
    --query Account --output text)

if [[ "$ACCOUNT_ID" != "$EXPECTED_ACCOUNT" ]]; then
    echo "Unexpected AWS account. Deployment aborted."
    exit 1
fi

REGISTRY="${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

echo "=== Configure temporary EKS access ==="

aws eks update-kubeconfig \
    --name "$CLUSTER_NAME" \
    --region "$AWS_REGION" \
    --alias "$KUBE_CONTEXT" \
    --kubeconfig "$KUBECONFIG"

kubectl --context "$KUBE_CONTEXT" get nodes

kubectl --context "$KUBE_CONTEXT" \
    get deployments -n "$NAMESPACE"

echo "=== Validate AWS Helm configuration ==="

helm lint helm/eatify \
    -f helm/eatify/values-aws.yaml

echo "=== Capture previous Helm revision ==="

PREVIOUS_REVISION=$(helm history "$RELEASE" \
    --namespace "$NAMESPACE" \
    --kube-context "$KUBE_CONTEXT" \
    -o json | python3 -c '
import json, sys
history = json.load(sys.stdin)
print(next(r["revision"] for r in reversed(history)
           if r["status"] == "deployed"))
')

echo "Previous revision: $PREVIOUS_REVISION"

echo "=== ECR authentication ==="

aws ecr get-login-password |
    docker login \
        --username AWS \
        --password-stdin "$REGISTRY"

echo "=== Push application images ==="

for component in backend customer vendor
do
    LOCAL_IMAGE="eatify-${component}:${IMAGE_TAG}"

    REMOTE_IMAGE="${REGISTRY}/eatify-dev/${component}:${IMAGE_TAG}"

    docker image inspect "$LOCAL_IMAGE" > /dev/null

    docker tag "$LOCAL_IMAGE" "$REMOTE_IMAGE"

    docker push "$REMOTE_IMAGE"

    aws ecr describe-images \
        --repository-name "eatify-dev/${component}" \
        --image-ids "imageTag=${IMAGE_TAG}" \
        --query 'imageDetails[0].imageDigest' \
        --output text
done

echo "=== Deploy application to AWS EKS ==="

helm upgrade "$RELEASE" helm/eatify \
    --namespace "$NAMESPACE" \
    --kube-context "$KUBE_CONTEXT" \
    -f helm/eatify/values-aws.yaml \
    --set-string backend.image.tag="$IMAGE_TAG" \
    --set-string customer.image.tag="$IMAGE_TAG" \
    --set-string vendor.image.tag="$IMAGE_TAG" \
    --rollback-on-failure \
    --wait \
    --timeout 5m

verify_url() {
    local service="$1"
    local remote_port="$2"
    local endpoint="$3"
    local port=""
    local result=1

    stop_forward

    kubectl --context "$KUBE_CONTEXT" \
        port-forward \
        -n "$NAMESPACE" \
        "svc/${service}" \
        ":${remote_port}" \
        --address 127.0.0.1 \
        > "$WORK_DIR/port-forward.log" 2>&1 &

    PF_PID=$!

    for attempt in $(seq 1 20)
    do
        port=$(sed -n \
            's/.*127\.0\.0\.1:\([0-9]*\) ->.*/\1/p' \
            "$WORK_DIR/port-forward.log" | head -1)

        if [[ -n "$port" ]]; then
            break
        fi

        if ! kill -0 "$PF_PID" 2>/dev/null; then
            break
        fi

        sleep 1
    done

    if [[ -n "$port" ]]; then
        echo "Checking ${service}${endpoint}"

        if curl --fail --silent --show-error \
            --retry 5 \
            --retry-delay 2 \
            --retry-connrefused \
            --max-time 15 \
            -o /dev/null \
            "http://127.0.0.1:${port}${endpoint}"
        then
            result=0
        fi
    else
        cat "$WORK_DIR/port-forward.log"
    fi

    stop_forward

    return "$result"
}

verify_release() {
    for deployment in backend customer-frontend vendor-dashboard
    do
        kubectl --context "$KUBE_CONTEXT" \
            rollout status "deployment/${deployment}" \
            -n "$NAMESPACE" \
            --timeout=120s || return 1
    done

    verify_url backend 4000 /api/health/live || return 1
    verify_url backend 4000 /api/health/ready || return 1

    verify_url customer-frontend 80 / || return 1
    verify_url customer-frontend 80 /api/health/ready || return 1

    verify_url vendor-dashboard 80 / || return 1
    verify_url vendor-dashboard 80 /api/health/ready || return 1
}

echo "=== Application health verification ==="

if ! verify_release; then
    echo "Health verification failed. Starting rollback."

    helm rollback "$RELEASE" "$PREVIOUS_REVISION" \
        --namespace "$NAMESPACE" \
        --kube-context "$KUBE_CONTEXT" \
        --wait \
        --timeout 5m

    if verify_release; then
        echo "Previous release restored successfully."
    else
        echo "Rollback verification failed. Manual investigation required."
    fi

    exit 1
fi

echo "=== Final deployment status ==="

kubectl --context "$KUBE_CONTEXT" \
    get deployments,pods,hpa -n "$NAMESPACE"

helm list \
    --namespace "$NAMESPACE" \
    --kube-context "$KUBE_CONTEXT"

echo "AWS deployment completed successfully."
echo "Deployed image tag: $IMAGE_TAG"
