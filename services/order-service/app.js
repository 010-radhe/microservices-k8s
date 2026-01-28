/**
 * Order Service - Node.js Microservice with Internal Service Communication
 * Purpose: Demonstrates how microservices communicate within Kubernetes cluster
 * 
 * KEY LEARNING POINT:
 * This service calls user-service using Kubernetes internal DNS.
 * Format: <service-name>.<namespace>.svc.cluster.local:<port>
 * Or simply: <service-name>:<port> (within same namespace)
 */

const express = require('express');
const http = require('http');
const app = express();

// Configuration from environment (ConfigMaps inject these)
const PORT = process.env.PORT || 3001;
const SERVICE_NAME = process.env.SERVICE_NAME || 'order-service';
const ENVIRONMENT = process.env.ENVIRONMENT || 'development';

// IMPORTANT: This is how Kubernetes Service Discovery works
// The user-service hostname is resolved by Kubernetes DNS (CoreDNS)
const USER_SERVICE_HOST = process.env.USER_SERVICE_HOST || 'user-service';
const USER_SERVICE_PORT = process.env.USER_SERVICE_PORT || '3000';

app.use(express.json());

// Health check for Liveness Probe
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy',
    service: SERVICE_NAME,
    timestamp: new Date().toISOString()
  });
});

// Readiness check for Readiness Probe
app.get('/ready', (req, res) => {
  res.status(200).json({ 
    status: 'ready',
    service: SERVICE_NAME
  });
});

// Helper function to make HTTP requests to other services
function callService(host, port, path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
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

// Main business endpoint - creates an order and fetches user info
app.get('/order', async (req, res) => {
  try {
    // Call user-service via Kubernetes DNS
    // This demonstrates service-to-service communication within the cluster
    console.log(`Calling user-service at ${USER_SERVICE_HOST}:${USER_SERVICE_PORT}`);
    
    const userResponse = await callService(USER_SERVICE_HOST, USER_SERVICE_PORT, '/user');
    
    // Simulated orders
    const orders = [
      { id: 'ORD-001', product: 'Kubernetes Book', price: 49.99, status: 'shipped' },
      { id: 'ORD-002', product: 'Docker Guide', price: 39.99, status: 'pending' },
      { id: 'ORD-003', product: 'DevOps Handbook', price: 59.99, status: 'delivered' }
    ];

    res.json({
      service: SERVICE_NAME,
      environment: ENVIRONMENT,
      pod: process.env.HOSTNAME || 'unknown',
      orders: orders,
      userServiceResponse: userResponse,
      internalDNS: `${USER_SERVICE_HOST}:${USER_SERVICE_PORT}`
    });

  } catch (error) {
    console.error('Error calling user-service:', error.message);
    res.status(500).json({
      service: SERVICE_NAME,
      error: 'Failed to reach user-service',
      details: error.message,
      attemptedHost: `${USER_SERVICE_HOST}:${USER_SERVICE_PORT}`
    });
  }
});

// Get order by ID
app.get('/order/:id', (req, res) => {
  const orderId = req.params.id;
  const orders = [
    { id: 'ORD-001', product: 'Kubernetes Book', price: 49.99, userId: 1 },
    { id: 'ORD-002', product: 'Docker Guide', price: 39.99, userId: 2 },
    { id: 'ORD-003', product: 'DevOps Handbook', price: 59.99, userId: 1 }
  ];
  
  const order = orders.find(o => o.id === orderId);
  
  if (order) {
    res.json({ service: SERVICE_NAME, order: order });
  } else {
    res.status(404).json({ error: 'Order not found' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[${SERVICE_NAME}] Running on port ${PORT}`);
  console.log(`[${SERVICE_NAME}] Environment: ${ENVIRONMENT}`);
  console.log(`[${SERVICE_NAME}] User Service: ${USER_SERVICE_HOST}:${USER_SERVICE_PORT}`);
});

