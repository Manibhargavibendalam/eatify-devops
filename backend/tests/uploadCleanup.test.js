const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    cleanupRejectedUpload
} = require("../services/uploadCleanup");

function createMockStorage() {
    const deleted = [];

    return {
        deleted,
        async deleteImage(filename) {
            deleted.push(filename);
        }
    };
}

test("Validation rejection cleans up uploaded image", async () => {
    const storage = createMockStorage();

    const result = await cleanupRejectedUpload({
        storage,
        filename: "test.png",
        documentSaved: false,
        error: { name: "ValidationError" }
    });

    assert.equal(result, true);
    assert.deepEqual(storage.deleted, ["test.png"]);
});

test("Duplicate-key rejection cleans up uploaded image", async () => {
    const storage = createMockStorage();

    const result = await cleanupRejectedUpload({
        storage,
        filename: "test.png",
        documentSaved: false,
        error: { code: 11000 }
    });

    assert.equal(result, true);
    assert.deepEqual(storage.deleted, ["test.png"]);
});

test("Uncertain database failure preserves image", async () => {
    const storage = createMockStorage();

    const result = await cleanupRejectedUpload({
        storage,
        filename: "test.png",
        documentSaved: false,
        error: { name: "MongoNetworkError" }
    });

    assert.equal(result, false);
    assert.deepEqual(storage.deleted, []);
});

test("Previously saved document preserves image", async () => {
    const storage = createMockStorage();

    const result = await cleanupRejectedUpload({
        storage,
        filename: "test.png",
        documentSaved: true,
        error: { name: "ValidationError" }
    });

    assert.equal(result, false);
    assert.deepEqual(storage.deleted, []);
});

test("Missing uploaded image requires no cleanup", async () => {
    const storage = createMockStorage();

    const result = await cleanupRejectedUpload({
        storage,
        filename: undefined,
        documentSaved: false,
        error: { code: 11000 }
    });

    assert.equal(result, false);
    assert.deepEqual(storage.deleted, []);
});

test("Cleanup failure does not replace original error", async () => {
    const storage = {
        async deleteImage() {
            throw new Error("Storage unavailable");
        }
    };

    const result = await cleanupRejectedUpload({
        storage,
        filename: "test.png",
        documentSaved: false,
        error: { code: 11000 }
    });

    assert.equal(result, false);
});
