const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

process.env.STORAGE_DRIVER = "local";

const Firm = require("../models/Firm");
const Vendor = require("../models/Vendor");
const Product = require("../models/Product");

const storageModule = require("../services/storageService");

const deleted = [];
const filename = "test-cleanup.png";

storageModule.createStorageService = () => ({
    async saveImage() {
        return filename;
    },
    async deleteImage(name) {
        deleted.push(name);
    }
});

const productController = require(
    "../controllers/productController"
);

const firmController = require(
    "../controllers/firmController"
);

const vendorId = new mongoose.Types.ObjectId();
const firmId = new mongoose.Types.ObjectId();

function mockResponse() {
    return {
        statusCode: 200,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };
}

function productRequest() {
    return {
        vendorId,

        params: { firmId: firmId.toString() },

        body: {
            productName: "Test product",
            price: "100",
            category: ["veg"],
            bestSeller: false,
            description: "Test"
        },

        file: {
            buffer: Buffer.from("mock image"),
            mimetype: "image/png"
        }
    };
}

function firmRequest() {
    return {
        vendorId,

        body: {
            firmName: "Test restaurant",
            area: "Test area",
            category: ["veg"],
            region: ["south-indian"]
        },

        file: {
            buffer: Buffer.from("mock image"),
            mimetype: "image/png"
        }
    };
}

test("Product validation rejection cleans up image", async t => {
    deleted.length = 0;

    t.mock.method(Firm, "findById", async () => ({
        _id: firmId,
        products: []
    }));

    t.mock.method(Product.prototype, "save", async () => {
        throw Object.assign(
            new Error("Validation failed"),
            { name: "ValidationError" }
        );
    });

    const res = mockResponse();

    await productController.addProduct[1](
        productRequest(), res
    );

    assert.equal(res.statusCode, 500);
    assert.deepEqual(deleted, [filename]);
});

test("Uncertain product write preserves image", async t => {
    deleted.length = 0;

    t.mock.method(Firm, "findById", async () => ({
        _id: firmId,
        products: []
    }));

    t.mock.method(Product.prototype, "save", async () => {
        throw Object.assign(
            new Error("Database connection lost"),
            { name: "MongoNetworkError" }
        );
    });

    const res = mockResponse();

    await productController.addProduct[1](
        productRequest(), res
    );

    assert.equal(res.statusCode, 500);
    assert.deepEqual(deleted, []);
});

test("Saved product preserves image if firm update fails", async t => {
    deleted.length = 0;

    t.mock.method(Firm, "findById", async () => ({
        _id: firmId,
        products: [],

        async save() {
            throw Object.assign(
                new Error("Firm update failed"),
                { name: "ValidationError" }
            );
        }
    }));

    t.mock.method(Product.prototype, "save", async () => ({
        _id: new mongoose.Types.ObjectId(),
        image: filename
    }));

    const res = mockResponse();

    await productController.addProduct[1](
        productRequest(), res
    );

    assert.equal(res.statusCode, 500);
    assert.deepEqual(deleted, []);
});

test("Duplicate restaurant rejection cleans up image", async t => {
    deleted.length = 0;

    t.mock.method(Vendor, "findById", async () => ({
        _id: vendorId,
        firm: []
    }));

    t.mock.method(Firm.prototype, "save", async () => {
        throw Object.assign(
            new Error("Duplicate restaurant"),
            { code: 11000 }
        );
    });

    const res = mockResponse();

    await firmController.addFirm[1](
        firmRequest(), res
    );

    assert.equal(res.statusCode, 400);
    assert.deepEqual(deleted, [filename]);
});

test("Saved restaurant preserves image if vendor update fails", async t => {
    deleted.length = 0;

    t.mock.method(Vendor, "findById", async () => ({
        _id: vendorId,
        firm: [],

        async save() {
            throw Object.assign(
                new Error("Vendor update failed"),
                { name: "ValidationError" }
            );
        }
    }));

    t.mock.method(Firm.prototype, "save", async () => ({
        _id: firmId
    }));

    const res = mockResponse();

    await firmController.addFirm[1](
        firmRequest(), res
    );

    assert.equal(res.statusCode, 500);
    assert.deepEqual(deleted, []);
});
