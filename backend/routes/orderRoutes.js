const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const verifyToken = require('../middlewares/verifyToken');

// Create order for customer (without firmId requirement) - MUST BE FIRST
router.post('/customer/create', orderController.createCustomerOrder);

// Get orders by customer email
router.get('/customer/:email', orderController.getOrdersByCustomer);

// Create order (public - for customers with firmId)
router.post('/:firmId/create', orderController.createOrder);

// Get all orders for a firm (temporarily without auth for testing)
router.get('/:firmId/orders', orderController.getOrdersByFirm);

// Get single order
router.get('/single/:orderId', orderController.getOrderById);

// Update order status (protected - for vendors)
router.put('/:orderId/status', verifyToken, orderController.updateOrderStatus);

// Delete order (protected - for vendors)
router.delete('/:orderId', verifyToken, orderController.deleteOrder);

module.exports = router;
