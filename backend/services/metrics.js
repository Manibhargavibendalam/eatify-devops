const http = require('node:http');
const client = require('@prometheus-io/client');

function createMetrics(connection) {
    const register = new client.Registry();

    client.collectDefaultMetrics({
        register,
        prefix: 'eatify_'
    });

    const requestCount = new client.Counter({
        name: 'eatify_http_requests_total',
        help: 'Total completed HTTP requests',
        labelNames: ['method', 'route', 'status_code'],
        registers: [register]
    });

    const requestDuration = new client.Histogram({
        name: 'eatify_http_request_duration_seconds',
        help: 'HTTP request duration in seconds',
        labelNames: ['method', 'route', 'status_code'],
        buckets: [
            0.005, 0.01, 0.025, 0.05,
            0.1, 0.25, 0.5, 1, 2.5, 5, 10
        ],
        registers: [register]
    });

    new client.Gauge({
        name: 'eatify_mongodb_connected',
        help: 'MongoDB connection status: 1 connected, 0 disconnected',
        registers: [register],
        collect() {
            this.set(connection.readyState === 1 ? 1 : 0);
        }
    });

    const allowedMethods = new Set([
        'GET', 'POST', 'PUT', 'PATCH',
        'DELETE', 'HEAD', 'OPTIONS'
    ]);

    const routeGroups = new Set([
        'vendor', 'firm', 'product',
        'order', 'payment', 'uploads'
    ]);

    function classifyRoute(pathname) {
        if (pathname === '/') return '/';
        if (pathname === '/home') return '/home';

        const firstSegment = pathname.split('/')[1];

        if (routeGroups.has(firstSegment)) {
            return '/' + firstSegment;
        }

        return 'other';
    }

    function middleware(req, res, next) {
        if (
            req.path === '/health/live' ||
            req.path === '/health/ready'
        ) {
            return next();
        }

        const method = allowedMethods.has(req.method)
            ? req.method
            : 'OTHER';

        const route = classifyRoute(req.path);
        const start = process.hrtime.bigint();

        res.once('finish', () => {
            const duration =
                Number(process.hrtime.bigint() - start) / 1e9;

            const labels = {
                method,
                route,
                status_code: String(res.statusCode)
            };

            requestCount.inc(labels);
            requestDuration.observe(labels, duration);
        });

        next();
    }

    function startServer(port = 9464, host = '0.0.0.0') {
        const server = http.createServer(async (req, res) => {
            if (req.method !== 'GET' || req.url !== '/metrics') {
                res.writeHead(404);
                return res.end('Not found\n');
            }

            try {
                const metrics = await register.metrics();

                res.writeHead(200, {
                    'Content-Type': register.contentType,
                    'Cache-Control': 'no-store'
                });

                res.end(metrics);
            } catch {
                res.writeHead(500);
                res.end('Metrics collection failed\n');
            }
        });

        server.requestTimeout = 10000;
        server.headersTimeout = 5000;

        server.on('error', (err) => {
            console.error('Metrics server error:', err.code);
        });

        server.listen(port, host);

        return server;
    }

    return {
        register,
        middleware,
        startServer
    };
}

module.exports = { createMetrics };
