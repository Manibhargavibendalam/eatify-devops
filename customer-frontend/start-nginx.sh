#!/bin/sh

set -eu

DNS_RESOLVER=$(awk '
    $1 == "nameserver" {
        print $2
        exit
    }
' /etc/resolv.conf)

BACKEND_HOST="${BACKEND_HOST:-backend}"

if [ -z "$DNS_RESOLVER" ]; then
    echo "ERROR: DNS resolver not found" >&2
    exit 1
fi

case "$DNS_RESOLVER" in
    *[!0-9.]*)
        echo "ERROR: Unsupported DNS resolver" >&2
        exit 1
        ;;
esac

case "$BACKEND_HOST" in
    ""|*[!a-zA-Z0-9.-]*)
        echo "ERROR: Invalid backend hostname" >&2
        exit 1
        ;;
esac

umask 027

cat > /tmp/backend-upstream.conf <<CONFIG
resolver ${DNS_RESOLVER} valid=10s ipv6=off;
resolver_timeout 5s;

upstream eatify_backend {
    zone eatify_backend 64k;
    server ${BACKEND_HOST}:4000 resolve;
}
CONFIG

echo "Starting non-root Nginx"

exec nginx -g 'daemon off;'
