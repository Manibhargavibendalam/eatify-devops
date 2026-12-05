const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const { createMetrics } = require('../services/metrics');

test('MongoDB connection gauge reflects connection state',
    async () => {
        const connection = { readyState: 1 };
        const metrics = createMetrics(connection);

        let output = await metrics.register.metrics();

        assert.match(
            output,
            /eatify_mongodb_connected 1/
        );

        connection.readyState = 0;

        output = await metrics.register.metrics();

        assert.match(
            output,
            /eatify_mongodb_connected 0/
        );
    }
);

test('HTTP requests produce counters and latency metrics',
    async (t) => {
        const metrics = createMetrics({ readyState: 1 });

        const app = express();

        app.use(metrics.middleware);

        app.get('/product/:id', (req, res) => {
            res.status(200).json({ ok: true });
        });

        app.get('/health/live', (req, res) => {
            res.status(200).send('alive');
        });

        const server = app.listen(0, '127.0.0.1');

        t.after(() => new Promise(resolve =>
            server.close(resolve)
        ));

        await once(server, 'listening');

        const base =
            `http://127.0.0.1:${server.address().port}`;

        for (const id of ['private-id-123', 'private-id-456']) {
            const response = await fetch(
                `${base}/product/${id}`
            );

            assert.equal(response.status, 200);
            await response.text();
        }

        const health = await fetch(`${base}/health/live`);
        await health.text();

        const output = await metrics.register.metrics();

        assert.match(output, /eatify_http_requests_total/);
        assert.match(output, /eatify_http_request_duration_seconds_count/);

        assert.match(
            output,
            /eatify_http_requests_total\{method="GET",route="\/product",status_code="200"\} 2/
        );

        assert.doesNotMatch(output, /private-id-123/);
        assert.doesNotMatch(output, /private-id-456/);
        assert.doesNotMatch(output, /route="\/health\/live"/);
    }
);

test('Dedicated metrics server serves only GET /metrics',
    async (t) => {
        const metrics = createMetrics({ readyState: 1 });

        const server = metrics.startServer(
            0,
            '127.0.0.1'
        );

        t.after(() => new Promise(resolve =>
            server.close(resolve)
        ));

        await once(server, 'listening');

        const base =
            `http://127.0.0.1:${server.address().port}`;

        const response = await fetch(`${base}/metrics`);

        assert.equal(response.status, 200);

        const output = await response.text();

        assert.match(output, /eatify_mongodb_connected 1/);

        const missing = await fetch(`${base}/`);

        assert.equal(missing.status, 404);
        await missing.text();

        const post = await fetch(`${base}/metrics`, {
            method: 'POST'
        });

        assert.equal(post.status, 404);
        await post.text();
    }
);
