const paypal = require('@paypal/checkout-server-sdk');
const { client } = require('../config/paypal');
const Order = require('../models/Order');

// Create PayPal order
const createPayPalOrder = async (req, res) => {
    const { amount, currency = 'USD', orderId } = req.body;

    try {
        const request = new paypal.orders.OrdersCreateRequest();
        request.prefer("return=representation");
        request.requestBody({
            intent: 'CAPTURE',
            purchase_units: [{
                amount: {
                    currency_code: currency,
                    value: amount.toString()
                },
                description: `Eatify Order Payment`,
                custom_id: orderId // Link to your order
            }]
        });

        const paypalOrder = await client().execute(request);

        res.status(200).json({
            success: true,
            orderID: paypalOrder.result.id,
            status: paypalOrder.result.status
        });
    } catch (error) {
        console.error('PayPal create order error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create PayPal order'
        });
    }
};

// Capture PayPal payment (after customer approves)
const capturePayPalPayment = async (req, res) => {
    const { paypalOrderId, orderId } = req.body;

    try {
        const request = new paypal.orders.OrdersCaptureRequest(paypalOrderId);
        request.requestBody({});

        const capture = await client().execute(request);

        if (capture.result.status === 'COMPLETED') {
            // Update your order as paid
            if (orderId) {
                await Order.findByIdAndUpdate(orderId, {
                    paymentStatus: 'paid',
                    paymentMethod: 'paypal',
                    paypalTransactionId: capture.result.id
                });
            }

            res.status(200).json({
                success: true,
                message: 'Payment successful',
                transactionId: capture.result.id,
                status: capture.result.status
            });
        } else {
            res.status(400).json({
                success: false,
                error: 'Payment not completed',
                status: capture.result.status
            });
        }
    } catch (error) {
        console.error('PayPal capture error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to capture payment'
        });
    }
};

// Get PayPal Client ID for frontend
const getPayPalClientId = (req, res) => {
    res.status(200).json({
        success: true,
        clientId: process.env.PAYPAL_CLIENT_ID
    });
};

module.exports = {
    createPayPalOrder,
    capturePayPalPayment,
    getPayPalClientId
};
