const { test } = require("node:test");
const assert = require("node:assert/strict");

const Firm = require("../models/Firm");
const Product = require("../models/Product");

const {
    authorizeFirm,
    authorizeProduct
} = require("../middlewares/authorizeOwnership");

const vendorA = "507f1f77bcf86cd799439011";
const vendorB = "507f1f77bcf86cd799439012";
const firmId = "507f1f77bcf86cd799439013";
const productId = "507f1f77bcf86cd799439014";

function createResponse() {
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

test("Restaurant owner is authorized", async (t) => {
    t.mock.method(Firm, "findById", () => ({
        select: async () => ({
            vendor: [vendorA]
        })
    }));

    const req = {
        vendorId: vendorA,
        params: { firmId }
    };

    const res = createResponse();
    let allowed = false;

    await authorizeFirm(req, res, () => {
        allowed = true;
    });

    assert.equal(allowed, true);
});

test("Other vendor cannot modify restaurant", async (t) => {
    t.mock.method(Firm, "findById", () => ({
        select: async () => ({
            vendor: [vendorA]
        })
    }));

    const req = {
        vendorId: vendorB,
        params: { firmId }
    };

    const res = createResponse();

    await authorizeFirm(req, res, () => {
        assert.fail("Unauthorized request was allowed");
    });

    assert.equal(res.statusCode, 403);
});

test("Unauthenticated request is rejected", async () => {
    const req = {
        params: { firmId }
    };

    const res = createResponse();

    await authorizeFirm(req, res, () => {
        assert.fail("Unauthenticated request was allowed");
    });

    assert.equal(res.statusCode, 401);
});

test("Invalid firm ID is rejected", async () => {
    const req = {
        vendorId: vendorA,
        params: { firmId: "invalid-id" }
    };

    const res = createResponse();

    await authorizeFirm(req, res, () => {
        assert.fail("Invalid ID was accepted");
    });

    assert.equal(res.statusCode, 400);
});

test("Product owner is authorized", async (t) => {
    t.mock.method(Product, "findById", () => ({
        select: async () => ({
            firm: [firmId]
        })
    }));

    t.mock.method(Firm, "exists", async (filter) => {
        assert.equal(filter._id, firmId);
        assert.equal(filter.vendor, vendorA);
        return { _id: firmId };
    });

    const req = {
        vendorId: vendorA,
        params: { productId }
    };

    const res = createResponse();
    let allowed = false;

    await authorizeProduct(req, res, () => {
        allowed = true;
    });

    assert.equal(allowed, true);
});

test("Other vendor cannot delete product", async (t) => {
    t.mock.method(Product, "findById", () => ({
        select: async () => ({
            firm: [firmId]
        })
    }));

    t.mock.method(Firm, "exists", async () => null);

    const req = {
        vendorId: vendorB,
        params: { productId }
    };

    const res = createResponse();

    await authorizeProduct(req, res, () => {
        assert.fail("Unauthorized deletion was allowed");
    });

    assert.equal(res.statusCode, 403);
});
