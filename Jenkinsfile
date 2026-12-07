pipeline {
    agent any

    tools {
        nodejs 'NodeJS22'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 45, unit: 'MINUTES')
    }

    parameters {
        booleanParam(
            name: 'DEPLOY_LOCAL',
            defaultValue: false,
            description: 'Deploy to local Minikube after successful CI'
        )

        booleanParam(
            name: 'DEPLOY_AWS',
            defaultValue: false,
            description: 'Deploy to AWS EKS after successful CI'
        )

        string(
            name: 'PAYPAL_CLIENT_ID',
            defaultValue: '',
            description: 'PayPal Sandbox public client ID'
        )
    }

    environment {
        PATH = "/usr/local/bin:/usr/bin:/bin:/snap/bin:${env.PATH}"
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm

                script {
                    def shortCommit = sh(
                        script: 'git rev-parse --short HEAD',
                        returnStdout: true
                    ).trim()

                    env.IMAGE_TAG = "ci-${env.BUILD_NUMBER}-${shortCommit}"
                }
            }
        }

        stage('Verify Tools') {
            steps {
                sh '''
                    git --version
                    node --version
                    npm --version
                    docker --version
                    /usr/local/bin/gitleaks version
                    trivy --version
                    kubectl version --client
                    helm version
                    aws --version
                '''
            }
        }

        stage('Secret Scan') {
            steps {
                sh '''
                    /usr/local/bin/gitleaks git \
                      --redact --log-opts="--all" .
                '''
            }
        }

        stage('Backend Tests') {
            steps {
                dir('backend') {
                    sh '''
                        npm ci
                        npm test
                        npm audit --omit=dev --audit-level=high
                    '''
                }
            }
        }

        stage('Customer Quality Checks') {
            steps {
                dir('customer-frontend') {
                    sh '''
                        npm ci
                        npm run lint
                        npm run build
                    '''
                }
            }
        }

        stage('Vendor Quality Checks') {
            steps {
                dir('vendor-dashboard') {
                    sh '''
                        npm ci
                        npm run lint
                        npm run build
                    '''
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build --pull \
                      -t eatify-backend:$IMAGE_TAG backend/

                    docker build --pull \
                      --build-arg VITE_API_URL=/api \
                      --build-arg VITE_PAYPAL_CLIENT_ID="$PAYPAL_CLIENT_ID" \
                      -t eatify-customer:$IMAGE_TAG customer-frontend/

                    docker build --pull \
                      -t eatify-vendor:$IMAGE_TAG vendor-dashboard/
                '''
            }
        }

        stage('Container Tests') {
            steps {
                sh '''
                    docker run --rm --network none \
                      --entrypoint node \
                      eatify-backend:$IMAGE_TAG --test

                    bash security/scripts/test-frontend-container.sh \
                      eatify-customer:$IMAGE_TAG

                    bash security/scripts/test-frontend-container.sh \
                      eatify-vendor:$IMAGE_TAG
                '''
            }
        }

        stage('Container Security Scan') {
            steps {
                sh '''
                    mkdir -p security/reports

                    for component in backend customer vendor
                    do
                        IMAGE="eatify-$component:$IMAGE_TAG"

                        trivy image --image-src docker \
                          --scanners vuln \
                          --severity HIGH,CRITICAL \
                          --format json \
                          --timeout 10m \
                          "$IMAGE" \
                          > "security/reports/$component.json"

                        trivy image --image-src docker \
                          --scanners vuln \
                          --severity CRITICAL \
                          --exit-code 1 \
                          --timeout 10m "$IMAGE"

                        trivy image --image-src docker \
                          --scanners vuln \
                          --severity HIGH \
                          --ignore-unfixed \
                          --exit-code 1 \
                          --timeout 10m "$IMAGE"
                    done
                '''
            }
        }

        stage('Validate Helm') {
            steps {
                sh '''
                    helm lint helm/eatify \
                      -f helm/eatify/values-local.yaml

                    helm lint helm/eatify \
                      -f helm/eatify/values-aws.yaml
                '''
            }
        }
        stage('Deployment Preflight') {
            when {
                expression { params.DEPLOY_LOCAL }
            }
            steps {
                sh '''
                    set -e

                    test "$(kubectl config current-context)" = "minikube"

                    test -n "$PAYPAL_CLIENT_ID"

                    kubectl get deployments -n eatify

                    helm status eatify                       -n eatify --kube-context minikube

                    kubectl auth can-i patch deployments -n eatify

                    docker inspect                       --format '{{.State.Running}}' minikube |
                      grep -qx true
                '''
            }
        }

        stage('Import Images into Minikube') {
            when {
                expression { params.DEPLOY_LOCAL }
            }
            steps {
                sh '''#!/bin/bash
                    set -euo pipefail

                    for component in backend customer vendor
                    do
                        IMAGE="eatify-$component:$IMAGE_TAG"

                        docker save "$IMAGE" |
                        docker exec -i minikube ctr                           --namespace k8s.io images import -

                        docker exec minikube crictl inspecti                           "docker.io/library/$IMAGE" > /dev/null
                    done
                '''
            }
        }

        stage('Deploy and Verify') {
            when {
                expression { params.DEPLOY_LOCAL }
            }
            steps {
                sh '''#!/bin/bash
                    set -euo pipefail

                    PREVIOUS_REVISION=$(helm history eatify                       -n eatify --kube-context minikube                       -o json | python3 -c '
import json, sys
history = json.load(sys.stdin)
print(next(r["revision"] for r in reversed(history)
           if r["status"] == "deployed"))
')

                    echo "Previous revision: $PREVIOUS_REVISION"

                    helm upgrade eatify helm/eatify                       --namespace eatify                       --kube-context minikube                       -f helm/eatify/values-local.yaml                       --set-string backend.image.tag="$IMAGE_TAG"                       --set-string customer.image.tag="$IMAGE_TAG"                       --set-string vendor.image.tag="$IMAGE_TAG"                       --rollback-on-failure                       --wait --timeout 5m

                    verify_release() {
                        for deployment in backend customer-frontend vendor-dashboard
                        do
                            kubectl --context minikube                               rollout status deployment/$deployment                               -n eatify --timeout=120s || return 1
                        done

                        for url in                           http://eatify.test/                           http://vendor.eatify.test/                           http://eatify.test/api/health/live                           http://eatify.test/api/health/ready                           http://vendor.eatify.test/api/health/ready                           http://eatify.test/uploads/1770116606827-.png
                        do
                            echo "Checking $url"

                            curl --fail --silent --show-error                               --retry 5 --retry-delay 3                               --max-time 15                               -o /dev/null "$url" || return 1
                        done
                    }

                    if ! verify_release; then
                        echo "Verification failed. Rolling back."

                        helm rollback eatify "$PREVIOUS_REVISION"                           -n eatify                           --kube-context minikube                           --wait --timeout 5m

                        verify_release || echo "Rollback verification failed"

                        exit 1
                    fi

                    echo "Deployment verification successful"

                    kubectl --context minikube get pods -n eatify

                    helm list -n eatify --kube-context minikube
                '''
            }
        }


        stage('Deploy to AWS EKS') {
            when {
                expression { params.DEPLOY_AWS }
            }

            steps {
                withCredentials([
                    file(
                        credentialsId: 'eatify-aws-session',
                        variable: 'AWS_SHARED_CREDENTIALS_FILE'
                    )
                ]) {
                    sh '''#!/bin/bash
                        set +x
                        set -euo pipefail

                        test -n "$PAYPAL_CLIENT_ID"

                        bash ci/scripts/deploy-aws.sh
                    '''
                }
            }
        }

    }

    post {
        always {
            archiveArtifacts(
                artifacts: 'security/reports/*.json',
                allowEmptyArchive: true
            )
        }

        success {
            echo "All requested pipeline stages completed successfully."
        }

        failure {
            echo "CI failed. Review the failed stage."
        }
    }
}
