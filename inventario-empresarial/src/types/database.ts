export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'user' | 'auditor';
  company_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface License {
  id: string;
  user_id: string;
  activation_date: string;
  expiration_date: string;
  status: 'active' | 'expired' | 'suspended';
  is_unique: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string | null;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Location {
  id: string;
  name: string;
  description: string | null;
  warehouse: string | null;
  aisle: string | null;
  shelf: string | null;
  bin: string | null;
  capacity: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category_id: string | null;
  location_id: string | null;
  barcode: string | null;
  qr_code: string | null;
  image_url: string | null;
  unit_price: number;
  stock_current: number;
  stock_minimum: number;
  stock_maximum: number;
  unit_measure: string;
  is_active: boolean;
  last_movement_date: string | null;
  navision_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryMovement {
  id: string;
  product_id: string;
  movement_type: 'in' | 'out' | 'adjustment' | 'transfer' | 'return';
  quantity: number;
  quantity_before: number | null;
  quantity_after: number | null;
  reference_document: string | null;
  notes: string | null;
  location_from: string | null;
  location_to: string | null;
  performed_by: string | null;
  created_at: string;
}

export interface Alert {
  id: string;
  alert_type: 'low_stock' | 'expiration' | 'no_movement' | 'high_value' | 'custom';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  product_id: string | null;
  is_read: boolean;
  is_resolved: boolean;
  assigned_to: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  report_type: 'stock' | 'movements' | 'expirations' | 'valuation' | 'no_movement' | 'custom';
  title: string;
  description: string | null;
  format: 'pdf' | 'excel' | 'powerbi' | 'json';
  file_url: string | null;
  file_size: number | null;
  date_from: string | null;
  date_to: string | null;
  filters: any;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  generated_by: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface IntegrationConfig {
  id: string;
  integration_name: 'navision' | 'office365' | 'powerbi' | 'supplier_api' | 'printer';
  is_enabled: boolean;
  api_endpoint: string | null;
  api_key_encrypted: string | null;
  oauth_config: any;
  sync_frequency: string;
  last_sync_at: string | null;
  next_sync_at: string | null;
  sync_status: 'idle' | 'syncing' | 'success' | 'error';
  error_message: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
