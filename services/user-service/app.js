/**
 * User Service - Simple Node.js Microservice
 * Purpose: Demonstrates a basic microservice that can be deployed to Kubernetes
 * 
 * This service exposes a /user endpoint that returns user information.
 * In production, this would connect to a database - here we keep it simple for learning.
 */

const express = require('express');
const app = express();

// Read configuration from environment variables (injected via ConfigMap/Secret)
const PORT = process.env.PORT || 3000;
const SERVICE_NAME = process.env.SERVICE_NAME || 'user-service';
const ENVIRONMENT = process.env.ENVIRONMENT || 'development';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PASSWORD = process.env.DB_PASSWORD || 'default-password';

// Middleware
app.use(express.json());

// Health check endpoint - Used by Kubernetes LIVENESS probe
// Returns 200 if the application is running (not crashed)
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy',
    service: SERVICE_NAME,
    timestamp: new Date().toISOString()
  });
});

// Readiness check endpoint - Used by Kubernetes READINESS probe
// Returns 200 only when the service is ready to accept traffic
// In real apps, this might check database connections, cache warmup, etc.
app.get('/ready', (req, res) => {
  // Simulate readiness check (in production, verify DB connection, etc.)
  const isReady = true;
  
  if (isReady) {
    res.status(200).json({ 
      status: 'ready',
      service: SERVICE_NAME
    });
  } else {
    res.status(503).json({ 
      status: 'not ready',
      service: SERVICE_NAME
    });
  }
});

// Main business endpoint
app.get('/user', (req, res) => {
  // Simulated user data
  const users = [
    { id: 1, name: 'Alice Johnson', email: 'alice@example.com' },
    { id: 2, name: 'Bob Smith', email: 'bob@example.com' },
    { id: 3, name: 'Charlie Brown', email: 'charlie@example.com' }
  ];

  res.json({
    service: SERVICE_NAME,
    environment: ENVIRONMENT,
    pod: process.env.HOSTNAME || 'unknown', // Kubernetes sets HOSTNAME to pod name
    users: users
  });
});

// Get specific user by ID
app.get('/user/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  const users = [
    { id: 1, name: 'Alice Johnson', email: 'alice@example.com' },
    { id: 2, name: 'Bob Smith', email: 'bob@example.com' },
    { id: 3, name: 'Charlie Brown', email: 'charlie@example.com' }
  ];
  
  const user = users.find(u => u.id === userId);
  
  if (user) {
    res.json({ service: SERVICE_NAME, user: user });
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[${SERVICE_NAME}] Running on port ${PORT}`);
  console.log(`[${SERVICE_NAME}] Environment: ${ENVIRONMENT}`);
  console.log(`[${SERVICE_NAME}] DB Host: ${DB_HOST}`);
});

