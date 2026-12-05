const multer = require("multer");

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif"
]);

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
        fields: 20,
        parts: 21,
        fieldSize: 64 * 1024
    },

    fileFilter: (req, file, callback) => {
        if (!ALLOWED_TYPES.has(file.mimetype)) {
            const error = new Error(
                "Unsupported image format"
            );

            error.code = "UNSUPPORTED_IMAGE_TYPE";

            return callback(error);
        }

        callback(null, true);
    }
});

const uploadImage = (req, res, next) => {
    upload.single("image")(req, res, (error) => {
        if (!error) {
            return next();
        }

        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({
                success: false,
                error: "Image size must not exceed 5 MB"
            });
        }

        if (error.code === "UNSUPPORTED_IMAGE_TYPE") {
            return res.status(415).json({
                success: false,
                error: "Unsupported image format"
            });
        }

        if (error instanceof multer.MulterError) {
            return res.status(400).json({
                success: false,
                error: "Invalid image upload"
            });
        }

        console.error("Image upload processing failed");

        return res.status(500).json({
            success: false,
            error: "Image upload failed"
        });
    });
};

module.exports = {
    uploadImage,
    MAX_FILE_SIZE
};
