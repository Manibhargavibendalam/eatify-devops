const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");

process.env.STORAGE_DRIVER = "local";

const productRoutes = require("../routes/productRoutes");
const firmRoutes = require("../routes/firmRoutes");

const {
    validateFilename
} = require("../services/storageService");

test("Existing product and firm image routes work", async () => {
    const directory = path.join(
        __dirname,
        "..",
        "uploads"
    );

    const entries = await fs.readdir(
        directory,
        { withFileTypes: true }
    );

    const file = entries.find(entry => {
        if (!entry.isFile()) return false;

        try {
            validateFilename(entry.name);
            return true;
        } catch {
            return false;
        }
    });

    assert.ok(file, "No compatible image found");

    const original = await fs.readFile(
        path.join(directory, file.name)
    );

    const app = express();

    app.use("/product", productRoutes);
    app.use("/firm", firmRoutes);

    const server = await new Promise(resolve => {
        const instance = app.listen(
            0,
            "127.0.0.1",
            () => resolve(instance)
        );
    });

    try {
        const baseURL =
            `http://127.0.0.1:${server.address().port}`;

        for (const prefix of ["product", "firm"]) {
            const response = await fetch(
                `${baseURL}/${prefix}/uploads/${file.name}`
            );

            assert.equal(response.status, 200);

            assert.equal(
                response.headers.get(
                    "x-content-type-options"
                ),
                "nosniff"
            );

            assert.deepEqual(
                Buffer.from(await response.arrayBuffer()),
                original
            );

            const invalid = await fetch(
                `${baseURL}/${prefix}/uploads/example.svg`
            );

            assert.equal(invalid.status, 400);
            await invalid.json();

            const missing = await fetch(
                `${baseURL}/${prefix}/uploads/nonexistent-test-image.png`
            );

            assert.equal(missing.status, 404);
            await missing.json();

            console.log(`${prefix} image routes verified`);
        }
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => {
                if (error) reject(error);
                else resolve();
            });
        });
    }
});
