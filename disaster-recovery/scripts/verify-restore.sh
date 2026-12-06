#!/usr/bin/env bash

set -euo pipefail

if [[ $# -ne 1 ]]; then
    echo "Usage: $0 <restore-database>"
    exit 1
fi

TARGET="$1"

if [[ ! "$TARGET" =~ ^eatify_restore_(test|[0-9]{8}T[0-9]{6}Z)$ ]]; then
    echo "ERROR: Invalid restore database name."
    exit 1
fi

kubectl --context minikube exec \
    -n eatify mongodb-local-0 \
    -c mongodb -- sh -ec '
        export RESTORE_TARGET="$1"

        mongosh --nodb --quiet --eval "
            const user = encodeURIComponent(process.env.MONGO_INITDB_ROOT_USERNAME);
            const password = encodeURIComponent(process.env.MONGO_INITDB_ROOT_PASSWORD);

            const connection = new Mongo(
                \"mongodb://\" + user + \":\" + password +
                \"@127.0.0.1:27017/admin\"
            );

            const source = connection.getDB(\"eatify_local\");
            const target = connection.getDB(process.env.RESTORE_TARGET);

            const sourceNames = source.getCollectionNames().sort();
            const targetNames = target.getCollectionNames().sort();

            if (sourceNames.length === 0) {
                throw new Error(\"Original database is empty\");
            }

            if (JSON.stringify(sourceNames) !== JSON.stringify(targetNames)) {
                throw new Error(\"Collection names do not match\");
            }

            let totalDocuments = 0;
            let totalIndexes = 0;
            let passed = 0;
            let failed = 0;

            const serialize = value =>
                EJSON.stringify(value, {relaxed: false});

            const normalizeIndexes = collection =>
                collection.getIndexes()
                    .map(index => {
                        delete index.ns;
                        return index;
                    })
                    .sort((a, b) => a.name.localeCompare(b.name));

            print(\"Source: \" + source.getName());
            print(\"Target: \" + target.getName());
            print(\"Collection names: PASS\");

            for (const name of sourceNames) {
                const original = source.getCollection(name);
                const restored = target.getCollection(name);

                const originalCount = original.countDocuments({});
                const restoredCount = restored.countDocuments({});

                const countsMatch = originalCount === restoredCount;

                const originalCursor = original.find({}).sort({_id: 1});
                const restoredCursor = restored.find({}).sort({_id: 1});

                let documentsMatch = true;

                while (originalCursor.hasNext() && restoredCursor.hasNext()) {
                    if (serialize(originalCursor.next()) !==
                        serialize(restoredCursor.next())) {
                        documentsMatch = false;
                        break;
                    }
                }

                if (originalCursor.hasNext() || restoredCursor.hasNext()) {
                    documentsMatch = false;
                }

                originalCursor.close();
                restoredCursor.close();

                const originalIndexes = normalizeIndexes(original);
                const restoredIndexes = normalizeIndexes(restored);

                const indexesMatch =
                    serialize(originalIndexes) ===
                    serialize(restoredIndexes);

                totalDocuments += restoredCount;
                totalIndexes += restoredIndexes.length;

                const success =
                    countsMatch && documentsMatch && indexesMatch;

                print(\"\");
                print(\"Collection: \" + name);
                print(\"Original documents: \" + originalCount);
                print(\"Restored documents: \" + restoredCount);
                print(\"Document contents: \" + (documentsMatch ? \"PASS\" : \"FAIL\"));
                print(\"Index definitions: \" + (indexesMatch ? \"PASS\" : \"FAIL\"));

                if (success) {
                    passed++;
                    print(\"Collection validation: PASS\");
                } else {
                    failed++;
                    print(\"Collection validation: FAIL\");
                }
            }

            print(\"\");
            print(\"===== INTEGRITY REPORT =====\");
            print(\"Restored documents: \" + totalDocuments);
            print(\"Restored indexes: \" + totalIndexes);
            print(\"Collections passed: \" + passed);
            print(\"Collections failed: \" + failed);

            if (failed !== 0) {
                throw new Error(\"Database integrity verification failed\");
            }

            print(\"DATABASE RESTORE INTEGRITY: PASS\");
        "
    ' sh "$TARGET"
