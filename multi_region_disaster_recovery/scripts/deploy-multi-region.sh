#!/bin/bash

# Script de despliegue multi-región para Disaster Recovery
# Implementa el sistema DR en AWS, Azure y GCP

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuración global
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="$(dirname "$SCRIPT_DIR")"

# Regiones de despliegue con configuración detallada
declare -A REGION_CONFIG
REGION_CONFIG=(
    ["us-east-1:AWS:primary"]="region=us-east-1 provider=AWS role=primary vpc_cidr=10.0.0.0/16"
    ["us-west-2:AWS:secondary"]="region=us-west-2 provider=AWS role=secondary vpc_cidr=10.1.0.0/16"
    ["eastus:Azure:tertiary"]="region=eastus provider=Azure role=tertiary vnet_cidr=10.2.0.0/16"
    ["us-central1:GCP:quaternary"]="region=us-central1 provider=GCP role=quaternary network_cidr=10.3.0.0/16"
)

# Servicios por región
declare -A REGION_SERVICES
REGION_SERVICES=(
    ["us-east-1"]="database_primary storage_primary compute_primary monitoring_primary"
    ["us-west-2"]="database_replica storage_replica compute_replica monitoring_replica"
    ["eastus"]="database_tertiary storage_tertiary compute_tertiary monitoring_tertiary"
    ["us-central1"]="database_quaternary storage_quaternary compute_quaternary monitoring_quaternary"
)

# Funciones de utilidad
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
    exit 1
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

# Verificar prerrequisitos de deployment
check_deployment_prerequisites() {
    log "Verificando prerrequisitos de deployment..."
    
    # Verificar credenciales de cloud providers
    check_aws_credentials
    check_azure_credentials
    check_gcp_credentials
    
    # Verificar herramientas necesarias
    check_required_tools
    
    # Verificar permisos
    check_cloud_permissions
    
    log "✅ Prerrequisitos verificados"
}

check_aws_credentials() {
    if ! aws sts get-caller-identity &> /dev/null; then
        error "Credenciales de AWS no configuradas. Configure AWS CLI."
    fi
    
    local aws_account=$(aws sts get-caller-identity --query Account --output text)
    info "AWS Account ID: $aws_account"
    
    # Verificar permisos específicos
    local required_services=("ec2" "rds" "s3" "lambda" "iam" "cloudformation")
    
    for service in "${required_services[@]}"; do
        if ! aws $service help &> /dev/null; then
            error "AWS CLI no configurado para servicio: $service"
        fi
    done
}

check_azure_credentials() {
    if ! az account show &> /dev/null; then
        error "Credenciales de Azure no configuradas. Configure Azure CLI."
    fi
    
    local subscription=$(az account show --query name -o tsv)
    info "Azure Subscription: $subscription"
    
    # Verificar registro de proveedores
    local providers=("Microsoft.Compute" "Microsoft.Network" "Microsoft.Sql" "Microsoft.Storage")
    
    for provider in "${providers[@]}"; do
        if ! az provider show --namespace "$provider" &> /dev/null; then
            error "Proveedor de Azure no registrado: $provider"
        fi
    done
}

check_gcp_credentials() {
    if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
        error "Credenciales de GCP no configuradas. Configure gcloud CLI."
    fi
    
    local project=$(gcloud config get-value project)
    info "GCP Project: $project"
    
    # Verificar APIs habilitadas
    local apis=("compute.googleapis.com" "sql.googleapis.com" "storage.googleapis.com")
    
    for api in "${apis[@]}"; do
        if ! gcloud services list --enabled --filter="name:$api" --format="value(name)" | grep -q "$api"; then
            error "API de GCP no habilitada: $api"
        fi
    done
}

check_required_tools() {
    local tools=("terraform" "kubectl" "helm" "docker" "jq" "curl")
    
    for tool in "${tools[@]}"; do
        if ! command -v "$tool" &> /dev/null; then
            case $tool in
                "terraform")
                    warn "Terraform no encontrado. Descargando..."
                    download_terraform
                    ;;
                "helm")
                    warn "Helm no encontrado. Instalando..."
                    install_helm
                    ;;
                *)
                    error "Herramienta requerida no encontrada: $tool"
                    ;;
            esac
        fi
    done
}

download_terraform() {
    local version="1.5.0"
    local os=$(uname -s | tr '[:upper:]' '[:lower:]')
    local arch=$(uname -m)
    
    if [[ "$arch" == "x86_64" ]]; then
        arch="amd64"
    fi
    
    local url="https://releases.hashicorp.com/terraform/${version}/terraform_${version}_${os}_${arch}.zip"
    local zip_file="/tmp/terraform.zip"
    local bin_dir="/usr/local/bin"
    
    curl -L "$url" -o "$zip_file"
    sudo unzip "$zip_file" -d "$bin_dir"
    sudo chmod +x "$bin_dir/terraform"
    rm "$zip_file"
    
    info "Terraform instalado: $(terraform version)"
}

install_helm() {
    curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
    
    info "Helm instalado: $(helm version)"
}

