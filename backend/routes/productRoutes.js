const express = require("express");
const productController = require("../controllers/productController");
const imageController = require("../controllers/imageController");
const verifyToken = require("../middlewares/verifyToken");

const {
    authorizeFirm,
    authorizeProduct
} = require("../middlewares/authorizeOwnership");

const router = express.Router();

// Protected: Add product
router.post(
    "/add-product/:firmId",
    verifyToken,
    authorizeFirm,
    productController.addProduct
);

// Public: Retrieve products by firm
router.get(
    "/:firmId/products",
    productController.getProductByFirm
);

// Public: Retrieve product image
router.get(
    "/uploads/:imageName",
    imageController.getImage
);

// Protected: Delete product
router.delete(
    "/:productId",
    verifyToken,
    authorizeProduct,
    productController.deleteProductById
);

module.exports = router;
