const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand
} = require("@aws-sdk/client-s3");

const { validateImage } = require("./imageValidation");

const MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".avif": "image/avif"
};

function storageError(message, statusCode) {
    return Object.assign(
        new Error(message),
        { statusCode }
    );
}

function validateFilename(filename) {
    if (
        typeof filename !== "string" ||
        !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,199}\.(jpg|jpeg|png|webp|gif|avif)$/i.test(filename)
    ) {
        throw storageError("Invalid image filename", 400);
    }

    return filename;
}

function createStorageService({
    driver = process.env.STORAGE_DRIVER || "local",
    uploadDir = path.join(__dirname, "..", "uploads"),
    bucket = process.env.S3_BUCKET_NAME,
    region = process.env.AWS_REGION || "ap-south-1",
    s3Client
} = {}) {

    if (!["local", "s3"].includes(driver)) {
        throw new Error("Unsupported storage driver");
    }

    if (driver === "s3" && !bucket) {
        throw new Error("S3_BUCKET_NAME is required");
    }

    const client = driver === "s3"
        ? s3Client || new S3Client({ region })
        : null;

    async function saveImage(file) {
        const { extension, mimeType } = validateImage(file);

        const filename = `${randomUUID()}.${extension}`;

        if (driver === "local") {
            await fs.mkdir(uploadDir, {
                recursive: true,
                mode: 0o750
            });

            await fs.writeFile(
                path.join(uploadDir, filename),
                file.buffer,
                { flag: "wx", mode: 0o640 }
            );
        } else {
            await client.send(
                new PutObjectCommand({
                    Bucket: bucket,
                    Key: `uploads/${filename}`,
                    Body: file.buffer,
                    ContentType: mimeType,
                    CacheControl: "public, max-age=86400"
                })
            );
        }

        return filename;
    }

    async function getImage(filename) {
        validateFilename(filename);

        const contentType =
            MIME_TYPES[path.extname(filename).toLowerCase()];

        try {
            if (driver === "local") {
                const handle = await fs.open(
                    path.join(uploadDir, filename),
                    "r"
                );

                try {
                    const stats = await handle.stat();

                    if (!stats.isFile()) {
                        throw storageError("Image not found", 404);
                    }

                    return {
                        stream: handle.createReadStream(),
                        contentType,
                        contentLength: stats.size
                    };
                } catch (error) {
                    await handle.close();
                    throw error;
                }
            }

            const result = await client.send(
                new GetObjectCommand({
                    Bucket: bucket,
                    Key: `uploads/${filename}`
                })
            );

            return {
                stream: result.Body,
                contentType,
                contentLength: result.ContentLength
            };

        } catch (error) {
            if (
                error.code === "ENOENT" ||
                error.name === "NoSuchKey" ||
                error.name === "NotFound"
            ) {
                throw storageError("Image not found", 404);
            }

            throw error;
        }
    }

    async function deleteImage(filename) {
        validateFilename(filename);

        if (driver === "local") {
            try {
                await fs.unlink(
                    path.join(uploadDir, filename)
                );
            } catch (error) {
                if (error.code !== "ENOENT") {
                    throw error;
                }
            }
        } else {
            await client.send(
                new DeleteObjectCommand({
                    Bucket: bucket,
                    Key: `uploads/${filename}`
                })
            );
        }
    }

    return {
        driver,
        saveImage,
        getImage,
        deleteImage
    };
}

module.exports = {
    createStorageService,
    validateFilename
};