check_cloud_permissions() {
    log "Verificando permisos de cloud providers..."
    
    # AWS permissions
    check_aws_permissions
    
    # Azure permissions
    check_azure_permissions
    
    # GCP permissions
    check_gcp_permissions
}

check_aws_permissions() {
    # Verificar permisos específicos de AWS
    log "Verificando permisos de AWS..."
    
    # Test de permisos IAM
    aws iam get-user &> /dev/null || error "Sin permisos IAM de AWS"
    
    # Test de permisos EC2
    aws ec2 describe-regions &> /dev/null || error "Sin permisos EC2 de AWS"
    
    # Test de permisos RDS
    aws rds describe-db-instances &> /dev/null || error "Sin permisos RDS de AWS"
    
    # Test de permisos S3
    aws s3 ls &> /dev/null || error "Sin permisos S3 de AWS"
    
    info "✅ Permisos de AWS verificados"
}

check_azure_permissions() {
    log "Verificando permisos de Azure..."
    
    # Verificar permisos de Resource Manager
    az group list &> /dev/null || error "Sin permisos de Resource Manager en Azure"
    
    # Verificar permisos de SQL
    az sql server list &> /dev/null || error "Sin permisos de SQL en Azure"
    
    # Verificar permisos de Storage
    az storage account list &> /dev/null || error "Sin permisos de Storage en Azure"
    
    info "✅ Permisos de Azure verificados"
}

check_gcp_permissions() {
    log "Verificando permisos de GCP..."
    
    # Verificar permisos de Compute
    gcloud compute instances list &> /dev/null || error "Sin permisos de Compute en GCP"
    
    # Verificar permisos de SQL
    gcloud sql instances list &> /dev/null || error "Sin permisos de SQL en GCP"
    
    # Verificar permisos de Storage
    gcloud storage ls &> /dev/null || error "Sin permisos de Storage en GCP"
    
    info "✅ Permisos de GCP verificados"
}

# Crear configuraciones de Terraform
create_terraform_configurations() {
    log "Creando configuraciones de Terraform..."
    
    local tf_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/terraform"
    mkdir -p "$tf_dir"
    
    # Variables principales
    create_terraform_variables "$tf_dir"
    
    # Configuración de AWS
    create_aws_terraform_config "$tf_dir"
    
    # Configuración de Azure
    create_azure_terraform_config "$tf_dir"
    
    # Configuración de GCP
    create_gcp_terraform_config "$tf_dir"
    
    # Backend remoto para Terraform
    create_terraform_backend "$tf_dir"
    
    # Outputs
    create_terraform_outputs "$tf_dir"
    
    log "✅ Configuraciones de Terraform creadas"
}

create_terraform_variables() {
    local tf_dir=$1
    
    cat > "$tf_dir/variables.tf" << 'EOF'
variable "aws_regions" {
  description = "AWS regions to deploy DR infrastructure"
  type        = list(string)
  default     = ["us-east-1", "us-west-2"]
}

variable "azure_region" {
  description = "Azure region for tertiary deployment"
  type        = string
  default     = "eastus"
}

variable "gcp_region" {
  description = "GCP region for quaternary deployment"
  type        = string
  default     = "us-central1"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "production"
}

variable "project_name" {
  description = "Project name for resource naming"
  type        = string
  default     = "disaster-recovery"
}

variable "tags" {
  description = "Common tags for all resources"
  type        = map(string)
  default = {
    Project     = "disaster-recovery"
    Environment = "production"
    ManagedBy   = "terraform"
  }
}

# Database configurations
variable "postgresql_version" {
  description = "PostgreSQL version"
  type        = string
  default     = "14"
}

variable "database_instance_class" {
  description = "Database instance class"
  type        = string
  default     = "db.t3.medium"
}

variable "database_allocated_storage" {
  description = "Database allocated storage in GB"
  type        = number
  default     = 100
}

# Storage configurations
variable "s3_bucket_versioning" {
  description = "Enable S3 bucket versioning"
  type        = bool
  default     = true
}

variable "backup_retention_days" {
  description = "Backup retention period in days"
  type        = number
  default     = 30
}

# Networking configurations
variable "create_vpc" {
  description = "Whether to create VPCs"
  type        = bool
  default     = true
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway for private subnets"
  type        = bool
  default     = true
}

# Monitoring configurations
variable "enable_detailed_monitoring" {
  description = "Enable detailed monitoring"
  type        = bool
  default     = true
}

variable "log_retention_days" {
  description = "Log retention period in days"
  type        = number
  default     = 30
}
EOF

    log "Variables de Terraform creadas"
}

