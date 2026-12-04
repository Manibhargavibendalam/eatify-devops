const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

// Get PayPal Client ID (for frontend)
router.get('/paypal/client-id', paymentController.getPayPalClientId);

// Create PayPal order
router.post('/paypal/create-order', paymentController.createPayPalOrder);

// Capture PayPal payment
router.post('/paypal/capture-payment', paymentController.capturePayPalPayment);

module.exports = router;
