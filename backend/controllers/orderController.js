const Order = require('../models/Order');
const Firm = require('../models/Firm');

// Create a new order
const createOrder = async (req, res) => {
    const { customerName, customerPhone, customerAddress, items, totalAmount, paymentMethod } = req.body;
    const firmId = req.params.firmId;

    try {
        const firm = await Firm.findById(firmId);
        if (!firm) {
            return res.status(404).json({ success: false, error: 'Firm not found' });
        }

        const newOrder = new Order({
            customerName,
            customerPhone,
            customerAddress,
            items,
            totalAmount,
            firm: firmId,
            paymentMethod: paymentMethod || 'cash',
            status: 'pending'
        });

        await newOrder.save();

        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            order: newOrder
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ success: false, error: 'Failed to create order' });
    }
};

// Get all orders for a firm (for vendor dashboard)
const getOrdersByFirm = async (req, res) => {
    const firmId = req.params.firmId;

    try {
        const orders = await Order.find({ firm: firmId })
            .populate('items.product')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch orders' });
    }
};

// Get single order by ID
const getOrderById = async (req, res) => {
    const orderId = req.params.orderId;

    try {
        const order = await Order.findById(orderId).populate('items.product');

        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        res.status(200).json({
            success: true,
            order
        });
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch order' });
    }
};

// Update order status
const updateOrderStatus = async (req, res) => {
    const orderId = req.params.orderId;
    const { status } = req.body;

    try {
        const order = await Order.findByIdAndUpdate(
            orderId,
            { status },
            { new: true }
        );

        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        res.status(200).json({
            success: true,
            message: 'Order status updated',
            order
        });
    } catch (error) {
        console.error('Error updating order:', error);
        res.status(500).json({ success: false, error: 'Failed to update order' });
    }
};

// Delete order
const deleteOrder = async (req, res) => {
    const orderId = req.params.orderId;

    try {
        const order = await Order.findByIdAndDelete(orderId);

        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        res.status(200).json({
            success: true,
            message: 'Order deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting order:', error);
        res.status(500).json({ success: false, error: 'Failed to delete order' });
    }
};

// Create order for customer (from frontend checkout)
const createCustomerOrder = async (req, res) => {
    const { 
        id, 
        paymentId, 
        items, 
        total, 
        address, 
        date, 
        status, 
        userEmail, 
        paymentMethod 
    } = req.body;

    try {
        // Get firm ID from the first item (assuming all items are from same restaurant)
        let firmId = null;
        if (items && items.length > 0 && items[0].firmId) {
            firmId = items[0].firmId;
        }

        const newOrder = new Order({
            customerName: address?.name || 'Customer',
            customerPhone: address?.phone || '',
            customerAddress: `${address?.street || ''}, ${address?.city || ''} - ${address?.pincode || ''}`,
            items: items.map(item => ({
                productName: item.name || item.productName,
                quantity: item.quantity,
                price: item.price
            })),
            totalAmount: total,
            firm: firmId,
            paymentMethod: paymentMethod === 'paypal' ? 'paypal' : (paymentMethod === 'razorpay' ? 'online' : 'cash'),
            status: 'confirmed',
            orderId: id,
            paymentTransactionId: paymentId,
            customerEmail: userEmail,
            orderDate: date
        });

        await newOrder.save();

        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            order: newOrder
        });
    } catch (error) {
        console.error('Error creating customer order:', error);
        res.status(500).json({ success: false, error: 'Failed to create order', details: error.message });
    }
};

// Get orders by customer email
const getOrdersByCustomer = async (req, res) => {
    const customerEmail = req.params.email;

    try {
        const orders = await Order.find({ customerEmail: customerEmail })
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });
    } catch (error) {
        console.error('Error fetching customer orders:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch orders' });
    }
};

module.exports = {
    createOrder,
    getOrdersByFirm,
    getOrderById,
    updateOrderStatus,
    deleteOrder,
    createCustomerOrder,
    getOrdersByCustomer
};