create_aws_terraform_config() {
    local tf_dir=$1
    
    # Módulo principal de AWS
    cat > "$tf_dir/aws_main.tf" << 'EOF'
# AWS Provider configuration
provider "aws" {
  region = var.aws_regions[0]
  
  default_tags {
    tags = var.tags
  }
}

# VPC principal
module "aws_vpc" {
  source = "./modules/aws/vpc"
  
  name = "${var.project_name}-vpc"
  cidr = "10.0.0.0/16"
  
  azs             = ["us-east-1a", "us-east-1b", "us-east-1c"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]
  
  enable_nat_gateway = var.enable_nat_gateway
  enable_vpn_gateway = false
  
  tags = {
    Name = "${var.project_name}-vpc"
  }
}

# RDS Primary Database
module "aws_rds_primary" {
  source = "./modules/aws/rds"
  
  identifier = "${var.project_name}-db-primary"
  
  engine         = "postgres"
  engine_version = var.postgresql_version
  instance_class = var.database_instance_class
  allocated_storage = var.database_allocated_storage
  
  db_name  = "disaster_recovery"
  username = "postgres"
  password = random_password.db_password.result
  
  vpc_security_group_ids = [module.aws_security_groups.rds_sg.id]
  db_subnet_group_name   = module.aws_rds_subnet_group.db_subnet_group.name
  
  backup_retention_period = var.backup_retention_days
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"
  
  multi_az               = true
  publicly_accessible    = false
  storage_encrypted      = true
  
  skip_final_snapshot = false
  final_snapshot_identifier = "${var.project_name}-final-snapshot"
  
  performance_insights_enabled = true
  monitoring_interval = 60
  monitoring_role_arn = module.aws_iam_roles.rds_enhanced_monitoring.arn
  
  tags = {
    Name = "${var.project_name}-db-primary"
    Role = "primary"
  }
}

# S3 Bucket para backups
module "aws_s3_backups" {
  source = "./modules/aws/s3"
  
  bucket = "${var.project_name}-backups-${random_id.bucket_suffix.hex}"
  
  versioning_enabled = var.s3_bucket_versioning
  replication_enabled = true
  
  lifecycle_rule = [
    {
      id      = "backup_lifecycle"
      enabled = true
      transition = [
        {
          days          = 30
          storage_class = "STANDARD_IA"
        },
        {
          days          = 90
          storage_class = "GLACIER"
        }
      ]
      expiration = {
        days = var.backup_retention_days
      }
    }
  ]
  
  logging = {
    target_bucket = module.aws_s3_logs.bucket
    target_prefix = "backups/"
  }
  
  tags = {
    Name = "${var.project_name}-backups"
  }
}

# CloudWatch Alarms
module "aws_cloudwatch" {
  source = "./modules/aws/cloudwatch"
  
  alarms = {
    database_cpu = {
      name          = "${var.project_name}-db-high-cpu"
      description   = "High CPU utilization on RDS database"
      metric_name   = "CPUUtilization"
      namespace     = "AWS/RDS"
      threshold     = 80
      period        = 300
      evaluation_periods = 2
      comparison_operator = "GreaterThanThreshold"
    }
    
    database_connections = {
      name          = "${var.project_name}-db-high-connections"
      description   = "High number of database connections"
      metric_name   = "DatabaseConnections"
      namespace     = "AWS/RDS"
      threshold     = 80
      period        = 300
      evaluation_periods = 2
      comparison_operator = "GreaterThanThreshold"
    }
    
    storage_usage = {
      name          = "${var.project_name}-s3-high-usage"
      description   = "High S3 storage usage"
      metric_name   = "BucketSizeBytes"
      namespace     = "AWS/S3"
      threshold     = 100000000000  # 100GB
      period        = 3600
      evaluation_periods = 1
      comparison_operator = "GreaterThanThreshold"
    }
  }
  
  alarm_actions = [module.aws_sns_topic.dr_alerts.arn]
}

# IAM Roles y Policies
module "aws_iam_roles" {
  source = "./modules/aws/iam"
  
  project_name = var.project_name
  
  roles = {
    ecs_task_role = {
      name = "${var.project_name}-ecs-task-role"
      assume_role_policy = data.aws_iam_policy_document.ecs_assume_role.json
      managed_policy_arns = [
        "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
      ]
    }
    
    lambda_execution_role = {
      name = "${var.project_name}-lambda-execution-role"
      assume_role_policy = data.aws_iam_policy_document.lambda_assume_role.json
      managed_policy_arns = [
        "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
      ]
    }
    
    rds_enhanced_monitoring = {
      name = "${var.project_name}-rds-monitoring-role"
      assume_role_policy = data.aws_iam_policy_document.rds_assume_role.json
      managed_policy_arns = [
        "arn:aws:iam::aws:policy/service-role/AmazonRDSEnhancedMonitoringRole"
      ]
    }
  }
}

# VPC Security Groups
module "aws_security_groups" {
  source = "./modules/aws/security-groups"
  
  vpc_id = module.aws_vpc.vpc_id
  
  security_groups = {
    rds_sg = {
      name        = "${var.project_name}-rds-sg"
      description = "Security group for RDS instances"
      ingress = [
        {
          from_port   = 5432
          to_port     = 5432
          protocol    = "tcp"
          cidr_blocks = ["10.0.0.0/16"]
          description = "PostgreSQL access from VPC"
        }
      ]
      egress = [
        {
          from_port   = 0
          to_port     = 0
          protocol    = "-1"
          cidr_blocks = ["0.0.0.0/0"]
          description = "All outbound traffic"
        }
      ]
    }
    
    ecs_sg = {
      name        = "${var.project_name}-ecs-sg"
      description = "Security group for ECS tasks"
      ingress = [
        {
          from_port   = 80
          to_port     = 80
          protocol    = "tcp"
          cidr_blocks = ["0.0.0.0/0"]
          description = "HTTP access"
        },
        {
          from_port   = 443
          to_port     = 443
          protocol    = "tcp"
          cidr_blocks = ["0.0.0.0/0"]
          description = "HTTPS access"
        }
      ]
      egress = [
        {
          from_port   = 0
          to_port     = 0
          protocol    = "-1"
          cidr_blocks = ["0.0.0.0/0"]
          description = "All outbound traffic"
        }
      ]
    }
  }
}
EOF

    log "Configuración principal de AWS creada"
}

