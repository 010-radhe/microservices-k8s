# Kubernetes Microservices Learning Project

> A production-style Kubernetes microservices platform for learning Kubernetes deeply, targeting CKAD exam preparation and DevOps roles.

## 📁 Project Structure

```
microservices-k8s/
├── services/          # Application source code (Node.js apps, Dockerfiles)
│   ├── api-gateway/
│   ├── user-service/
│   └── order-service/
│
├── k8s/              # Kubernetes manifests (YAML files)
│   ├── api-gateway/
│   ├── user-service/
│   ├── order-service/
│   ├── namespaces/
│   ├── rbac/
│   └── network-policy/
│
├── deploy.sh         # Deployment script (Linux/Mac)
├── deploy.ps1         # Deployment script (Windows)
└── README.md          # This file
```

## 🎯 What's Where?

### `services/` Folder
Contains the **application source code**:
- Node.js application files (`app.js`)
- Dockerfiles for containerization
- Package.json files

**Purpose**: Build Docker images from these services.

### `k8s/` Folder
Contains the **Kubernetes configuration files**:
- Deployments (pod definitions, replicas, probes)
- Services (ClusterIP, NodePort)
- ConfigMaps & Secrets (configuration)
- HPA (auto-scaling)
- Network Policies (security)
- RBAC (access control)
- Ingress (routing)

**Purpose**: Deploy and manage services in Kubernetes cluster.

## 🚀 Quick Start

1. **Build Docker images** from `services/` folder
2. **Deploy to Kubernetes** using files in `k8s/` folder

See `k8s/README.md` for detailed deployment instructions.

## 📚 Documentation

- **`k8s/README.md`**: Complete deployment guide and Kubernetes concepts
- **`PROJECT_SUMMARY.md`**: Detailed project overview and benefits
- **`QUICK_ANSWERS.md`**: Quick reference for interviews/presentations

## 🏗️ Architecture

Three microservices:
- **user-service** (Port 3000): User data management
- **order-service** (Port 3001): Order processing, calls user-service
- **api-gateway** (Port 3002): Single entry point for external traffic

## 📦 What to Push to GitHub

**Push the entire `microservices-k8s/` folder** - it contains both:
- Application code (`services/`)
- Kubernetes manifests (`k8s/`)

Both are needed for a complete project.

---

For detailed information, see `k8s/README.md`
