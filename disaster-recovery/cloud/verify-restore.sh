#!/usr/bin/env bash

set -euo pipefail
umask 077

CONTEXT="eatify-eks"
NAMESPACE="eatify"
CONTAINER="eatify-cloud-restore"

REPORT_DIR="$HOME/eatify-backups/cloud/reports"

mkdir -p "$REPORT_DIR"
chmod 700 "$REPORT_DIR"

TEMP_DIR=$(mktemp -d)

cleanup() {
    rm -rf -- "$TEMP_DIR"
}

trap cleanup EXIT

echo "=== Checking recovery container ==="

test "$(docker inspect \
    --format '{{.State.Running}}' "$CONTAINER")" = "true"

test "$(docker inspect \
    --format '{{.HostConfig.NetworkMode}}' "$CONTAINER")" = "none"

echo "Recovery container isolation: PASS"

echo "=== Reading cloud database fingerprints ==="

kubectl --context "$CONTEXT" \
    exec -i -n "$NAMESPACE" deployment/backend -- node \
    > "$TEMP_DIR/source.json" <<'JS'

(async () => {
    const mongoose = require("mongoose");
    const { EJSON } = require("bson");
    const { createHash } = require("node:crypto");

    function canonical(value) {
        if (Array.isArray(value)) {
            return value.map(canonical);
        }

        if (value !== null && typeof value === "object") {
            return Object.fromEntries(
                Object.keys(value).sort().map(
                    key => [key, canonical(value[key])]
                )
            );
        }

        return value;
    }

    const normalize = value =>
        JSON.stringify(canonical(
            EJSON.serialize(value, { relaxed: false })
        ));

    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 15000
        });

        const db = mongoose.connection.db;

        if (db.databaseName !== "test") {
            throw new Error("Unexpected source database");
        }

        const collections = (
            await db.listCollections().toArray()
        ).filter(item => item.type === "collection");

        const result = {};

        for (const item of collections) {

            const collection = db.collection(item.name);
            const hash = createHash("sha256");

            let count = 0;

            for await (const document of collection.find(
                {}, { promoteValues: false }
            ).sort({ _id: 1 })) {
                hash.update(normalize(document) + "\n");
                count++;
            }

            const indexes = await collection.indexes();

            for (const index of indexes) {
                delete index.ns;
                index.key = Object.entries(index.key);
            }

            indexes.sort(
                (a, b) => a.name.localeCompare(b.name)
            );

            result[item.name] = {
                documents: count,
                fingerprint: hash.digest("hex"),
                indexes: normalize(indexes)
            };
        }

        console.log(JSON.stringify(result));

    } finally {
        await mongoose.disconnect();
    }

})().catch(error => {
    console.error("Source verification failed:", error.name);
    process.exitCode = 1;
});
JS

echo "=== Reading restored database contents ==="

docker exec "$CONTAINER" \
    mongosh --quiet --norc --eval '
const target = db.getSiblingDB("eatify_cloud_restore");

const result = {};

for (const name of target.getCollectionNames()) {

    const collection = target.getCollection(name);

    const indexes = collection.getIndexes();

    for (const index of indexes) {
        delete index.ns;
        index.key = Object.entries(index.key);
    }

    indexes.sort((a,b) => a.name.localeCompare(b.name));

    result[name] = {
        documents: collection.find({}).sort({_id:1}).toArray(),
        indexes
    };
}

print(EJSON.stringify(result, {relaxed:false}));
' > "$TEMP_DIR/restored.json"

echo "=== Comparing database fingerprints ==="

python3 - "$TEMP_DIR/source.json" \
    "$TEMP_DIR/restored.json" <<'PY'

import hashlib
import json
import sys

with open(sys.argv[1]) as f:
    source = json.load(f)

with open(sys.argv[2]) as f:
    restored = json.load(f)

def canonical(value):
    return json.dumps(
        value,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False
    )

if set(source) != set(restored):
    sys.exit("Collection names: FAIL")

print("Collection names: PASS")

failed = 0
total = 0

for name in sorted(source):

    original = source[name]
    recovered = restored[name]

    documents = recovered["documents"]

    digest = hashlib.sha256()

    for document in documents:
        digest.update(
            (canonical(document) + "\n").encode("utf-8")
        )

    count_ok = len(documents) == original["documents"]

    content_ok = (
        digest.hexdigest() == original["fingerprint"]
    )

    index_ok = (
        canonical(recovered["indexes"]) ==
        canonical(json.loads(original["indexes"]))
    )

    total += len(documents)

    print(f"\nCollection: {name}")
    print(f"Documents: {len(documents)}")
    print("Document count:", "PASS" if count_ok else "FAIL")
    print("Document contents:", "PASS" if content_ok else "FAIL")
    print("Index definitions:", "PASS" if index_ok else "FAIL")

    if not all((count_ok, content_ok, index_ok)):
        failed += 1

print("\n=== VERIFICATION SUMMARY ===")
print("Collections:", len(source))
print("Documents:", total)
print("Failed collections:", failed)

if failed:
    sys.exit(1)

print("FULL DATABASE RESTORE INTEGRITY: PASS")

PY