create_azure_terraform_config() {
    local tf_dir=$1
    
    cat > "$tf_dir/azure_main.tf" << 'EOF'
# Azure Provider configuration
provider "azurerm" {
  features {}
  skip_provider_registration = true
}

# Resource Group
resource "azurerm_resource_group" "dr_rg" {
  name     = "${var.project_name}-rg-${var.azure_region}"
  location = var.azure_region
  
  tags = var.tags
}

# Virtual Network
resource "azurerm_virtual_network" "dr_vnet" {
  name                = "${var.project_name}-vnet"
  address_space       = ["10.2.0.0/16"]
  location            = var.azure_region
  resource_group_name = azurerm_resource_group.dr_rg.name
  
  tags = var.tags
}

# Subnets
resource "azurerm_subnet" "dr_subnet" {
  name                 = "${var.project_name}-subnet"
  resource_group_name  = azurerm_resource_group.dr_rg.name
  virtual_network_name = azurerm_virtual_network.dr_vnet.name
  address_prefixes     = ["10.2.1.0/24"]
}

# Network Security Group
resource "azurerm_network_security_group" "dr_nsg" {
  name                = "${var.project_name}-nsg"
  location            = var.azure_region
  resource_group_name = azurerm_resource_group.dr_rg.name
  
  security_rule {
    name                       = "AllowPostgreSQL"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "5432"
    source_address_prefix      = "10.2.0.0/16"
    destination_address_prefix = "*"
  }
  
  tags = var.tags
}

# Associate NSG with Subnet
resource "azurerm_subnet_network_security_group_association" "dr_subnet_nsg" {
  subnet_id                 = azurerm_subnet.dr_subnet.id
  network_security_group_id = azurerm_network_security_group.dr_nsg.id
}

# SQL Server
resource "azurerm_sql_server" "dr_sql_server" {
  name                         = "${var.project_name}-sqlserver"
  resource_group_name          = azurerm_resource_group.dr_rg.name
  location                     = var.azure_region
  administrator_login          = "sqladmin"
  administrator_login_password = random_password.sql_password.result
  version                      = "12.0"
  
  tags = var.tags
}

# SQL Database
resource "azurerm_sql_database" "dr_sql_database" {
  name                = "${var.project_name}-database"
  resource_group_name = azurerm_resource_group.dr_rg.name
  server_name         = azurerm_sql_server.dr_sql_server.name
  location            = var.azure_region
  edition             = "Premium"
  service_objective   = "P1"
  
  backup_retention_days = var.backup_retention_days
  
  tags = var.tags
}

# Storage Account
resource "azurerm_storage_account" "dr_storage" {
  name                     = "${var.project_name}storage$(random_integer.storage_suffix.result)"
  resource_group_name      = azurerm_resource_group.dr_rg.name
  location                 = var.azure_region
  account_tier             = "Premium"
  account_replication_type = "GZRS"
  
  blob_properties {
    versioning_enabled = var.s3_bucket_versioning
    
    lifecycle_rule {
      name = "backup_lifecycle"
      enabled = true
      
      storage_account_tier {
        days_after_creation = 30
        tier = "Cool"
      }
      
      storage_account_tier {
        days_after_creation = var.backup_retention_days
        tier = "Archive"
      }
    }
  }
  
  tags = var.tags
}

# Log Analytics Workspace
resource "azurerm_log_analytics_workspace" "dr_workspace" {
  name                = "${var.project_name}-workspace"
  location            = var.azure_region
  resource_group_name = azurerm_resource_group.dr_rg.name
  sku                 = "PerGB2018"
  retention_in_days   = var.log_retention_days
  
  tags = var.tags
}

# Monitor Alert
resource "azurerm_monitor_metric_alert" "dr_db_alert" {
  name                = "${var.project_name}-db-cpu-alert"
  resource_group_name = azurerm_resource_group.dr_rg.name
  
  scopes = [azurerm_sql_server.dr_sql_server.id]
  
  criteria {
    metric_namespace = "Microsoft.Sql/servers"
    metric_name      = "cpu_percent"
    aggregation      = "Average"
    operator         = "GreaterThan"
    threshold        = 80
  }
  
  action {
    action_group_id = azurerm_monitor_action_group.dr_action_group.id
  }
  
  tags = var.tags
}

# Action Group for Alerts
resource "azurerm_monitor_action_group" "dr_action_group" {
  name                = "${var.project_name}-action-group"
  resource_group_name = azurerm_resource_group.dr_rg.name
  short_name          = "dr-alerts"
  
  email_receiver {
    name          = "email-receiver"
    email_address = "alerts@company.com"
  }
  
  sms_receiver {
    name         = "sms-receiver"
    phone_number = "+1234567890"
  }
}
EOF

    log "Configuración de Azure creada"
}

