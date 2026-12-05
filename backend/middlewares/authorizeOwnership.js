const mongoose = require("mongoose");
const Firm = require("../models/Firm");
const Product = require("../models/Product");

const isValidId = (id) => {
    return mongoose.isObjectIdOrHexString(id);
};

// Verify restaurant ownership
const authorizeFirm = async (req, res, next) => {
    try {
        const { firmId } = req.params;

        if (!req.vendorId) {
            return res.status(401).json({
                error: "Authentication required"
            });
        }

        if (!isValidId(firmId)) {
            return res.status(400).json({
                error: "Invalid firm ID"
            });
        }

        const firm = await Firm.findById(firmId)
            .select("vendor");

        if (!firm) {
            return res.status(404).json({
                error: "Firm not found"
            });
        }

        const isOwner = firm.vendor.some(
            (id) => id.toString() === req.vendorId.toString()
        );

        if (!isOwner) {
            return res.status(403).json({
                error: "Access denied"
            });
        }

        next();

    } catch (error) {
        console.error("Firm authorization failed");

        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Verify product ownership through its restaurant
const authorizeProduct = async (req, res, next) => {
    try {
        const { productId } = req.params;

        if (!req.vendorId) {
            return res.status(401).json({
                error: "Authentication required"
            });
        }

        if (!isValidId(productId)) {
            return res.status(400).json({
                error: "Invalid product ID"
            });
        }

        const product = await Product.findById(productId)
            .select("firm");

        if (!product) {
            return res.status(404).json({
                error: "Product not found"
            });
        }

        if (!product.firm || product.firm.length !== 1) {
            return res.status(403).json({
                error: "Product ownership could not be verified"
            });
        }

        const ownedFirm = await Firm.exists({
            _id: product.firm[0],
            vendor: req.vendorId
        });

        if (!ownedFirm) {
            return res.status(403).json({
                error: "Access denied"
            });
        }

        next();

    } catch (error) {
        console.error("Product authorization failed");

        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

module.exports = {
    authorizeFirm,
    authorizeProduct
};
