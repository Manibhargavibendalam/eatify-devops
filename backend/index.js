const imageController = require("./controllers/imageController");
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const path = require('path');
const cors = require('cors');
const { createMetrics } = require('./services/metrics');

const vendorRoutes = require('./routes/vendorRoutes');
const firmRoutes = require('./routes/firmRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();
const PORT = process.env.PORT || 4000;

const metrics = createMetrics(mongoose.connection);

app.use(metrics.middleware);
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

// Reject database-dependent requests while disconnected
app.use(['/vendor', '/firm', '/product', '/order', '/payment'],
    (req, res, next) => {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                status: 'unavailable',
                message: 'Database temporarily unavailable'
            });
        }
        next();
    }
);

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

// Connect to MongoDB with retry support
async function connectWithRetry() {
    while (true) {
        try {
            await mongoose.connect(process.env.MONGO_URI, {
                serverSelectionTimeoutMS: 15000,
                connectTimeoutMS: 10000
            });

            console.log('MongoDB connected successfully');
            return;
        } catch (err) {
            console.error(
                'MongoDB connection failed; retrying in 5 seconds',
                err.name
            );

            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}

// Start HTTP server independently of database availability
if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is required');
    process.exit(1);
}

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
    connectWithRetry();

    if (process.env.METRICS_ENABLED === 'true') {
        metrics.startServer(9464);
    }
});
