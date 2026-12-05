const express = require("express");
const firmController = require("../controllers/firmController");
const imageController = require("../controllers/imageController");
const verifyToken = require("../middlewares/verifyToken");

const {
    authorizeFirm
} = require("../middlewares/authorizeOwnership");

const router = express.Router();

// Protected: Add restaurant
router.post(
    "/addFirm",
    verifyToken,
    firmController.addFirm
);

// Public: Retrieve restaurant image
router.get(
    "/uploads/:imageName",
    imageController.getImage
);

// Protected: Delete restaurant
router.delete(
    "/:firmId",
    verifyToken,
    authorizeFirm,
    firmController.deleteFirmById
);

module.exports = router;
