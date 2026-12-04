const Vendor = require('../models/Vendor');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const SECRET_KEY = process.env.JWT_SECRET;

const verifyToken = async (req, res, next) => {
    let token = req.headers['authorization'] || req.headers['x-access-token'] || req.headers['token'];
    
    console.log('verifyToken: received token header:', token ? 'yes' : 'no');

    if (!token) {
        return res.status(401).json({ error: 'Token is required' });
    }

    if (typeof token === 'string' && token.startsWith('Bearer ')) {
        token = token.slice(7).trim();
    }

    if (!SECRET_KEY) {
        console.error('SECRET_KEY or JWT_SECRET is not set in environment');
        return res.status(500).json({ error: 'Server configuration error: SECRET_KEY not set' });
    }

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        const vendor = await Vendor.findById(decoded.vendorId);

        if (!vendor) {
            return res.status(404).json({ error: 'Vendor not found' });
        }

        req.vendorId = vendor._id;
        next();
    } catch (err) {
        console.error('Token verification error:', err.message);
        return res.status(403).json({ error: 'Invalid or expired token' });
    }
};

module.exports = verifyToken;
