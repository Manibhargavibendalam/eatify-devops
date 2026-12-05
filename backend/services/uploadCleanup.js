function isConfirmedWriteRejection(error) {
    return (
        error?.name === "ValidationError" ||
        error?.code === 11000
    );
}

async function cleanupRejectedUpload({
    storage,
    filename,
    documentSaved,
    error
}) {
    if (
        !storage ||
        !filename ||
        documentSaved ||
        !isConfirmedWriteRejection(error)
    ) {
        return false;
    }

    try {
        await storage.deleteImage(filename);
        return true;
    } catch {
        console.error("Rejected upload cleanup failed");
        return false;
    }
}

module.exports = {
    isConfirmedWriteRejection,
    cleanupRejectedUpload
};
