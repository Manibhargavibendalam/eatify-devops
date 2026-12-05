const MAX_FILE_SIZE = 5 * 1024 * 1024;

function detectImageType(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
        return null;
    }

    // JPEG
    if (
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
    ) {
        return { extension: "jpg", mimeType: "image/jpeg" };
    }

    // PNG
    if (
        buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        )
    ) {
        return { extension: "png", mimeType: "image/png" };
    }

    // GIF
    const gifHeader = buffer.toString("ascii", 0, 6);

    if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
        return { extension: "gif", mimeType: "image/gif" };
    }

    // WebP
    if (
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
        return { extension: "webp", mimeType: "image/webp" };
    }

    // AVIF
    if (
        buffer.toString("ascii", 4, 8) === "ftyp" &&
        ["avif", "avis"].includes(
            buffer.toString("ascii", 8, 12)
        )
    ) {
        return { extension: "avif", mimeType: "image/avif" };
    }

    return null;
}

function validateImage(file) {
    if (
        !file ||
        !Buffer.isBuffer(file.buffer) ||
        file.buffer.length === 0
    ) {
        throw Object.assign(
            new Error("Invalid image file"),
            { statusCode: 400 }
        );
    }

    if (file.buffer.length > MAX_FILE_SIZE) {
        throw Object.assign(
            new Error("Image exceeds 5 MiB"),
            { statusCode: 413 }
        );
    }

    const detected = detectImageType(file.buffer);

    if (!detected || detected.mimeType !== file.mimetype) {
        throw Object.assign(
            new Error("Invalid or unsupported image content"),
            { statusCode: 415 }
        );
    }

    return detected;
}

module.exports = {
    detectImageType,
    validateImage
};
