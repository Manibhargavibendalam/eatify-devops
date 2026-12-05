const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const productRoutes = require("../routes/productRoutes");
const firmRoutes = require("../routes/firmRoutes");

const id = "507f1f77bcf86cd799439011";

const routes = [
    {
        method: "POST",
        path: `/product/add-product/${id}`
    },
    {
        method: "DELETE",
        path: `/product/${id}`
    },
    {
        method: "POST",
        path: "/firm/addFirm"
    },
    {
        method: "DELETE",
        path: `/firm/${id}`
    }
];

for (const route of routes) {
    test(
        `${route.method} ${route.path} rejects unauthenticated requests`,
        async () => {
            const app = express();

            app.use("/product", productRoutes);
            app.use("/firm", firmRoutes);

            const server = await new Promise((resolve) => {
                const instance = app.listen(
                    0,
                    "127.0.0.1",
                    () => resolve(instance)
                );
            });

            try {
                const { port } = server.address();

                const response = await fetch(
                    `http://127.0.0.1:${port}${route.path}`,
                    {
                        method: route.method
                    }
                );

                assert.equal(response.status, 401);

                const body = await response.json();

                assert.equal(body.error, "Token is required");
            } finally {
                await new Promise((resolve, reject) => {
                    server.close((error) => {
                        if (error) reject(error);
                        else resolve();
                    });
                });
            }
        }
    );
}
