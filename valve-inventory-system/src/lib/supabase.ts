import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ihxondlqswejvynileap.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloeG9uZGxxc3dlanZ5bmlsZWFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMjA4ODAsImV4cCI6MjA3NzU5Njg4MH0.iq9O9I1AOZjErNQoP7u_pQ7rtJKudIjlYIHYnblm_Pw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Tipos de base de datos
export interface ValveCategory {
  id: string;
  name: string;
  code: string;
  description: string | null;
  typical_applications: string[];
  advantages: string[];
  limitations: string[];
  created_at: string;
  updated_at: string;
}

export interface ValveProduct {
  id: string;
  sku: string;
  name: string;
  category_id: string;
  model: string | null;
  manufacturer: string | null;
  size_dn: number | null;
  size_nps: string | null;
  pressure_rating_psi: number | null;
  pressure_rating_bar: number | null;
  temperature_min_c: number | null;
  temperature_max_c: number | null;
  material: string | null;
  connection_type: string | null;
  flow_coefficient_cv: number | null;
  flow_coefficient_kv: number | null;
  base_unit_of_measure: string;
  description: string | null;
  image_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ValveSpecification {
  id: string;
  product_id: string;
  standard_ansi: boolean;
  standard_iso: boolean;
  standard_api: boolean;
  standard_din: boolean;
  certification_iso9001: boolean;
  certification_ce: boolean;
  certification_api: boolean;
  certification_sil: boolean;
  fire_safe_api607: boolean;
  heat_number: string | null;
  serial_number: string | null;
  lot_number: string | null;
  manufacturing_date: string | null;
  warranty_months: number | null;
  maintenance_interval_months: number | null;
  weight_kg: number | null;
  created_at: string;
}

export interface StockLocation {
  id: string;
  name: string;
  code: string;
  type: string | null;
  address: string | null;
  capacity: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryStock {
  id: string;
  product_id: string;
  location_id: string;
  quantity: number;
  min_stock: number;
  max_stock: number | null;
  reorder_point: number | null;
  unit_cost: number | null;
  total_value: number | null;
  last_count_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface StockAlert {
  id: string;
  product_id: string;
  location_id: string | null;
  alert_type: string;
  severity: string;
  message: string;
  threshold_value: number | null;
  current_value: number | null;
  is_active: boolean;
  acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

export interface NavisionSyncLog {
  id: string;
  sync_type: string;
  direction: string;
  status: string;
  records_processed: number;
  records_success: number;
  records_failed: number;
  error_message: string | null;
  request_payload: any;
  response_payload: any;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}

export interface SystemConfig {
  id: string;
  config_key: string;
  config_value: any;
  category: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
