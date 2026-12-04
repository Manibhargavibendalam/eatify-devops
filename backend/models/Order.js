const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    orderId: {
        type: String
    },
    customerName: {
        type: String,
        default: 'Customer'
    },
    customerPhone: {
        type: String,
        default: ''
    },
    customerEmail: {
        type: String
    },
    customerAddress: {
        type: String,
        default: ''
    },
    items: [
        {
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Product'
            },
            productName: String,
            quantity: {
                type: Number,
                default: 1
            },
            price: Number
        }
    ],
    totalAmount: {
        type: Number,
        required: true
    },
    firm: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Firm'
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'preparing', 'out-for-delivery', 'delivered', 'cancelled'],
        default: 'pending'
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'online', 'paypal'],
        default: 'cash'
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    },
    paymentTransactionId: {
        type: String
    },
    paypalTransactionId: {
        type: String
    },
    orderDate: {
        type: Date
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
