# =============================================================================
# Dockerfile for User Service
# =============================================================================
# This Dockerfile follows best practices for production containers:
# - Uses multi-stage builds (optional, shown as single stage for simplicity)
# - Uses a specific Node.js version (not 'latest')
# - Runs as non-root user for security
# - Minimizes layers and image size
# =============================================================================

# Use official Node.js Alpine image (smaller footprint)
# Alpine Linux is ~5MB vs ~100MB for regular Linux base images
FROM node:18-alpine

# Set working directory inside container
WORKDIR /app

# Copy package files first (Docker layer caching optimization)
# This way, npm install layer is cached unless package.json changes
COPY package*.json ./

# Install production dependencies only
# --omit=dev excludes devDependencies to reduce image size
RUN npm ci --omit=dev

# Copy application source code
COPY app.js ./

# Create non-root user for security (Kubernetes best practice)
# Running as root inside containers is a security risk
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Switch to non-root user
USER nodejs

# Expose the port the app runs on
# This is documentation - actual port mapping happens in Kubernetes Service
EXPOSE 3000

# Health check instruction (Docker-level, Kubernetes has its own probes)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Start the application
CMD ["node", "app.js"]