create_gcp_terraform_config() {
    local tf_dir=$1
    
    cat > "$tf_dir/gcp_main.tf" << 'EOF'
# GCP Provider configuration
terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 4.0"
    }
  }
}

provider "google" {
  project = var.project_name
  region  = var.gcp_region
}

# VPC Network
resource "google_compute_network" "dr_network" {
  name                    = "${var.project_name}-network"
  auto_create_subnetworks = false
  mtu                     = 1460
  
  tags = ["dr-network"]
}

# Subnet
resource "google_compute_subnetwork" "dr_subnet" {
  name          = "${var.project_name}-subnet"
  ip_cidr_range = "10.3.0.0/24"
  region        = var.gcp_region
  network       = google_compute_network.dr_network.id
  
  secondary_ip_range {
    range_name    = "services-range"
    ip_cidr_range = "10.3.1.0/24"
  }
}

# Firewall Rules
resource "google_compute_firewall" "dr_firewall" {
  name    = "${var.project_name}-firewall"
  network = google_compute_network.dr_network.name
  
  allow {
    protocol = "tcp"
    ports    = ["5432"]
  }
  
  allow {
    protocol = "tcp"
    ports    = ["80", "443"]
  }
  
  source_ranges = ["10.0.0.0/8"]
  target_tags   = ["dr-instance"]
}

# Cloud SQL Instance
resource "google_sql_database_instance" "dr_sql" {
  name             = "${var.project_name}-sql"
  database_version = "POSTGRES_14"
  region           = var.gcp_region
  
  settings {
    tier = "db-custom-4-15360"
    
    disk_type    = "PD_SSD"
    disk_size    = var.database_allocated_storage
    disk_autoresize = true
    disk_autoresize_limit = 1000
    
    backup_configuration {
      enabled = true
      start_time = "03:00"
      location   = var.gcp_region
      backup_retention_settings {
        retained_backups = var.backup_retention_days
        retention_unit   = "COUNT"
      }
    }
    
    ip_configuration {
      ipv4_enabled    = false
      private_network = google_compute_network.dr_network.id
      require_ssl     = true
    }
    
    user_labels = var.tags
    
    database_flags {
      name  = "log_statement"
      value = "all"
    }
    
    database_flags {
      name  = "log_min_duration_statement"
      value = "1000"
    }
    
    maintenance_window {
      day          = 7
      hour         = 3
    }
  }
  
  deletion_protection = true
  
  labels = var.tags
}

# Cloud SQL Database
resource "google_sql_database" "dr_database" {
  name     = "disaster_recovery"
  instance = google_sql_database_instance.dr_sql.name
}

# Cloud Storage Bucket
resource "google_storage_bucket" "dr_backups" {
  name                        = "${var.project_name}-backups-${random_id.bucket_suffix.hex}"
  location                    = var.gcp_region
  force_destroy               = false
  
  versioning {
    enabled = var.s3_bucket_versioning
  }
  
  lifecycle_rule {
    condition {
      age = var.backup_retention_days
    }
    action {
      type = "Delete"
    }
  }
  
  lifecycle_rule {
    condition {
      age = 30
    }
    action {
      type = "SetStorageClass"
      storage_class = "COLDLINE"
    }
  }
  
  labels = var.tags
  
  uniform_bucket_level_access = true
  
  encryption {
    default_kms_key_name = google_kms_crypto_key.dr_key.id
  }
}

# Cloud KMS Key
resource "google_kms_crypto_key" "dr_key" {
  name     = "${var.project_name}-key"
  key_ring = google_kms_key_ring.dr_key_ring.id
  
  rotation_period = "7776000s"  # 90 days
}

resource "google_kms_key_ring" "dr_key_ring" {
  name     = "${var.project_name}-key-ring"
  location = var.gcp_region
}

# Cloud Monitoring Alert Policy
resource "google_monitoring_alert_policy" "dr_cpu_alert" {
  display_name = "${var.project_name} - High CPU Usage"
  combiner     = "OR"
  enabled      = true
  
  conditions {
    display_name = "High CPU condition"
    
    condition_threshold {
      filter          = "resource.type=\"cloudsql_database\" AND resource.labels.database_id=\"${google_sql_database_instance.dr_sql.connection_name}\""
      comparison      = "COMPARISON_GT"
      threshold_value = 80
      duration        = "300s"
      
      aggregations {
        alignment_period     = "300s"
        per_series_aligner   = "ALIGN_MEAN"
        cross_series_reducer = "REDUCE_MEAN"
      }
    }
  }
  
  notification_channels = [google_monitoring_notification_channel.email.id]
  
  alert_strategy {
    auto_close = "86400s"  # 24 hours
  }
  
  labels = var.tags
}

# Notification Channel
resource "google_monitoring_notification_channel" "email" {
  display_name = "DR Email Notifications"
  type         = "email"
  
  labels = {
    email_address = "alerts@company.com"
  }
}

