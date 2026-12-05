const Firm = require("../models/Firm");
const Vendor = require("../models/Vendor");
const { uploadImage } = require("../middlewares/uploadMiddleware");
const { createStorageService } = require("../services/storageService");
const { cleanupRejectedUpload } = require("../services/uploadCleanup");

const addFirm = async (req, res) => {
  let storage;
  let image;
  let documentSaved = false;

  try {
    const { firmName, area, category, region, offer } = req.body;



    const vendor = await Vendor.findById(req.vendorId);
    if (!vendor) {
      return res.status(200).json({
        message: "Vendor not found",
      });
    }
    
    if(vendor.firm.length > 0){
      return res.status(400).json({
        message:"Vendor can have only one firm",
      })
    }
    if (req.file) {
      storage = createStorageService();
      image = await storage.saveImage(req.file);
    }

    const firm = new Firm({
      firmName,
      area,
      category,
      region,
      offer,
      image,
      vendor: vendor._id,
    });

    const savedFirm = await firm.save();
    documentSaved = true;

    const firmId = savedFirm._id;

    vendor.firm.push(savedFirm._id);

    await vendor.save();

    return res.status(201).json({
      success: true,
      message: "Firm added successfully",
      firmId: firmId,
    });
  } catch (error) {
    await cleanupRejectedUpload({
      storage,
      filename: image,
      documentSaved,
      error
    });

    if ([400, 413, 415].includes(error.statusCode)) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      });
    }

    console.error("Restaurant creation failed");

    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error:
          "A firm with this name already exists. Please use a different name.",
      });
    }

    return res.status(500).json({
      error: "Internal server error",
    });
  }
};

const deleteFirmById = async (req, res) => {
  try {
    const firmId = req.params.firmId;
    const deletedFirm = await Firm.findByIdAndDelete(firmId);

    if (!deletedFirm) {
      return res.status(404).json({
        error: "No product found",
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
};

module.exports = { addFirm: [uploadImage, addFirm], deleteFirmById };
