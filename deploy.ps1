# =============================================================================
# Deploy Script for Microservices Kubernetes Project (Windows PowerShell)
# =============================================================================
# Usage: .\deploy.ps1 [command]
# Commands: setup, build, deploy, destroy, status
# =============================================================================

param(
    [Parameter(Position=0)]
    [ValidateSet("setup", "build", "deploy", "destroy", "status", "help")]
    [string]$Command = "help"
)

$ErrorActionPreference = "Stop"

# Colors for output
function Write-ColorOutput($ForegroundColor) {
    $fc = $host.UI.RawUI.ForegroundColor
    $host.UI.RawUI.ForegroundColor = $ForegroundColor
    if ($args) {
        Write-Output $args
    }
    $host.UI.RawUI.ForegroundColor = $fc
}

function Write-Header($text) {
    Write-Host ""
    Write-Host "=============================================" -ForegroundColor Cyan
    Write-Host $text -ForegroundColor Cyan
    Write-Host "=============================================" -ForegroundColor Cyan
    Write-Host ""
}

function Setup {
    Write-Header "Setting up Minikube..."
    
    # Check if Minikube is running
    $status = minikube status --format='{{.Host}}' 2>$null
    if ($status -ne "Running") {
        Write-Host "Starting Minikube with CNI and addons..." -ForegroundColor Yellow
        minikube start --cpus=4 --memory=8192 --cni=calico
    } else {
        Write-Host "Minikube is already running" -ForegroundColor Green
    }
    
    Write-Host "Enabling required addons..." -ForegroundColor Yellow
    minikube addons enable metrics-server
    minikube addons enable ingress
    
    Write-Host "Setup complete!" -ForegroundColor Green
}

function Build {
    Write-Header "Building Docker Images..."
    
    # Set Docker env to Minikube
    Write-Host "Configuring Docker to use Minikube's daemon..." -ForegroundColor Yellow
    & minikube -p minikube docker-env --shell powershell | Invoke-Expression
    
    $servicesPath = Join-Path $PSScriptRoot "services"
    
    Write-Host "Building user-service..." -ForegroundColor Yellow
    docker build -t user-service:latest (Join-Path $servicesPath "user-service")
    
    Write-Host "Building order-service..." -ForegroundColor Yellow
    docker build -t order-service:latest (Join-Path $servicesPath "order-service")
    
    Write-Host "Building api-gateway..." -ForegroundColor Yellow
    docker build -t api-gateway:latest (Join-Path $servicesPath "api-gateway")
    
    Write-Host "All images built successfully!" -ForegroundColor Green
    docker images | Select-String -Pattern "user-service|order-service|api-gateway"
}

function Deploy {
    Write-Header "Deploying to Kubernetes..."
    
    $k8sPath = Join-Path $PSScriptRoot "k8s"
    
    Write-Host "Creating namespaces..." -ForegroundColor Yellow
    kubectl apply -f (Join-Path $k8sPath "namespaces")
    
    Write-Host "Creating RBAC resources..." -ForegroundColor Yellow
    kubectl apply -f (Join-Path $k8sPath "rbac")
    
    Write-Host "Deploying user-service..." -ForegroundColor Yellow
    kubectl apply -f (Join-Path $k8sPath "user-service")
    
    Write-Host "Deploying order-service..." -ForegroundColor Yellow
    kubectl apply -f (Join-Path $k8sPath "order-service")
    
    Write-Host "Deploying api-gateway..." -ForegroundColor Yellow
    kubectl apply -f (Join-Path $k8sPath "api-gateway")
    
    Write-Host "Applying network policies..." -ForegroundColor Yellow
    kubectl apply -f (Join-Path $k8sPath "network-policy")
    
    Write-Host ""
    Write-Host "Waiting for pods to be ready..." -ForegroundColor Yellow
    kubectl wait --for=condition=ready pod -l app=user-service -n dev --timeout=120s
    kubectl wait --for=condition=ready pod -l app=order-service -n dev --timeout=120s
    kubectl wait --for=condition=ready pod -l app=api-gateway -n dev --timeout=120s
    
    Write-Host ""
    Write-Host "Deployment complete!" -ForegroundColor Green
    Status
}

function Destroy {
    Write-Header "Destroying all resources..."
    
    $k8sPath = Join-Path $PSScriptRoot "k8s"
    
    Write-Host "Deleting resources..." -ForegroundColor Yellow
    kubectl delete -f (Join-Path $k8sPath "network-policy") --ignore-not-found
    kubectl delete -f (Join-Path $k8sPath "api-gateway") --ignore-not-found
    kubectl delete -f (Join-Path $k8sPath "order-service") --ignore-not-found
    kubectl delete -f (Join-Path $k8sPath "user-service") --ignore-not-found
    kubectl delete -f (Join-Path $k8sPath "rbac") --ignore-not-found
    kubectl delete -f (Join-Path $k8sPath "namespaces") --ignore-not-found
    
    Write-Host "All resources destroyed!" -ForegroundColor Green
}

function Status {
    Write-Header "Cluster Status"
    
    Write-Host "=== Namespaces ===" -ForegroundColor Yellow
    kubectl get namespaces | Select-String -Pattern "dev|prod"
    
    Write-Host ""
    Write-Host "=== Pods ===" -ForegroundColor Yellow
    kubectl get pods -n dev -o wide
    
    Write-Host ""
    Write-Host "=== Services ===" -ForegroundColor Yellow
    kubectl get svc -n dev
    
    Write-Host ""
    Write-Host "=== HPA ===" -ForegroundColor Yellow
    kubectl get hpa -n dev
    
    Write-Host ""
    Write-Host "=== Access URL ===" -ForegroundColor Yellow
    $minikubeIp = minikube ip
    Write-Host "API Gateway: http://${minikubeIp}:30080" -ForegroundColor Green
    Write-Host ""
    Write-Host "Or run: minikube service api-gateway -n dev" -ForegroundColor Cyan
}

function ShowHelp {
    Write-Header "Microservices K8s Deploy Script"
    
    Write-Host "Usage: .\deploy.ps1 [command]"
    Write-Host ""
    Write-Host "Commands:" -ForegroundColor Yellow
    Write-Host "  setup    - Start Minikube and enable addons"
    Write-Host "  build    - Build Docker images for all services"
    Write-Host "  deploy   - Deploy all Kubernetes resources"
    Write-Host "  destroy  - Remove all Kubernetes resources"
    Write-Host "  status   - Show current cluster status"
    Write-Host "  help     - Show this help message"
    Write-Host ""
    Write-Host "Example:" -ForegroundColor Yellow
    Write-Host "  .\deploy.ps1 setup"
    Write-Host "  .\deploy.ps1 build"
    Write-Host "  .\deploy.ps1 deploy"
}

# Main
switch ($Command) {
    "setup"   { Setup }
    "build"   { Build }
    "deploy"  { Deploy }
    "destroy" { Destroy }
    "status"  { Status }
    "help"    { ShowHelp }
    default   { ShowHelp }
}