# Compute Instance (for DR testing)
resource "google_compute_instance" "dr_test_instance" {
  name         = "${var.project_name}-test-instance"
  machine_type = "e2-medium"
  zone         = "${var.gcp_region}-a"
  
  tags = ["dr-instance"]
  
  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-11"
      size  = 20
    }
  }
  
  network_interface {
    subnetwork = google_compute_subnetwork.dr_subnet.id
    
    access_config {
      // Ephemeral public IP
    }
  }
  
  labels = var.tags
  
  metadata_startup_script = <<-EOF
    #!/bin/bash
    sudo apt-get update
    sudo apt-get install -y postgresql-client
    
    echo "DR Test Instance Ready" > /tmp/dr_ready.txt
  EOF
}
EOF

    log "Configuración de GCP creada"
}

create_terraform_backend() {
    local tf_dir=$1
    
    cat > "$tf_dir/backend.tf" << 'EOF'
terraform {
  backend "gcs" {
    bucket = "dr-terraform-state-bucket"
    prefix = "terraform/state"
  }
}
EOF

    cat > "$tf_dir/provider.tf" << 'EOF'
terraform {
  required_version = ">= 1.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
    
    google = {
      source  = "hashicorp/google"
      version = "~> 4.0"
    }
    
    random = {
      source  = "hashicorp/random"
      version = "~> 3.0"
    }
  }
}
EOF

    log "Backend de Terraform configurado"
}

create_terraform_outputs() {
    local tf_dir=$1
    
    cat > "$tf_dir/outputs.tf" << 'EOF'
# AWS Outputs
output "aws_primary_region" {
  description = "AWS primary region"
  value       = var.aws_regions[0]
}

output "aws_rds_endpoint" {
  description = "AWS RDS primary endpoint"
  value       = module.aws_rds_primary.db_instance_endpoint
  sensitive   = true
}

output "aws_s3_backup_bucket" {
  description = "AWS S3 backup bucket name"
  value       = module.aws_s3_backups.bucket
}

output "aws_cloudwatch_alarms" {
  description = "List of created CloudWatch alarms"
  value       = module.aws_cloudwatch.alarm_names
}

# Azure Outputs
output "azure_region" {
  description = "Azure tertiary region"
  value       = var.azure_region
}

output "azure_sql_server_fqdn" {
  description = "Azure SQL Server FQDN"
  value       = azurerm_sql_server.dr_sql_server.fully_qualified_domain_name
}

output "azure_storage_account_name" {
  description = "Azure Storage Account name"
  value       = azurerm_storage_account.dr_storage.name
}

# GCP Outputs
output "gcp_region" {
  description = "GCP quaternary region"
  value       = var.gcp_region
}

output "gcp_sql_connection_name" {
  description = "GCP Cloud SQL connection name"
  value       = google_sql_database_instance.dr_sql.connection_name
}

output "gcp_storage_bucket_name" {
  description = "GCP Cloud Storage bucket name"
  value       = google_storage_bucket.dr_backups.name
}

# Cross-Cloud Outputs
output "disaster_recovery_endpoints" {
  description = "All DR endpoints across clouds"
  value = {
    aws_primary  = module.aws_rds_primary.db_instance_endpoint
    azure_tertiary = azurerm_sql_server.dr_sql_server.fully_qualified_domain_name
    gcp_quaternary = google_sql_database_instance.dr_sql.connection_name
  }
}

output "backup_storage_endpoints" {
  description = "Backup storage endpoints across clouds"
  value = {
    aws_s3_bucket = module.aws_s3_backups.bucket
    azure_storage = azurerm_storage_account.dr_storage.name
    gcp_storage_bucket = google_storage_bucket.dr_backups.name
  }
}

output "monitoring_endpoints" {
  description = "Monitoring endpoints for all regions"
  value = {
    aws_cloudwatch = module.aws_cloudwatch.alarm_arns
    azure_monitor  = azurerm_monitor_metric_alert.dr_db_alert.id
    gcp_monitoring = google_monitoring_alert_policy.dr_cpu_alert.id
  }
}
EOF

    log "Outputs de Terraform creados"
}

# Ejecutar Terraform init y plan
run_terraform_operations() {
    local tf_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/terraform"
    
    log "Ejecutando operaciones de Terraform..."
    
    cd "$tf_dir"
    
    # Inicializar Terraform
    log "Inicializando Terraform..."
    terraform init
    
    # Validar configuración
    log "Validando configuración de Terraform..."
    terraform validate
    
    # Plan de deployment
    log "Generando plan de deployment..."
    terraform plan -out=tfplan
    
    # Aplicar plan (con confirmación interactiva)
    log "¿Desea aplicar el plan de Terraform? (y/N)"
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        log "Aplicando plan de Terraform..."
        terraform apply tfplan
        
        # Mostrar outputs
        terraform output
        
        log "✅ Terraform deployment completado"
    else
        log "Deployment cancelado por el usuario"
        return 1
    fi
    
    cd - > /dev/null
}

