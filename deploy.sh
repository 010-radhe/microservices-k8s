#!/bin/bash
# =============================================================================
# Deploy Script for Microservices Kubernetes Project (Linux/Mac)
# =============================================================================
# Usage: ./deploy.sh [command]
# Commands: setup, build, deploy, destroy, status
# =============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

print_header() {
    echo ""
    echo -e "${CYAN}=============================================${NC}"
    echo -e "${CYAN}$1${NC}"
    echo -e "${CYAN}=============================================${NC}"
    echo ""
}

setup() {
    print_header "Setting up Minikube..."
    
    # Check if Minikube is running
    if ! minikube status &>/dev/null; then
        echo -e "${YELLOW}Starting Minikube with CNI and addons...${NC}"
        minikube start --cpus=4 --memory=8192 --cni=calico
    else
        echo -e "${GREEN}Minikube is already running${NC}"
    fi
    
    echo -e "${YELLOW}Enabling required addons...${NC}"
    minikube addons enable metrics-server
    minikube addons enable ingress
    
    echo -e "${GREEN}Setup complete!${NC}"
}

build() {
    print_header "Building Docker Images..."
    
    # Set Docker env to Minikube
    echo -e "${YELLOW}Configuring Docker to use Minikube's daemon...${NC}"
    eval $(minikube docker-env)
    
    echo -e "${YELLOW}Building user-service...${NC}"
    docker build -t user-service:latest "$SCRIPT_DIR/services/user-service"
    
    echo -e "${YELLOW}Building order-service...${NC}"
    docker build -t order-service:latest "$SCRIPT_DIR/services/order-service"
    
    echo -e "${YELLOW}Building api-gateway...${NC}"
    docker build -t api-gateway:latest "$SCRIPT_DIR/services/api-gateway"
    
    echo -e "${GREEN}All images built successfully!${NC}"
    docker images | grep -E "user-service|order-service|api-gateway"
}

deploy() {
    print_header "Deploying to Kubernetes..."
    
    K8S_PATH="$SCRIPT_DIR/k8s"
    
    echo -e "${YELLOW}Creating namespaces...${NC}"
    kubectl apply -f "$K8S_PATH/namespaces/"
    
    echo -e "${YELLOW}Creating RBAC resources...${NC}"
    kubectl apply -f "$K8S_PATH/rbac/"
    
    echo -e "${YELLOW}Deploying user-service...${NC}"
    kubectl apply -f "$K8S_PATH/user-service/"
    
    echo -e "${YELLOW}Deploying order-service...${NC}"
    kubectl apply -f "$K8S_PATH/order-service/"
    
    echo -e "${YELLOW}Deploying api-gateway...${NC}"
    kubectl apply -f "$K8S_PATH/api-gateway/"
    
    echo -e "${YELLOW}Applying network policies...${NC}"
    kubectl apply -f "$K8S_PATH/network-policy/"
    
    echo ""
    echo -e "${YELLOW}Waiting for pods to be ready...${NC}"
    kubectl wait --for=condition=ready pod -l app=user-service -n dev --timeout=120s
    kubectl wait --for=condition=ready pod -l app=order-service -n dev --timeout=120s
    kubectl wait --for=condition=ready pod -l app=api-gateway -n dev --timeout=120s
    
    echo ""
    echo -e "${GREEN}Deployment complete!${NC}"
    status
}

destroy() {
    print_header "Destroying all resources..."
    
    K8S_PATH="$SCRIPT_DIR/k8s"
    
    echo -e "${YELLOW}Deleting resources...${NC}"
    kubectl delete -f "$K8S_PATH/network-policy/" --ignore-not-found || true
    kubectl delete -f "$K8S_PATH/api-gateway/" --ignore-not-found || true
    kubectl delete -f "$K8S_PATH/order-service/" --ignore-not-found || true
    kubectl delete -f "$K8S_PATH/user-service/" --ignore-not-found || true
    kubectl delete -f "$K8S_PATH/rbac/" --ignore-not-found || true
    kubectl delete -f "$K8S_PATH/namespaces/" --ignore-not-found || true
    
    echo -e "${GREEN}All resources destroyed!${NC}"
}

status() {
    print_header "Cluster Status"
    
    echo -e "${YELLOW}=== Namespaces ===${NC}"
    kubectl get namespaces | grep -E "dev|prod|NAME"
    
    echo ""
    echo -e "${YELLOW}=== Pods ===${NC}"
    kubectl get pods -n dev -o wide
    
    echo ""
    echo -e "${YELLOW}=== Services ===${NC}"
    kubectl get svc -n dev
    
    echo ""
    echo -e "${YELLOW}=== HPA ===${NC}"
    kubectl get hpa -n dev
    
    echo ""
    echo -e "${YELLOW}=== Access URL ===${NC}"
    MINIKUBE_IP=$(minikube ip)
    echo -e "${GREEN}API Gateway: http://${MINIKUBE_IP}:30080${NC}"
    echo ""
    echo -e "${CYAN}Or run: minikube service api-gateway -n dev${NC}"
}

show_help() {
    print_header "Microservices K8s Deploy Script"
    
    echo "Usage: ./deploy.sh [command]"
    echo ""
    echo -e "${YELLOW}Commands:${NC}"
    echo "  setup    - Start Minikube and enable addons"
    echo "  build    - Build Docker images for all services"
    echo "  deploy   - Deploy all Kubernetes resources"
    echo "  destroy  - Remove all Kubernetes resources"
    echo "  status   - Show current cluster status"
    echo "  help     - Show this help message"
    echo ""
    echo -e "${YELLOW}Example:${NC}"
    echo "  ./deploy.sh setup"
    echo "  ./deploy.sh build"
    echo "  ./deploy.sh deploy"
}

# Main
case "$1" in
    setup)   setup ;;
    build)   build ;;
    deploy)  deploy ;;
    destroy) destroy ;;
    status)  status ;;
    help)    show_help ;;
    *)       show_help ;;
esac

