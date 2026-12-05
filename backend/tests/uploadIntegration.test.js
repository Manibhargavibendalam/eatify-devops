const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const {
    uploadImage,
    MAX_FILE_SIZE
} = require("../middlewares/uploadMiddleware");

const {
    createStorageService
} = require("../services/storageService");

const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=",
    "base64"
);

async function withUploadServer(run) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-upload-test-")
    );

    const storage = createStorageService({
        driver: "local",
        uploadDir: directory
    });

    const app = express();

    app.post("/upload", uploadImage, async (req, res) => {
        try {
            const filename = req.file
                ? await storage.saveImage(req.file)
                : null;

            return res.status(201).json({
                success: true,
                filename
            });
        } catch (error) {
            return res.status(error.statusCode || 500).json({
                success: false,
                error: error.statusCode
                    ? error.message
                    : "Upload failed"
            });
        }
    });

    const server = await new Promise(resolve => {
        const instance = app.listen(
            0,
            "127.0.0.1",
            () => resolve(instance)
        );
    });

    try {
        const url =
            `http://127.0.0.1:${server.address().port}/upload`;

        await run(url, directory);
    } finally {
        await new Promise(resolve => server.close(resolve));

        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
}

function createForm(buffer, mimeType, filename = "image.png") {
    const form = new FormData();

    form.append(
        "image",
        new Blob([buffer], { type: mimeType }),
        filename
    );

    return form;
}

test("Valid multipart image upload succeeds", async () => {
    await withUploadServer(async (url, directory) => {
        const response = await fetch(url, {
            method: "POST",
            body: createForm(png, "image/png")
        });

        assert.equal(response.status, 201);

        const result = await response.json();

        assert.equal(result.success, true);

        assert.match(
            result.filename,
            /^[a-f0-9-]{36}\.png$/
        );

        assert.deepEqual(
            await fs.readFile(
                path.join(directory, result.filename)
            ),
            png
        );
    });
});

test("Unsupported upload MIME type returns 415", async () => {
    await withUploadServer(async (url, directory) => {
        const response = await fetch(url, {
            method: "POST",
            body: createForm(
                Buffer.from("Not an image"),
                "text/plain",
                "example.txt"
            )
        });

        assert.equal(response.status, 415);
        await response.json();

        assert.deepEqual(
            await fs.readdir(directory),
            []
        );
    });
});

test("Fake PNG upload returns 415", async () => {
    await withUploadServer(async (url, directory) => {
        const response = await fetch(url, {
            method: "POST",
            body: createForm(
                Buffer.from("This is not a PNG image"),
                "image/png"
            )
        });

        assert.equal(response.status, 415);
        await response.json();

        assert.deepEqual(
            await fs.readdir(directory),
            []
        );
    });
});

test("Oversized multipart upload returns 413", async () => {
    await withUploadServer(async (url, directory) => {
        const response = await fetch(url, {
            method: "POST",
            body: createForm(
                Buffer.alloc(MAX_FILE_SIZE + 1),
                "image/png"
            )
        });

        assert.equal(response.status, 413);
        await response.json();

        assert.deepEqual(
            await fs.readdir(directory),
            []
        );
    });
});

test("Multiple image uploads are rejected", async () => {
    await withUploadServer(async (url, directory) => {
        const form = createForm(png, "image/png");

        form.append(
            "image",
            new Blob([png], { type: "image/png" }),
            "second.png"
        );

        const response = await fetch(url, {
            method: "POST",
            body: form
        });

        assert.equal(response.status, 400);
        await response.json();

        assert.deepEqual(
            await fs.readdir(directory),
            []
        );
    });
});

test("Optional image upload remains supported", async () => {
    await withUploadServer(async (url, directory) => {
        const form = new FormData();

        form.append("productName", "Test product");

        const response = await fetch(url, {
            method: "POST",
            body: form
        });

        assert.equal(response.status, 201);

        const result = await response.json();

        assert.equal(result.filename, null);

        assert.deepEqual(
            await fs.readdir(directory),
            []
        );
    });
});
