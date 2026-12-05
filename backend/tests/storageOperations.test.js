const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { Readable } = require("node:stream");

const {
    GetObjectCommand,
    DeleteObjectCommand
} = require("@aws-sdk/client-s3");

const {
    createStorageService,
    validateFilename
} = require("../services/storageService");

const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=",
    "base64"
);

async function readStream(stream) {
    const chunks = [];

    for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
}

test("Legacy image filename is accepted", () => {
    assert.equal(
        validateFilename("1783829807067.avif"),
        "1783829807067.avif"
    );
});

test("Path traversal filenames are rejected", () => {
    for (const name of [
        "../secret.png",
        "../../secret.jpg",
        "/etc/passwd",
        "folder/image.png",
        "folder\\image.png"
    ]) {
        assert.throws(
            () => validateFilename(name),
            { statusCode: 400 }
        );
    }
});

test("Unsupported filename extensions are rejected", () => {
    for (const name of [
        "image.svg",
        "script.js",
        "document.html",
        ".env"
    ]) {
        assert.throws(
            () => validateFilename(name),
            { statusCode: 400 }
        );
    }
});

test("Local image retrieval and deletion work", async () => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-operations-")
    );

    try {
        const storage = createStorageService({
            driver: "local",
            uploadDir: directory
        });

        const filename = await storage.saveImage({
            buffer: png,
            mimetype: "image/png"
        });

        const result = await storage.getImage(filename);

        assert.equal(result.contentType, "image/png");
        assert.equal(result.contentLength, png.length);

        assert.deepEqual(
            await readStream(result.stream),
            png
        );

        await storage.deleteImage(filename);

        await assert.rejects(
            () => storage.getImage(filename),
            { statusCode: 404 }
        );

        // Repeated deletion should not fail.
        await storage.deleteImage(filename);

    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
});

test("Mocked S3 image retrieval works", async () => {
    const storage = createStorageService({
        driver: "s3",
        bucket: "eatify-test-bucket",
        s3Client: {
            async send(command) {
                assert.ok(command instanceof GetObjectCommand);

                assert.equal(
                    command.input.Key,
                    "uploads/example.png"
                );

                assert.equal(
                    command.input.Bucket,
                    "eatify-test-bucket"
                );

                return {
                    Body: Readable.from([png]),
                    ContentLength: png.length
                };
            }
        }
    });

    const result = await storage.getImage("example.png");

    assert.equal(result.contentType, "image/png");

    assert.deepEqual(
        await readStream(result.stream),
        png
    );
});

test("Mocked S3 deletion works", async () => {
    let called = false;

    const storage = createStorageService({
        driver: "s3",
        bucket: "eatify-test-bucket",
        s3Client: {
            async send(command) {
                assert.ok(
                    command instanceof DeleteObjectCommand
                );

                assert.equal(
                    command.input.Key,
                    "uploads/example.png"
                );

                called = true;

                return {};
            }
        }
    });

    await storage.deleteImage("example.png");

    assert.equal(called, true);
});

test("Missing S3 image returns not found error", async () => {
    const storage = createStorageService({
        driver: "s3",
        bucket: "eatify-test-bucket",
        s3Client: {
            async send() {
                const error = new Error("Missing object");
                error.name = "NoSuchKey";
                throw error;
            }
        }
    });

    await assert.rejects(
        () => storage.getImage("missing.png"),
        { statusCode: 404 }
    );
});
