#!/usr/bin/env bash

set -euo pipefail

IMAGE="${1:?Provide a frontend Docker image}"

RUN_ID="$$-$RANDOM"
NETWORK="eatify-security-test-$RUN_ID"
CONTAINER="eatify-frontend-test-$RUN_ID"
MOCK="eatify-mock-backend-$RUN_ID"

cleanup() {
    docker rm -f "$CONTAINER" "$MOCK" \
      >/dev/null 2>&1 || true

    docker network rm "$NETWORK" \
      >/dev/null 2>&1 || true
}

trap cleanup EXIT

echo "Testing image: $IMAGE"

IMAGE_USER=$(docker image inspect \
  --format '{{.Config.User}}' "$IMAGE")

test "$IMAGE_USER" = "101:101"

echo "Image default user: PASS"

docker network create "$NETWORK" >/dev/null

docker run -d \
  --name "$CONTAINER" \
  --network "$NETWORK" \
  --read-only \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=64m,mode=1777 \
  --memory 128m \
  --cpus 0.5 \
  -e BACKEND_HOST=backend \
  "$IMAGE" >/dev/null

echo "===== STARTUP WITHOUT BACKEND ====="

READY=0

for attempt in $(seq 1 30)
do
    if docker exec "$CONTAINER" \
      wget -qO /dev/null \
      http://127.0.0.1:8080/health
    then
        READY=1
        break
    fi

    sleep 1
done

if [ "$READY" != "1" ]; then
    docker logs "$CONTAINER"
    echo "ERROR: Frontend startup failed."
    exit 1
fi

echo "Startup without backend DNS: PASS"

echo "===== STATIC CONTENT ====="

docker exec "$CONTAINER" \
  wget -qO /dev/null \
  http://127.0.0.1:8080/

echo "Static content: PASS"

echo "===== RUNTIME SECURITY ====="

docker exec "$CONTAINER" sh -ec '
    test "$(id -u)" = "101"
    test "$(id -g)" = "101"

    echo "Non-root execution: PASS"

    grep -E "^(Uid|Gid|CapEff|CapBnd|NoNewPrivs|Seccomp):" \
      /proc/1/status

    grep -Eq "^CapEff:[[:space:]]+0000000000000000$" \
      /proc/1/status

    grep -Eq "^CapBnd:[[:space:]]+0000000000000000$" \
      /proc/1/status

    grep -Eq "^NoNewPrivs:[[:space:]]+1$" /proc/1/status
    grep -Eq "^Seccomp:[[:space:]]+2$" /proc/1/status

    echo "Capabilities and seccomp: PASS"

    awk '"'"'
      $2 == "/" {
          n = split($4, options, ",")
          for (i = 1; i <= n; i++) {
              if (options[i] == "ro") found = 1
          }
      }
      END { exit !found }
    '"'"' /proc/mounts

    echo "Read-only root filesystem: PASS"

    temp_file=$(mktemp /tmp/security-test.XXXXXX)

    printf "test" > "$temp_file"
    test "$(cat "$temp_file")" = "test"

    rm "$temp_file"

    echo "Writable temporary storage: PASS"
'

echo "===== BACKEND DNS RECOVERY ====="

docker run -d \
  --name "$MOCK" \
  --network "$NETWORK" \
  --network-alias backend \
  --entrypoint sh \
  --memory 64m \
  "$IMAGE" -ec '
    mkdir -p /tmp/mock/health /tmp/mock/uploads

    echo "mock-ready" > /tmp/mock/health/ready
    echo "mock-image" > /tmp/mock/uploads/test.png

    cat > /tmp/mock-nginx.conf <<CONFIG
worker_processes 1;
pid /tmp/mock-nginx.pid;
error_log /dev/stderr warn;

events {
    worker_connections 128;
}

http {
    access_log /dev/stdout;

    client_body_temp_path /tmp/mock-client-temp;
    proxy_temp_path /tmp/mock-proxy-temp;
    fastcgi_temp_path /tmp/mock-fastcgi-temp;
    uwsgi_temp_path /tmp/mock-uwsgi-temp;
    scgi_temp_path /tmp/mock-scgi-temp;

    server {
        listen 4000;
        root /tmp/mock;
    }
}
CONFIG

    exec nginx -c /tmp/mock-nginx.conf -g "daemon off;"
  ' >/dev/null

echo "===== MOCK BACKEND READINESS ====="

MOCK_READY=0

for attempt in $(seq 1 15)
do
    if docker exec "$MOCK" \
      wget -T 2 -qO /dev/null \
      http://127.0.0.1:4000/health/ready
    then
        MOCK_READY=1
        break
    fi

    sleep 1
done

if [ "$MOCK_READY" != "1" ]; then
    docker logs "$MOCK"
    echo "ERROR: Mock backend failed to start."
    exit 1
fi

echo "Mock backend readiness: PASS"

RECOVERED=0

for attempt in $(seq 1 45)
do
    RESULT=$(docker exec "$CONTAINER" \
      wget -T 3 -qO- \
      http://127.0.0.1:8080/api/health/ready \
      2>/dev/null || true)

    if [ "$RESULT" = "mock-ready" ]; then
        RECOVERED=1
        break
    fi

    sleep 2
done

if [ "$RECOVERED" != "1" ]; then
    docker logs "$CONTAINER"
    docker logs "$MOCK"
    echo "ERROR: Backend DNS recovery failed."
    exit 1
fi

echo "Dynamic DNS recovery: PASS"
echo "API proxy path: PASS"

RESULT=$(docker exec "$CONTAINER" \
  wget -qO- \
  http://127.0.0.1:8080/uploads/test.png)

test "$RESULT" = "mock-image"

echo "Uploads proxy path: PASS"

RESTARTS=$(docker inspect \
  -f '{{.RestartCount}}' "$CONTAINER")

test "$RESTARTS" = "0"

echo "Container restarts: 0"
echo "ALL FRONTEND SECURITY TESTS PASSED"
