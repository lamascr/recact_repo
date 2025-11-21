// Sistema MES - Tipos principales

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'operator' | 'supervisor' | 'viewer';
  created_at: string;
  updated_at: string;
}

export interface ProductionLine {
  id: string;
  name: string;
  description?: string;
  location: string;
  status: 'running' | 'stopped' | 'maintenance' | 'offline';
  current_order?: WorkOrder;
  oee_percentage: number;
  throughput_rate: number;
  quality_rate: number;
  availability: number;
  created_at: string;
  updated_at: string;
}

export interface WorkOrder {
  id: string;
  order_number: string;
  product_id: string;
  product_name: string;
  quantity_planned: number;
  quantity_completed: number;
  quantity_good: number;
  quantity_rejected: number;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'on_hold';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  planned_start: string;
  planned_end: string;
  actual_start?: string;
  actual_end?: string;
  production_line_id: string;
  operator_id?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MESIntegration {
  id: string;
  name: string;
  type: 'SAP' | 'Siemens' | 'Rockwell' | 'Generic';
  status: 'connected' | 'disconnected' | 'error' | 'syncing';
  endpoint: string;
  auth_type: 'oauth' | 'api_key' | 'basic' | 'certificate';
  last_sync?: string;
  sync_frequency: number; // minutes
  is_active: boolean;
  configuration: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface InventoryItem {
  id: string;
  material_code: string;
  material_name: string;
  description?: string;
  category: string;
  unit_of_measure: string;
  current_stock: number;
  reserved_stock: number;
  available_stock: number;
  min_stock_level: number;
  max_stock_level: number;
  reorder_point: number;
  location_id: string;
  location_name: string;
  last_movement?: string;
  cost_per_unit: number;
  supplier?: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryMovement {
  id: string;
  item_id: string;
  movement_type: 'in' | 'out' | 'transfer' | 'adjustment';
  quantity: number;
  unit_cost?: number;
  total_cost?: number;
  reference_document?: string;
  work_order_id?: string;
  location_from?: string;
  location_to?: string;
  operator_id: string;
  timestamp: string;
  notes?: string;
  created_at: string;
}

export interface ProductionMetrics {
  timestamp: string;
  production_line_id: string;
  oee: number;
  availability: number;
  performance: number;
  quality: number;
  throughput: number;
  reject_rate: number;
  downtime_minutes: number;
  planned_production_time: number;
  actual_production_time: number;
}

export interface QualityCheck {
  id: string;
  work_order_id: string;
  check_type: 'incoming' | 'in_process' | 'final' | 'first_article';
  inspector_id: string;
  result: 'pass' | 'fail' | 'conditional';
  measured_values: Record<string, number>;
  specification_limits: Record<string, { min: number; max: number }>;
  defects_found: number;
  sample_size: number;
  timestamp: string;
  notes?: string;
  created_at: string;
}

export interface Device {
  id: string;
  name: string;
  type: 'sensor' | 'actuator' | 'controller' | 'plc';
  protocol: 'opcua' | 'modbus' | 'mqtt' | 'ethernet_ip';
  endpoint: string;
  node_id?: string;
  status: 'online' | 'offline' | 'error' | 'maintenance';
  last_seen?: string;
  production_line_id: string;
  configuration: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Alert {
  id: string;
  type: 'quality' | 'production' | 'maintenance' | 'inventory' | 'system';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  source_id: string; // production line, device, work order, etc.
  source_type: 'production_line' | 'device' | 'work_order' | 'inventory' | 'system';
  is_acknowledged: boolean;
  acknowledged_by?: string;
  acknowledged_at?: string;
  is_resolved: boolean;
  resolved_by?: string;
  resolved_at?: string;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface ProductionReport {
  id: string;
  report_type: 'oee' | 'throughput' | 'quality' | 'downtime' | 'summary';
  period_start: string;
  period_end: string;
  production_line_ids: string[];
  data: Record<string, any>;
  generated_by: string;
  generated_at: string;
  file_path?: string;
  format: 'pdf' | 'excel' | 'csv' | 'json';
  created_at: string;
}

export interface SyncLog {
  id: string;
  integration_id: string;
  operation: 'sync' | 'pull' | 'push' | 'reconciliation';
  status: 'success' | 'failure' | 'partial';
  records_processed: number;
  records_success: number;
  records_failed: number;
  error_message?: string;
  details: Record<string, any>;
  started_at: string;
  completed_at?: string;
  created_at: string;
}

// API Response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Form types
export interface WorkOrderForm {
  product_id: string;
  quantity_planned: number;
  planned_start: string;
  planned_end: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  notes?: string;
}

export interface InventoryMovementForm {
  item_id: string;
  movement_type: 'in' | 'out' | 'transfer' | 'adjustment';
  quantity: number;
  reference_document?: string;
  work_order_id?: string;
  location_to?: string;
  notes?: string;
}

export interface ProductionLineForm {
  name: string;
  description?: string;
  location: string;
}

export interface MESIntegrationForm {
  name: string;
  type: 'SAP' | 'Siemens' | 'Rockwell' | 'Generic';
  endpoint: string;
  auth_type: 'oauth' | 'api_key' | 'basic' | 'certificate';
  configuration: Record<string, any>;
  sync_frequency: number;
}

// Dashboard types
export interface DashboardMetrics {
  total_production_lines: number;
  active_production_lines: number;
  total_work_orders: number;
  pending_work_orders: number;
  completed_today: number;
  oee_average: number;
  quality_rate: number;
  downtime_hours: number;
  inventory_alerts: number;
  system_health: 'healthy' | 'warning' | 'critical';
}