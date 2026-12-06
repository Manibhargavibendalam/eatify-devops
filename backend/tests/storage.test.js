const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const {
    validateImage
} = require("../services/imageValidation");

const {
    createStorageService
} = require("../services/storageService");

const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=",
    "base64"
);

const image = {
    buffer: png,
    mimetype: "image/png",
    originalname: "example.png"
};

test("Valid PNG signature is accepted", () => {
    const result = validateImage(image);

    assert.equal(result.extension, "png");
    assert.equal(result.mimeType, "image/png");
});

test("Fake image content is rejected", () => {
    assert.throws(
        () => validateImage({
            buffer: Buffer.from("This is not an image file"),
            mimetype: "image/png"
        }),
        { statusCode: 415 }
    );
});

test("Mismatched image MIME type is rejected", () => {
    assert.throws(
        () => validateImage({
            buffer: png,
            mimetype: "image/jpeg"
        }),
        { statusCode: 415 }
    );
});

test("Oversized image is rejected", () => {
    assert.throws(
        () => validateImage({
            buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
            mimetype: "image/png"
        }),
        { statusCode: 413 }
    );
});

test("Local storage saves image correctly", async () => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-storage-")
    );

    try {
        const storage = createStorageService({
            driver: "local",
            uploadDir: directory
        });

        const filename = await storage.saveImage(image);

        assert.match(
            filename,
            /^[a-f0-9-]{36}\.png$/
        );

        const saved = await fs.readFile(
            path.join(directory, filename)
        );

        assert.deepEqual(saved, png);
    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
});

test("S3 storage sends correct upload command", async () => {
    const calls = [];

    const mockS3 = {
        async send(command) {
            calls.push(command.input);
            return {};
        }
    };

    const storage = createStorageService({
        driver: "s3",
        bucket: "eatify-test-bucket",
        s3Client: mockS3
    });

    const filename = await storage.saveImage(image);

    assert.equal(calls.length, 1);
    assert.equal(calls[0].Bucket, "eatify-test-bucket");
    assert.equal(calls[0].Key, `uploads/${filename}`);
    assert.equal(calls[0].ContentType, "image/png");
    assert.deepEqual(calls[0].Body, png);
});

test("S3 requires bucket configuration", () => {
    assert.throws(
        () => createStorageService({
            driver: "s3",
            bucket: ""
        }),
        /S3_BUCKET_NAME is required/
    );
});

test("Invalid storage driver is rejected", () => {
    assert.throws(
        () => createStorageService({
            driver: "invalid"
        }),
        /Unsupported storage driver/
    );
});

test("New local image has restricted file permissions", async () => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-file-mode-")
    );

    try {
        const storage = createStorageService({
            driver: "local",
            uploadDir: directory
        });

        const filename = await storage.saveImage(image);

        const stats = await fs.stat(
            path.join(directory, filename)
        );

        const permissions = stats.mode & 0o777;
        const expected = 0o640 & ~process.umask();

        assert.equal(permissions, expected);

        assert.equal(permissions & 0o007, 0);
        assert.equal(permissions & 0o111, 0);
        assert.equal(permissions & 0o020, 0);

        assert.deepEqual(
            await fs.readFile(path.join(directory, filename)),
            png
        );
    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
});

test("New upload directory has restricted permissions", async () => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-dir-mode-")
    );

    try {
        const uploadDir = path.join(directory, "uploads");

        const storage = createStorageService({
            driver: "local",
            uploadDir
        });

        await storage.saveImage(image);

        const stats = await fs.stat(uploadDir);

        const permissions = stats.mode & 0o777;
        const expected = 0o750 & ~process.umask();

        assert.equal(permissions, expected);

        assert.equal(permissions & 0o007, 0);
        assert.equal(permissions & 0o020, 0);
    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
});

test("Saving an image preserves existing directory permissions", async () => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-existing-mode-")
    );

    try {
        await fs.chmod(directory, 0o700);

        const storage = createStorageService({
            driver: "local",
            uploadDir: directory
        });

        await storage.saveImage(image);

        const stats = await fs.stat(directory);

        assert.equal(stats.mode & 0o777, 0o700);
    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
});
