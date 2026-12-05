const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

process.env.JWT_SECRET = "isolated-test-secret-not-for-production";
process.env.STORAGE_DRIVER = "local";

const Vendor = require("../models/Vendor");
const Firm = require("../models/Firm");
const Product = require("../models/Product");

const storageModule = require("../services/storageService");

const vendorId = new mongoose.Types.ObjectId();
const firmId = new mongoose.Types.ObjectId();
const productId = new mongoose.Types.ObjectId();

const filename = "test-upload.png";

const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=",
    "base64"
);

const token = jwt.sign(
    { vendorId: vendorId.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "5m" }
);

const storageCalls = [];

storageModule.createStorageService = () => ({
    async saveImage(file) {
        storageCalls.push(file);
        return filename;
    }
});

const productRoutes = require("../routes/productRoutes");
const firmRoutes = require("../routes/firmRoutes");

async function withServer(run) {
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
        await run(
            `http://127.0.0.1:${server.address().port}`
        );
    } finally {
        await new Promise(resolve => server.close(resolve));
    }
}

function productForm() {
    const form = new FormData();

    form.append("productName", "Test product");
    form.append("price", "100");
    form.append("category", "veg");
    form.append("bestSeller", "false");
    form.append("description", "Test description");

    form.append(
        "image",
        new Blob([png], { type: "image/png" }),
        "example.png"
    );

    return form;
}

function firmForm() {
    const form = new FormData();

    form.append("firmName", "Test restaurant");
    form.append("area", "Test area");
    form.append("category", "veg");
    form.append("region", "south-indian");

    form.append(
        "image",
        new Blob([png], { type: "image/png" }),
        "example.png"
    );

    return form;
}

test("Authenticated owner can create product", async t => {
    storageCalls.length = 0;

    const firm = {
        _id: firmId,
        vendor: [vendorId],
        products: [],
        async save() {
            return this;
        }
    };

    t.mock.method(Vendor, "findById", async () => ({
        _id: vendorId
    }));

    t.mock.method(Firm, "findById", () => ({
        select: async () => firm,
        then: resolve => resolve(firm)
    }));

    t.mock.method(Product.prototype, "save", async function () {
        assert.equal(this.image, filename);
        return {
            _id: productId,
            productName: this.productName,
            image: this.image
        };
    });

    await withServer(async url => {
        const response = await fetch(
            `${url}/product/add-product/${firmId}`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: productForm()
            }
        );

        assert.equal(response.status, 200);

        const data = await response.json();

        assert.equal(data.success, true);
        assert.equal(data.product.image, filename);
        assert.equal(storageCalls.length, 1);

        assert.deepEqual(
            storageCalls[0].buffer,
            png
        );

        assert.deepEqual(
            firm.products,
            [productId]
        );
    });
});

test("Non-owner product upload is rejected", async t => {
    storageCalls.length = 0;

    t.mock.method(Vendor, "findById", async () => ({
        _id: vendorId
    }));

    t.mock.method(Firm, "findById", () => ({
        select: async () => ({
            _id: firmId,
            vendor: [new mongoose.Types.ObjectId()]
        })
    }));

    await withServer(async url => {
        const response = await fetch(
            `${url}/product/add-product/${firmId}`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: productForm()
            }
        );

        assert.equal(response.status, 403);
        await response.json();

        assert.equal(storageCalls.length, 0);
    });
});

test("Authenticated vendor can create restaurant", async t => {
    storageCalls.length = 0;

    const vendor = {
        _id: vendorId,
        firm: [],
        async save() {
            return this;
        }
    };

    t.mock.method(Vendor, "findById", async () => vendor);

    t.mock.method(Firm.prototype, "save", async function () {
        assert.equal(this.image, filename);

        return {
            _id: firmId
        };
    });

    await withServer(async url => {
        const response = await fetch(
            `${url}/firm/addFirm`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: firmForm()
            }
        );

        assert.equal(response.status, 201);

        const data = await response.json();

        assert.equal(data.success, true);

        assert.equal(
            data.firmId,
            firmId.toString()
        );

        assert.equal(storageCalls.length, 1);

        assert.deepEqual(
            vendor.firm,
            [firmId]
        );
    });
});

test("Vendor with existing restaurant cannot create another", async t => {
    storageCalls.length = 0;

    t.mock.method(Vendor, "findById", async () => ({
        _id: vendorId,
        firm: [firmId]
    }));

    await withServer(async url => {
        const response = await fetch(
            `${url}/firm/addFirm`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: firmForm()
            }
        );

        assert.equal(response.status, 400);
        await response.json();

        assert.equal(storageCalls.length, 0);
    });
});