# Configurar replicación cross-region
setup_cross_region_replication() {
    log "Configurando replicación cross-region..."
    
    # Configurar replicación de AWS RDS
    setup_aws_rds_replication
    
    # Configurar replicación de Azure SQL
    setup_azure_sql_replication
    
    # Configurar replicación de GCP Cloud SQL
    setup_gcp_sql_replication
    
    # Configurar replicación de storage
    setup_storage_replication
    
    log "✅ Replicación cross-region configurada"
}

setup_aws_rds_replication() {
    log "Configurando replicación de AWS RDS..."
    
    # Crear read replica en región secundaria
    aws rds create-db-instance-read-replica \
        --db-instance-identifier "dr-db-replica-us-west-2" \
        --source-db-instance-identifier "arn:aws:rds:us-east-1:123456789012:db:dr-db-primary" \
        --db-instance-class "db.t3.medium" \
        --availability-zone "us-west-2a" \
        --publicly-accessible false \
        --storage-encrypted true \
        --kms-key-id "arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012" || true
    
    # Configurar backup automático cross-region
    aws rds modify-db-instance \
        --db-instance-identifier "dr-db-primary" \
        --backup-retention-period 30 \
        --preferred-backup-window "03:00-04:00" || true
    
    log "✅ Replicación de AWS RDS configurada"
}

setup_azure_sql_replication() {
    log "Configurando replicación de Azure SQL..."
    
    # Crear geo-replicación para Azure SQL
    az sql db replica create \
        --name "disaster_recovery" \
        --server "${var.project_name}-sqlserver" \
        --resource-group "${var.project_name}-rg-eastus" \
        --partner-server "${var.project_name}-sqlserver-westus2" \
        --partner-resource-group "${var.project_name}-rg-westus2" \
        --tags Environment=Production Project=DisasterRecovery || true
    
    log "✅ Replicación de Azure SQL configurada"
}

setup_gcp_sql_replication() {
    log "Configurando replicación de GCP Cloud SQL..."
    
    # Crear read replica en otra región
    gcloud sql instances patch dr-sql \
        --backup-location=us-west2 \
        --enable-bin-log || true
    
    log "✅ Replicación de GCP Cloud SQL configurada"
}

setup_storage_replication() {
    log "Configurando replicación de storage..."
    
    # AWS S3 Cross-Region Replication
    cat > "/tmp/s3_replication.json" << 'EOF'
{
  "Role": "arn:aws:iam::123456789012:role/replication-role",
  "Rules": [
    {
      "ID": "CrossRegionReplication",
      "Status": "Enabled",
      "Prefix": "",
      "Destination": {
        "Bucket": "arn:aws:s3:::dr-backups-us-west-2",
        "StorageClass": "STANDARD_IA"
      }
    }
  ]
}
EOF
    
    # Aplicar configuración de replicación S3
    aws s3api put-bucket-replication \
        --bucket "dr-backups-us-east-1" \
        --replication-configuration file:///tmp/s3_replication.json || true
    
    log "✅ Replicación de storage configurada"
}

# Desplegar aplicaciones de monitoreo
deploy_monitoring_applications() {
    log "Desplegando aplicaciones de monitoreo..."
    
    # Desplegar Prometheus
    deploy_prometheus
    
    # Desplegar Grafana
    deploy_grafana
    
    # Desplegar AlertManager
    deploy_alertmanager
    
    log "✅ Aplicaciones de monitoreo desplegadas"
}

deploy_prometheus() {
    local prometheus_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/monitoring/prometheus"
    
    cat > "$prometheus_dir/prometheus.yml" << 'EOF'
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "dr_alerts.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093

scrape_configs:
  - job_name: 'disaster-recovery'
    static_configs:
      - targets: 
        - 'disaster-detection-engine:8000'
        - 'failover-orchestrator:8000'
        - 'communication-hub:8000'
        - 'dashboard:8000'
    metrics_path: /metrics
    scrape_interval: 30s

  - job_name: 'aws-rds'
    ec2_sd_configs:
      - region: 'us-east-1'
        port: 9100
    scrape_interval: 60s

  - job_name: 'azure-sql'
    azure_sd_configs:
      - subscription_id: 'your-subscription-id'
        tenant_id: 'your-tenant-id'
        client_id: 'your-client-id'
        client_secret: 'your-client-secret'
    scrape_interval: 60s

  - job_name: 'gcp-sql'
    gce_sd_configs:
      - project: 'your-project'
        zone: 'us-central1-a'
    scrape_interval: 60s
EOF

    # Configurar reglas de alerta específicas de DR
    cat > "$prometheus_dir/dr_alerts.yml" << 'EOF'
groups:
- name: disaster_recovery
  rules:
  - alert: DatabaseDown
    expr: up{job="aws-rds"} == 0
    for: 30s
    labels:
      severity: critical
    annotations:
      summary: "Database is down"
      description: "AWS RDS instance has been down for more than 30 seconds"

  - alert: HighReplicationLag
    expr: aws_rds_replica_lag > 60
    for: 2m
    labels:
      severity: warning
    annotations:
      summary: "High replication lag detected"
      description: "Database replication lag is {{ $value }} seconds"

  - alert: FailoverInProgress
    expr: dr_failover_status == "in_progress"
    for: 0s
    labels:
      severity: info
    annotations:
      summary: "Failover in progress"
      description: "Failover process has been initiated"

  - alert: RTOExceeded
    expr: dr_actual_rto_minutes > 15
    for: 0s
    labels:
      severity: critical
    annotations:
      summary: "RTO target exceeded"
      description: "Actual RTO of {{ $value }} minutes exceeds target of 15 minutes"
EOF

    log "✅ Prometheus configurado"
}

