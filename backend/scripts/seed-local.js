const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Vendor = require('../models/Vendor');
const Firm = require('../models/Firm');
const Product = require('../models/Product');

const restaurants = [
    {
        name: 'Demo Andhra Kitchen',
        area: 'Srikakulam',
        region: 'south-indian',
        category: 'non-veg',
        products: [
            ['Chicken Biryani', '249', 'non-veg'],
            ['Vegetable Biryani', '179', 'veg'],
            ['Chicken Curry', '199', 'non-veg']
        ]
    },
    {
        name: 'Demo Green Kitchen',
        area: 'Visakhapatnam',
        region: 'south-indian',
        category: 'veg',
        products: [
            ['Masala Dosa', '89', 'veg'],
            ['Idli Sambar', '59', 'veg'],
            ['Vegetable Meals', '149', 'veg']
        ]
    },
    {
        name: 'Demo Urban Cafe',
        area: 'Hyderabad',
        region: 'italian',
        category: 'fast food',
        products: [
            ['Veg Pizza', '229', 'veg'],
            ['French Fries', '99', 'snacks'],
            ['Cheese Sandwich', '129', 'dairy']
        ]
    }
];

async function seed() {
    const uri = process.env.MONGO_URI;
    const password = process.env.LOCAL_SEED_PASSWORD;

    if (!uri || !password || password.length < 12) {
        throw new Error('Required local seed configuration missing');
    }

    // Prevent accidental execution against Atlas.
    const target = new URL(uri);

    if (
        target.protocol !== 'mongodb:' ||
        target.hostname !==
            'mongodb-local.eatify.svc.cluster.local' ||
        target.pathname !== '/eatify_local'
    ) {
        throw new Error('Seeding permitted only on local MongoDB');
    }

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000
    });

    if (mongoose.connection.name !== 'eatify_local') {
        throw new Error('Unexpected database destination');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    for (let i = 0; i < restaurants.length; i++) {
        const data = restaurants[i];

        const vendor = await Vendor.findOneAndUpdate(
            { email: `demo.vendor${i + 1}@example.invalid` },
            {
                username: `Demo Vendor ${i + 1}`,
                $setOnInsert: {
                    password: hashedPassword
                }
            },
            {
                upsert: true,
                returnDocument: 'after',
                runValidators: true
            }
        );

        const firm = await Firm.findOneAndUpdate(
            { firmName: data.name },
            {
                area: data.area,
                region: [data.region],
                category: [data.category],
                offer: '10% OFF',
                vendor: [vendor._id]
            },
            {
                upsert: true,
                returnDocument: 'after',
                runValidators: true
            }
        );

        await Vendor.updateOne(
            { _id: vendor._id },
            { $set: { firm: [firm._id] } }
        );

        for (const [name, price, category] of data.products) {
            const product = await Product.findOneAndUpdate(
                {
                    productName: name,
                    firm: { $in: [firm._id] }
                },
                {
                    price,
                    category: [category],
                    bestSeller: false,
                    description: 'Synthetic DevOps test product',
                    $set: { firm: [firm._id] }
                },
                {
                    upsert: true,
                    returnDocument: 'after',
                    runValidators: true
                }
            );

            await Firm.updateOne(
                { _id: firm._id },
                { $addToSet: { products: product._id } }
            );
        }

        console.log('Seeded:', data.name);
    }

    console.log('Vendors:', await Vendor.countDocuments());
    console.log('Restaurants:', await Firm.countDocuments());
    console.log('Products:', await Product.countDocuments());
    console.log('LOCAL SEED COMPLETED');
}

seed()
    .catch(err => {
        console.error('Seed failed:', err.name, err.code || '');
        if (err.code === 2) console.error(err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
