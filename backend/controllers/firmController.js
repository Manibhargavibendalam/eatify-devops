const Firm = require("../models/Firm");
const firm = require("../models/Firm");
const Vendor = require("../models/Vendor");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });

const addFirm = async (req, res) => {
  try {
    const { firmName, area, category, region, offer } = req.body;

    const image = req.file ? req.file.filename : undefined;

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

    const firmId = savedFirm._id;

    vendor.firm.push(savedFirm._id);

    await vendor.save();

    return res.status(201).json({
      success: true,
      message: "Firm added successfully",
      firmId: firmId,
    });
  } catch (error) {
    console.error("addFirm error:", error.message);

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
      details: error.message,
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

module.exports = { addFirm: [upload.single("image"), addFirm], deleteFirmById };
