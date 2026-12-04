# Eatify Backend

This is the backend server for the Eatify food ordering platform. It is built with Node.js, Express, and MongoDB.

## Features
- RESTful API for restaurants, products, vendors, and orders
- Vendor authentication and management
- Order management for vendors and customers
- PayPal payment integration
- MongoDB for persistent data storage

## Tech Stack
- Node.js
- Express.js
- MongoDB (Mongoose)
- PayPal SDK

## Getting Started

### Prerequisites
- Node.js and npm
- MongoDB (local or Atlas)
- PayPal developer account (for payments)

### Installation

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd Eatify/BACKEND
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Set up environment variables:**
   - Create a `.env` file in the `BACKEND` folder with the following:
     ```env
     PORT=4000
     MONGO_URI=your_mongodb_connection_string
     JWT_SECRET=your_jwt_secret
     PAYPAL_CLIENT_ID=your_paypal_client_id
     PAYPAL_CLIENT_SECRET=your_paypal_client_secret
     ```
4. **Start the server:**
   ```bash
   npm run dev
   ```
   The server will run on `http://localhost:4000` by default.

## API Endpoints
- `/vendor` - Vendor registration and login
- `/firm` - Restaurant management
- `/product` - Product management
- `/order` - Order management
- `/payment` - PayPal payment routes

## License
MIT
