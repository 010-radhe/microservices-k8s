# Kubernetes Microservices Learning Project

> A production-style Kubernetes setup for learning Kubernetes deeply, targeting CKAD exam preparation and DevOps roles.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Folder Structure Explained](#folder-structure-explained)
- [CKAD Exam Topics Mapping](#ckad-exam-topics-mapping)
- [Detailed Deployment Guide](#detailed-deployment-guide)
- [Testing the Application](#testing-the-application)
- [Kubernetes Concepts Covered](#kubernetes-concepts-covered)
- [Troubleshooting](#troubleshooting)
- [Real-World Mapping](#real-world-mapping)

---

## Overview

This project contains three microservices demonstrating real-world Kubernetes patterns:

| Service | Port | Type | Description |
|---------|------|------|-------------|
| **user-service** | 3000 | ClusterIP | Returns user data |
| **order-service** | 3001 | ClusterIP | Returns orders, calls user-service |
| **api-gateway** | 3002 | NodePort | Routes external traffic to internal services |

## Architecture

```
                    ┌─────────────────────────────────────────────────┐
                    │                 Kubernetes Cluster              │
                    │  ┌───────────────────────────────────────────┐  │
    External        │  │              dev namespace                 │  │
    Traffic         │  │                                           │  │
        │           │  │   ┌─────────────┐    ┌─────────────┐     │  │
        ▼           │  │   │ user-service│◄───│order-service│     │  │
   ┌─────────┐      │  │   │  (ClusterIP)│    │  (ClusterIP)│     │  │
   │ Ingress │──────┼──┼──►│  Port: 3000 │    │  Port: 3001 │     │  │
   └─────────┘      │  │   └─────────────┘    └──────▲──────┘     │  │
        │           │  │          ▲                   │            │  │
        │           │  │          │                   │            │  │
        ▼           │  │   ┌──────┴───────────────────┴──────┐    │  │
   ┌─────────┐      │  │   │         api-gateway             │    │  │
   │NodePort │──────┼──┼──►│         (NodePort)              │    │  │
   │ :30080  │      │  │   │         Port: 3002              │    │  │
   └─────────┘      │  │   └─────────────────────────────────┘    │  │
                    │  │                                           │  │
                    │  └───────────────────────────────────────────┘  │
                    └─────────────────────────────────────────────────┘
```

## Prerequisites

1. **Minikube** installed and running
2. **kubectl** installed and configured
3. **Docker** (for building images)

### Verify Installation

```bash
# Check minikube
minikube version

# Check kubectl
kubectl version --client

# Check Docker
docker --version
```

## Quick Start

### 1. Start Minikube

```bash
# Start with sufficient resources and CNI for NetworkPolicies
minikube start --cpus=4 --memory=8192 --cni=calico

# Enable required addons
minikube addons enable metrics-server  # Required for HPA
minikube addons enable ingress         # Required for Ingress
```

### 2. Build Docker Images (use Minikube's Docker)

```bash
# Point Docker to Minikube's daemon
# Windows PowerShell:
& minikube -p minikube docker-env --shell powershell | Invoke-Expression

# Linux/Mac:
eval $(minikube docker-env)

# Build images
cd ../services

docker build -t user-service:latest ./user-service
docker build -t order-service:latest ./order-service
docker build -t api-gateway:latest ./api-gateway
```

### 3. Deploy Everything

```bash
cd ../k8s

# Create namespaces first
kubectl apply -f namespaces/

# Create RBAC resources
kubectl apply -f rbac/

# Deploy services (order matters for dependencies)
kubectl apply -f user-service/
kubectl apply -f order-service/
kubectl apply -f api-gateway/

# Apply network policies
kubectl apply -f network-policy/
```

### 4. Verify Deployment

```bash
# Check all resources in dev namespace
kubectl get all -n dev

# Check pods are running
kubectl get pods -n dev -w

# Check services
kubectl get svc -n dev
```

### 5. Access the Application

```bash
# Option 1: Via NodePort
minikube service api-gateway -n dev

# Option 2: Get the URL manually
minikube ip  # Get the IP
# Access: http://<minikube-ip>:30080

# Option 3: Via Ingress (if configured)
# Add to hosts file: <minikube-ip> microservices.local
# Access: http://microservices.local
```

---

## Folder Structure Explained

```
k8s/
├── namespaces/           # Namespace definitions
│   ├── dev.yaml          # Development environment
│   └── prod.yaml         # Production environment
│
├── user-service/         # User microservice manifests
│   ├── deployment.yaml   # Pod template, replicas, probes
│   ├── service.yaml      # ClusterIP service for internal access
│   ├── configmap.yaml    # Non-sensitive configuration
│   ├── secret.yaml       # Sensitive data (passwords, keys)
│   └── hpa.yaml          # Auto-scaling configuration
│
├── order-service/        # Order microservice manifests
│   ├── deployment.yaml   # Demonstrates inter-service communication
│   ├── service.yaml      # ClusterIP service
│   ├── configmap.yaml    # Service discovery configuration
│   └── hpa.yaml          # Auto-scaling configuration
│
├── api-gateway/          # External entry point
│   ├── deployment.yaml   # Gateway pod configuration
│   ├── service.yaml      # NodePort for external access
│   └── ingress.yaml      # HTTP routing rules
│
├── rbac/                 # Role-Based Access Control
│   ├── serviceaccount.yaml  # Identity for pods
│   ├── role.yaml            # Permission definitions
│   └── rolebinding.yaml     # Connect SA to Role
│
├── network-policy/       # Network security
│   └── microservices-policy.yaml  # Traffic restrictions
│
└── README.md             # This file
```

### Why This Structure?

This structure mirrors how production companies organize Kubernetes manifests:

1. **Service-based folders**: Each microservice has its own folder with all related manifests
2. **Separation of concerns**: RBAC, networking, and infrastructure in dedicated folders
3. **Environment namespaces**: dev/prod separation via namespaces
4. **Easy CI/CD**: Each folder can be deployed independently

---

## CKAD Exam Topics Mapping

| CKAD Domain | Weight | Files to Study |
|-------------|--------|----------------|
| **Application Design & Build** | 20% | `*/deployment.yaml`, `*/Dockerfile` |
| **Application Deployment** | 20% | `*/deployment.yaml`, `*/hpa.yaml` |
| **Application Observability** | 15% | Probes in `*/deployment.yaml` |
| **Application Environment** | 25% | `*/configmap.yaml`, `*/secret.yaml` |
| **Services & Networking** | 20% | `*/service.yaml`, `*/ingress.yaml`, `network-policy/` |

### Specific CKAD Concepts

| Concept | File(s) | What to Learn |
|---------|---------|---------------|
| Namespaces | `namespaces/*.yaml` | Logical isolation, resource organization |
| Deployments | `*/deployment.yaml` | Rolling updates, replicas, selectors |
| Services | `*/service.yaml` | ClusterIP, NodePort, DNS discovery |
| ConfigMaps | `*/configmap.yaml` | Environment variables, config files |
| Secrets | `user-service/secret.yaml` | Base64 encoding, mounting secrets |
| Resource Management | `*/deployment.yaml` | requests/limits, QoS classes |
| Probes | `*/deployment.yaml` | liveness, readiness, startup |
| HPA | `*/hpa.yaml` | Metrics-based scaling |
| Ingress | `api-gateway/ingress.yaml` | Path/host routing, TLS |
| RBAC | `rbac/*.yaml` | ServiceAccount, Role, RoleBinding |
| NetworkPolicy | `network-policy/*.yaml` | Pod isolation, ingress/egress rules |

---

## Detailed Deployment Guide

### Step 1: Namespaces

```bash
# Create namespaces
kubectl apply -f namespaces/dev.yaml
kubectl apply -f namespaces/prod.yaml

# Verify
kubectl get namespaces
```

**What you learn**: Namespace-based isolation, labels, annotations

### Step 2: RBAC

```bash
# Apply RBAC in order
kubectl apply -f rbac/serviceaccount.yaml
kubectl apply -f rbac/role.yaml
kubectl apply -f rbac/rolebinding.yaml

# Test permissions
kubectl auth can-i list pods --as=system:serviceaccount:dev:microservices-sa -n dev
```

**What you learn**: ServiceAccounts, Roles, RoleBindings, principle of least privilege

### Step 3: ConfigMaps and Secrets

```bash
# Apply configuration
kubectl apply -f user-service/configmap.yaml
kubectl apply -f user-service/secret.yaml
kubectl apply -f order-service/configmap.yaml
kubectl apply -f api-gateway/configmap.yaml

# Verify
kubectl get configmaps -n dev
kubectl get secrets -n dev

# View ConfigMap content
kubectl describe configmap user-service-config -n dev

# Decode a secret value
kubectl get secret user-service-secret -n dev -o jsonpath='{.data.DB_PASSWORD}' | base64 --decode
```

**What you learn**: Configuration management, secret handling, base64 encoding

### Step 4: Deployments

```bash
# Deploy services
kubectl apply -f user-service/deployment.yaml
kubectl apply -f order-service/deployment.yaml
kubectl apply -f api-gateway/deployment.yaml

# Watch pod creation
kubectl get pods -n dev -w

# Check deployment status
kubectl rollout status deployment/user-service -n dev
```

**What you learn**: Pod templates, replicas, rolling updates, probes

### Step 5: Services

```bash
# Create services
kubectl apply -f user-service/service.yaml
kubectl apply -f order-service/service.yaml
kubectl apply -f api-gateway/service.yaml

# Verify services
kubectl get svc -n dev

# Test internal DNS (from within a pod)
kubectl run test-pod --rm -it --image=busybox -n dev -- nslookup user-service
```

**What you learn**: Service types, DNS resolution, selectors

### Step 6: HPA

```bash
# Apply HPA
kubectl apply -f user-service/hpa.yaml
kubectl apply -f order-service/hpa.yaml

# Check HPA status
kubectl get hpa -n dev

# Watch scaling (in another terminal, generate load)
kubectl get hpa -n dev -w
```

**What you learn**: Metrics-based scaling, resource requirements

### Step 7: Ingress

```bash
# Apply ingress
kubectl apply -f api-gateway/ingress.yaml

# Get ingress info
kubectl get ingress -n dev

# Get minikube IP
minikube ip

# Add to hosts file and access via browser
```

**What you learn**: L7 routing, host/path-based routing

### Step 8: Network Policies

```bash
# Apply network policies
kubectl apply -f network-policy/microservices-policy.yaml

# Verify policies
kubectl get networkpolicies -n dev
```

**What you learn**: Pod isolation, ingress/egress rules

---

## Testing the Application

### Test via NodePort

```bash
# Get the service URL
minikube service api-gateway -n dev --url

# Test endpoints
curl http://<minikube-ip>:30080/
curl http://<minikube-ip>:30080/user
curl http://<minikube-ip>:30080/order
```

### Test Service Discovery (from inside cluster)

```bash
# Start a test pod
kubectl run debug --rm -it --image=curlimages/curl -n dev -- sh

# Inside the pod:
curl http://user-service:3000/user
curl http://order-service:3001/order
curl http://api-gateway:3002/
exit
```

### Test HPA Scaling

```bash
# Generate load (in a separate terminal)
kubectl run load-generator --rm -it --image=busybox -n dev -- sh
while true; do wget -q -O- http://api-gateway:3002/user; done

# Watch HPA in another terminal
kubectl get hpa -n dev -w
```

---

## Kubernetes Concepts Covered

### Core Concepts
- [x] Pods (via Deployments)
- [x] Namespaces
- [x] Labels and Selectors
- [x] Annotations

### Workloads
- [x] Deployments
- [x] ReplicaSets (managed by Deployments)
- [x] Rolling Updates
- [x] Resource Requests and Limits

### Configuration
- [x] ConfigMaps
- [x] Secrets
- [x] Environment Variables
- [x] Downward API

### Networking
- [x] Services (ClusterIP, NodePort)
- [x] Ingress
- [x] DNS-based Service Discovery
- [x] NetworkPolicies

### Observability
- [x] Liveness Probes
- [x] Readiness Probes
- [x] Container Logs

### Scaling
- [x] HorizontalPodAutoscaler
- [x] Manual Scaling

### Security
- [x] ServiceAccounts
- [x] RBAC (Role, RoleBinding)
- [x] Security Contexts
- [x] Network Policies

---

## Troubleshooting

### Common Issues

#### Pods stuck in `Pending`
```bash
kubectl describe pod <pod-name> -n dev
# Check Events section for scheduling issues
```

#### Pods in `CrashLoopBackOff`
```bash
kubectl logs <pod-name> -n dev
kubectl logs <pod-name> -n dev --previous  # Previous container logs
```

#### Service not accessible
```bash
# Check endpoints
kubectl get endpoints <service-name> -n dev

# Test from within cluster
kubectl run test --rm -it --image=busybox -n dev -- wget -qO- http://service-name:port
```

#### HPA showing `<unknown>` for metrics
```bash
# Ensure metrics-server is running
kubectl get pods -n kube-system | grep metrics-server

# Ensure pods have resource requests defined
kubectl describe deployment <name> -n dev | grep -A5 "Requests"
```

### Useful Debug Commands

```bash
# Get all resources in namespace
kubectl get all -n dev

# Describe resource for detailed info
kubectl describe deployment user-service -n dev

# Get pod logs
kubectl logs -f deployment/user-service -n dev

# Execute into a pod
kubectl exec -it <pod-name> -n dev -- sh

# Check events
kubectl get events -n dev --sort-by='.lastTimestamp'
```

---

## Real-World Mapping

This project structure mirrors real company setups:

| This Project | Real Company |
|--------------|--------------|
| `k8s/` folder | GitOps repository |
| Service folders | Separate repos or mono-repo modules |
| Namespaces | Team/environment isolation |
| ConfigMaps | External config stores (Consul, etcd) |
| Secrets | Vault, AWS Secrets Manager, sealed-secrets |
| Ingress | Kong, Traefik, AWS ALB Ingress |
| HPA | Custom metrics, KEDA |
| NetworkPolicy | Service mesh (Istio, Linkerd) |

### Production Additions

Things you'd add in production:
- **GitOps**: ArgoCD or Flux for deployment
- **Secrets Management**: HashiCorp Vault, external-secrets
- **Monitoring**: Prometheus + Grafana
- **Logging**: ELK stack, Loki
- **Service Mesh**: Istio, Linkerd
- **CI/CD**: Jenkins, GitHub Actions, GitLab CI

---

## Next Steps

1. **Practice CKAD scenarios**: Modify these files under time pressure
2. **Add monitoring**: Integrate Prometheus and Grafana
3. **Implement GitOps**: Deploy using ArgoCD
4. **Add more services**: Create a database, cache layer
5. **Explore service mesh**: Add Istio for advanced networking

---

## License

MIT License - Use for learning!

## Author

Created for CKAD preparation and DevOps learning.

