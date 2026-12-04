const paypal = require('@paypal/checkout-server-sdk');

function environment() {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

    const mode = process.env.PAYPAL_MODE || 'sandbox';

    if (mode === 'live') {
        return new paypal.core.LiveEnvironment(
            clientId,
            clientSecret
        );
    }

    if (mode === 'sandbox') {
        return new paypal.core.SandboxEnvironment(
            clientId,
            clientSecret
        );
    }

    throw new Error('Invalid PAYPAL_MODE');
}

function client() {
    return new paypal.core.PayPalHttpClient(
        environment()
    );
}

module.exports = { client };