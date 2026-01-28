/**
 * API Gateway - Entry Point for External Traffic
 * Purpose: Routes external requests to internal microservices
 * 
 * KEY LEARNING POINTS:
 * 1. This is the only service exposed externally (NodePort/Ingress)
 * 2. All internal services use ClusterIP (not accessible from outside)
 * 3. Gateway pattern is common in microservices architecture
 * 4. In production, consider: Kong, NGINX, Traefik, or cloud API Gateways
 */

const express = require('express');
const http = require('http');
const app = express();

// Configuration
const PORT = process.env.PORT || 3002;
const SERVICE_NAME = process.env.SERVICE_NAME || 'api-gateway';
const ENVIRONMENT = process.env.ENVIRONMENT || 'development';

// Internal service endpoints (resolved via Kubernetes DNS)
const USER_SERVICE_HOST = process.env.USER_SERVICE_HOST || 'user-service';
const USER_SERVICE_PORT = process.env.USER_SERVICE_PORT || '3000';
const ORDER_SERVICE_HOST = process.env.ORDER_SERVICE_HOST || 'order-service';
const ORDER_SERVICE_PORT = process.env.ORDER_SERVICE_PORT || '3001';

app.use(express.json());

// Health and readiness endpoints
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy',
    service: SERVICE_NAME,
    timestamp: new Date().toISOString()
  });
});

app.get('/ready', (req, res) => {
  res.status(200).json({ status: 'ready', service: SERVICE_NAME });
});

// Root endpoint - API documentation
app.get('/', (req, res) => {
  res.json({
    service: SERVICE_NAME,
    version: '1.0.0',
    environment: ENVIRONMENT,
    endpoints: {
      '/user': 'Get all users (proxied to user-service)',
      '/user/:id': 'Get user by ID',
      '/order': 'Get all orders (proxied to order-service)',
      '/order/:id': 'Get order by ID',
      '/health': 'Health check endpoint',
      '/ready': 'Readiness check endpoint'
    },
    kubernetes: {
      pod: process.env.HOSTNAME || 'unknown',
      namespace: process.env.POD_NAMESPACE || 'unknown'
    }
  });
});

// Helper function for proxying requests
function proxyRequest(host, port, path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET',
      timeout: 10000,
      headers: {
        'X-Forwarded-By': 'api-gateway'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    req.end();
  });
}

// Route: /user -> user-service
app.get('/user', async (req, res) => {
  try {
    console.log(`[Gateway] Routing /user to ${USER_SERVICE_HOST}:${USER_SERVICE_PORT}`);
    const response = await proxyRequest(USER_SERVICE_HOST, USER_SERVICE_PORT, '/user');
    res.status(response.statusCode).json({
      gateway: SERVICE_NAME,
      proxiedTo: 'user-service',
      response: response.data
    });
  } catch (error) {
    console.error('[Gateway] Error routing to user-service:', error.message);
    res.status(503).json({
      gateway: SERVICE_NAME,
      error: 'user-service unavailable',
      details: error.message
    });
  }
});

app.get('/user/:id', async (req, res) => {
  try {
    const response = await proxyRequest(USER_SERVICE_HOST, USER_SERVICE_PORT, `/user/${req.params.id}`);
    res.status(response.statusCode).json({
      gateway: SERVICE_NAME,
      proxiedTo: 'user-service',
      response: response.data
    });
  } catch (error) {
    res.status(503).json({ gateway: SERVICE_NAME, error: 'user-service unavailable' });
  }
});

// Route: /order -> order-service
app.get('/order', async (req, res) => {
  try {
    console.log(`[Gateway] Routing /order to ${ORDER_SERVICE_HOST}:${ORDER_SERVICE_PORT}`);
    const response = await proxyRequest(ORDER_SERVICE_HOST, ORDER_SERVICE_PORT, '/order');
    res.status(response.statusCode).json({
      gateway: SERVICE_NAME,
      proxiedTo: 'order-service',
      response: response.data
    });
  } catch (error) {
    console.error('[Gateway] Error routing to order-service:', error.message);
    res.status(503).json({
      gateway: SERVICE_NAME,
      error: 'order-service unavailable',
      details: error.message
    });
  }
});

app.get('/order/:id', async (req, res) => {
  try {
    const response = await proxyRequest(ORDER_SERVICE_HOST, ORDER_SERVICE_PORT, `/order/${req.params.id}`);
    res.status(response.statusCode).json({
      gateway: SERVICE_NAME,
      proxiedTo: 'order-service',
      response: response.data
    });
  } catch (error) {
    res.status(503).json({ gateway: SERVICE_NAME, error: 'order-service unavailable' });
  }
});

// Catch-all for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    gateway: SERVICE_NAME,
    error: 'Route not found',
    requestedPath: req.originalUrl,
    availableRoutes: ['/user', '/order', '/health', '/ready']
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[${SERVICE_NAME}] Running on port ${PORT}`);
  console.log(`[${SERVICE_NAME}] Environment: ${ENVIRONMENT}`);
  console.log(`[${SERVICE_NAME}] Routing /user -> ${USER_SERVICE_HOST}:${USER_SERVICE_PORT}`);
  console.log(`[${SERVICE_NAME}] Routing /order -> ${ORDER_SERVICE_HOST}:${ORDER_SERVICE_PORT}`);
});

