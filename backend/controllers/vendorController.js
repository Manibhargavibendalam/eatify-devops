const Vendor = require("../models/Vendor");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

require("dotenv").config();

const SECRET_KEY = process.env.JWT_SECRET;


// Vendor Registration
const vendorRegister = async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const vendorEmail = await Vendor.findOne({ email });

        if (vendorEmail) {
            return res.status(400).json({
                success: false,
                message: "Email already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newVendor = new Vendor({
            username,
            email,
            password: hashedPassword
        });

        await newVendor.save();

        res.status(201).json({
            success: true,
            message: "Vendor registered successfully"
        });

        console.log("Vendor registered successfully");

    } catch (error) {
        console.error("Vendor registration failed:", error.message);

        res.status(500).json({
            success: false,
            error: "Internal server error"
        });
    }
};


// Vendor Login
const vendorLogin = async (req, res) => {
    const { email, password } = req.body;

    try {
        const vendor = await Vendor.findOne({ email })
            .select("+password");

        if (!vendor) {
            return res.status(400).json({
                error: "Invalid email or password"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            vendor.password
        );

        if (!isPasswordValid) {
            return res.status(400).json({
                error: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { vendorId: vendor._id },
            SECRET_KEY,
            { expiresIn: "1h" }
        );

        const vendorId = vendor._id;

        res.status(200).json({
            success: true,
            message: "Vendor logged in successfully",
            token,
            vendorId
        });

        console.log("Vendor login successful");

    } catch (error) {
        console.error("Vendor login failed:", error.message);

        res.status(500).json({
            success: false,
            error: "Internal server error"
        });
    }
};


// Retrieve all vendors
const getAllVendors = async (req, res) => {
    try {
        const vendors = await Vendor.find()
            .select("_id username firm")
            .populate("firm");

        res.status(200).json({ vendors });

    } catch (error) {
        console.error("Failed to retrieve vendors:", error.message);

        res.status(500).json({
            error: "Internal server error"
        });
    }
};


// Retrieve a single vendor
const getVendorById = async (req, res) => {
    const vendorId = req.params.id;

    try {
        if (!mongoose.isValidObjectId(vendorId)) {
            return res.status(400).json({
                error: "Invalid vendor ID"
            });
        }

        const vendor = await Vendor.findById(vendorId)
            .select("_id username firm")
            .populate("firm");

        if (!vendor) {
            return res.status(404).json({
                error: "Vendor not found"
            });
        }

        const vendorFirmId = vendor.firm?.[0]?._id || null;

        res.status(200).json({
            vendorId,
            vendorFirmId,
            vendor
        });

    } catch (error) {
        console.error("Failed to retrieve vendor:", error.message);

        res.status(500).json({
            error: "Internal server error"
        });
    }
};


module.exports = {
    vendorRegister,
    vendorLogin,
    getAllVendors,
    getVendorById
};
