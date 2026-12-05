const imageController = require("./controllers/imageController");
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const path = require('path');
const cors = require('cors');

const vendorRoutes = require('./routes/vendorRoutes');
const firmRoutes = require('./routes/firmRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(bodyParser.json());

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Eatify API is running',
        status: 'ok'
    });
});

// Liveness endpoint
app.get('/health/live', (req, res) => {
    res.status(200).json({
        status: 'alive',
        service: 'eatify-backend'
    });
});

// Readiness endpoint
app.get('/health/ready', (req, res) => {
    const isReady = mongoose.connection.readyState === 1;

    res.status(isReady ? 200 : 503).json({
        status: isReady ? 'ready' : 'not-ready',
        database: isReady ? 'connected' : 'disconnected'
    });
});

// Existing application routes
app.use('/vendor', vendorRoutes);
app.use('/firm', firmRoutes);
app.use('/product', productRoutes);
app.use('/order', orderRoutes);
app.use('/payment', paymentRoutes);

// Serve uploaded images
app.get("/uploads/:imageName", imageController.getImage);

// Existing test route
app.get('/home', (req, res) => {
    res.send('<h1>Welcome to Cos88 cuisine</h1>');
});

// Connect to MongoDB and start the server
async function start() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log('MongoDB connected successfully');

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server is running on port ${PORT}`);
        });

    } catch (err) {
        console.error(
            'Failed to connect to MongoDB:',
            err.message
        );

        process.exit(1);
    }
}

start();