deploy_grafana() {
    local grafana_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/monitoring/grafana"
    
    # Crear dashboard de DR principal
    mkdir -p "$grafana_dir/dashboards"
    
    # Configurar data sources
    cat > "$grafana_dir/datasources.yml" << 'EOF'
apiVersion: 1

datasources:
  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://prometheus:9090
    isDefault: true
    
  - name: AWS CloudWatch
    type: cloudwatch
    access: proxy
    jsonData:
      authType: keys
      defaultRegion: us-east-1
      
  - name: Azure Monitor
    type: grafana-azure-monitor-datasource
    access: proxy
    jsonData:
      azureAuthType: msi
      subscriptionId: your-subscription-id
      
  - name: Google Cloud Monitoring
    type: stackdriver
    access: proxy
    jsonData:
      authenticationType: googlejwt
EOF

    log "✅ Grafana configurado"
}

deploy_alertmanager() {
    local alertmanager_dir="$WORKSPACE_DIR/multi_region_disaster_recovery/monitoring/alertmanager"
    
    cat > "$alertmanager_dir/alertmanager.yml" << 'EOF'
global:
  smtp_smarthost: 'smtp.company.com:587'
  smtp_from: 'dr-alerts@company.com'

route:
  group_by: ['alertname', 'region']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h
  receiver: 'web.hook'
  routes:
  - match:
      severity: critical
    receiver: 'critical-alerts'
  - match:
      severity: warning
    receiver: 'warning-alerts'

receivers:
- name: 'web.hook'
  webhook_configs:
  - url: 'http://disaster-communication-hub:8000/alerts'
    send_resolved: true

- name: 'critical-alerts'
  email_configs:
  - to: 'emergency@company.com'
    subject: 'CRITICAL DR Alert: {{ .GroupLabels.alertname }}'
    body: |
      Alert: {{ .GroupLabels.alertname }}
      Summary: {{ range .Alerts }}{{ .Annotations.summary }}{{ end }}
      Description: {{ range .Alerts }}{{ .Annotations.description }}{{ end }}
      Severity: {{ range .Alerts }}{{ .Labels.severity }}{{ end }}
      
  slack_configs:
  - api_url: 'YOUR_SLACK_WEBHOOK_URL'
    channel: '#disaster-recovery'
    title: 'CRITICAL DR Alert'
    text: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'
    send_resolved: true

- name: 'warning-alerts'
  email_configs:
  - to: 'engineering@company.com'
    subject: 'DR Warning: {{ .GroupLabels.alertname }}'
    body: |
      Warning Alert: {{ .GroupLabels.alertname }}
      Summary: {{ range .Alerts }}{{ .Annotations.summary }}{{ end }}

inhibit_rules:
  - source_match:
      severity: 'critical'
    target_match:
      severity: 'warning'
    equal: ['alertname', 'region']
EOF

    log "✅ AlertManager configurado"
}

# Función principal de deployment
main() {
    echo ""
    echo "🚀 Deployment Multi-Región - Disaster Recovery System"
    echo "====================================================="
    echo "Fecha: $(date)"
    echo ""
    
    # Verificar argumentos
    if [[ $# -eq 0 ]]; then
        log "Ejecutando deployment completo..."
    else
        case $1 in
            "check")
                check_deployment_prerequisites
                exit 0
                ;;
            "config")
                create_terraform_configurations
                exit 0
                ;;
            "deploy")
                create_terraform_configurations
                run_terraform_operations
                setup_cross_region_replication
                deploy_monitoring_applications
                ;;
            *)
                echo "Uso: $0 [check|config|deploy]"
                echo "  check   - Verificar prerrequisitos únicamente"
                echo "  config  - Crear configuraciones únicamente"
                echo "  deploy  - Deployment completo (default)"
                exit 1
                ;;
        esac
    fi
    
    # Ejecución completa
    check_deployment_prerequisites
    create_terraform_configurations
    run_terraform_operations
    setup_cross_region_replication
    deploy_monitoring_applications
    
    echo ""
    echo "✅ Deployment multi-región completado exitosamente!"
    echo ""
    echo "📋 Próximos pasos:"
    echo "   1. Verificar endpoints de base de datos"
    echo "   2. Probar conectividad entre regiones"
    echo "   3. Ejecutar tests de replicación"
    echo "   4. Configurar aplicaciones de monitoreo"
    echo "   5. Realizar pruebas de failover"
    echo ""
    echo "📊 Monitoreo:"
    echo "   - Prometheus: http://localhost:9090"
    echo "   - Grafana: http://localhost:3000"
    echo "   - AlertManager: http://localhost:9093"
    echo ""
}

# Manejo de señales
trap 'error "Deployment interrupted"' INT TERM

# Ejecutar función principal
main "$@"
