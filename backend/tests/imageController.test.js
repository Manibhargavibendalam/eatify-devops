const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const {
    createStorageService
} = require("../services/storageService");

const {
    createImageHandler
} = require("../controllers/imageController");

const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=",
    "base64"
);

async function withServer(handler, run) {
    const app = express();

    app.get("/uploads/:imageName", handler);

    const server = await new Promise((resolve) => {
        const instance = app.listen(
            0,
            "127.0.0.1",
            () => resolve(instance)
        );
    });

    try {
        const url =
            `http://127.0.0.1:${server.address().port}`;

        await run(url);
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => {
                if (error) reject(error);
                else resolve();
            });
        });
    }
}

test("Image endpoint returns correct image bytes", async () => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-image-http-")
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

        await withServer(
            createImageHandler(storage),
            async (url) => {
                const response = await fetch(
                    `${url}/uploads/${filename}`
                );

                assert.equal(response.status, 200);

                assert.equal(
                    response.headers.get("content-type"),
                    "image/png"
                );

                assert.equal(
                    response.headers.get(
                        "x-content-type-options"
                    ),
                    "nosniff"
                );

                assert.equal(
                    response.headers.get("content-length"),
                    String(png.length)
                );

                const body = Buffer.from(
                    await response.arrayBuffer()
                );

                assert.deepEqual(body, png);
            }
        );
    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
});

test("Missing image endpoint returns HTTP 404", async () => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), "eatify-missing-")
    );

    try {
        const storage = createStorageService({
            driver: "local",
            uploadDir: directory
        });

        await withServer(
            createImageHandler(storage),
            async (url) => {
                const response = await fetch(
                    `${url}/uploads/missing.png`
                );

                assert.equal(response.status, 404);

                assert.equal(
                    (await response.json()).error,
                    "Image not found"
                );
            }
        );
    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
});

test("Invalid image filename returns HTTP 400", async () => {
    const storage = createStorageService({
        driver: "local"
    });

    await withServer(
        createImageHandler(storage),
        async (url) => {
            const response = await fetch(
                `${url}/uploads/invalid.svg`
            );

            assert.equal(response.status, 400);

            assert.equal(
                (await response.json()).error,
                "Invalid image filename"
            );
        }
    );
});

test("Storage errors do not expose internal details", async () => {
    const storage = {
        async getImage() {
            throw new Error("Internal storage details");
        }
    };

    await withServer(
        createImageHandler(storage),
        async (url) => {
            const response = await fetch(
                `${url}/uploads/example.png`
            );

            assert.equal(response.status, 500);

            assert.equal(
                (await response.json()).error,
                "Unable to retrieve image"
            );
        }
    );
});
