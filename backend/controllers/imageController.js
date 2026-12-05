const { pipeline } = require("node:stream/promises");

const {
    createStorageService
} = require("../services/storageService");

function createImageHandler(storage) {
    return async (req, res) => {
        let image;

        try {
            image = await storage.getImage(
                req.params.imageName
            );
        } catch (error) {
            if (error.statusCode === 400) {
                return res.status(400).json({
                    error: "Invalid image filename"
                });
            }

            if (error.statusCode === 404) {
                return res.status(404).json({
                    error: "Image not found"
                });
            }

            console.error("Image retrieval failed");

            return res.status(500).json({
                error: "Unable to retrieve image"
            });
        }

        if (res.destroyed) {
            image.stream.destroy();
            return;
        }

        res.setHeader(
            "Content-Type",
            image.contentType
        );

        res.setHeader(
            "X-Content-Type-Options",
            "nosniff"
        );

        res.setHeader(
            "Cache-Control",
            "public, max-age=3600"
        );

        if (Number.isSafeInteger(image.contentLength)) {
            res.setHeader(
                "Content-Length",
                image.contentLength
            );
        }

        try {
            await pipeline(image.stream, res);
        } catch (error) {
            console.error("Image streaming interrupted");

            if (!res.destroyed) {
                res.destroy();
            }
        }
    };
}

let imageHandler;

async function getImage(req, res, next) {
    try {
        if (!imageHandler) {
            imageHandler = createImageHandler(
                createStorageService()
            );
        }

        await imageHandler(req, res);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getImage,
    createImageHandler
};
