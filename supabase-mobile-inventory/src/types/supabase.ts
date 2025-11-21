// Tipos para Supabase Mobile Integration

export interface Database {
  public: {
    Tables: {
      products: {
        Row: Product;
        Insert: Omit<Product, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Product, 'id' | 'created_at'>>;
      };
      inventory_stock: {
        Row: InventoryStock;
        Insert: Omit<InventoryStock, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<InventoryStock, 'id' | 'created_at'>>;
      };
      predictions: {
        Row: MLPrediction;
        Insert: Omit<MLPrediction, 'id' | 'created_at'>;
        Update: Partial<Omit<MLPrediction, 'id' | 'created_at'>>;
      };
      valve_products: {
        Row: ValveProduct;
        Insert: Omit<ValveProduct, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<ValveProduct, 'id' | 'created_at' | 'updated_at'>>;
      };
      alerts: {
        Row: Alert;
        Insert: Omit<Alert, 'id'>;
        Update: Partial<Omit<Alert, 'id'>>;
      };
      notifications: {
        Row: Notification;
        Insert: Omit<Notification, 'id' | 'created_at'>;
        Update: Partial<Omit<Notification, 'id' | 'created_at'>>;
      };
      inventory_movements: {
        Row: InventoryMovement;
        Insert: Omit<InventoryMovement, 'id' | 'created_at'>;
        Update: Partial<Omit<InventoryMovement, 'id' | 'created_at'>>;
      };
      user_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>>;
      };
      categories: {
        Row: Category;
        Insert: Omit<Category, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Category, 'id' | 'created_at' | 'updated_at'>>;
      };
    };
  };
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category_id?: string;
  location_id?: string;
  barcode?: string;
  qr_code?: string;
  image_url?: string;
  unit_price: number;
  stock_current: number;
  stock_minimum: number;
  stock_maximum: number;
  unit_measure: string;
  is_active: boolean;
  last_movement_date?: string;
  navision_id?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryStock {
  id: string;
  product_id: string;
  location_id: string;
  quantity: number;
  min_stock: number;
  max_stock?: number;
  reorder_point?: number;
  unit_cost?: number;
  total_value?: number;
  last_count_date?: string;
  created_at: string;
  updated_at: string;
}

export interface MLPrediction {
  id: number;
  product_id?: string;
  prediction_type: string;
  predicted_value?: number;
  confidence_level?: number;
  prediction_date: string;
  model_version?: string;
  actual_value?: number;
  accuracy_score?: number;
  created_at: string;
}

export interface ValveProduct {
  id: string;
  sku: string;
  name: string;
  category_id?: string;
  model?: string;
  manufacturer?: string;
  size_dn?: number;
  size_nps?: string;
  pressure_rating_psi?: number;
  pressure_rating_bar?: number;
  temperature_min_c?: number;
  temperature_max_c?: number;
  material?: string;
  connection_type?: string;
  flow_coefficient_cv?: number;
  flow_coefficient_kv?: number;
  base_unit_of_measure: string;
  description?: string;
  image_url?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Alert {
  id: number;
  alert_type: string;
  title: string;
  message?: string;
  product_id?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  is_read: boolean;
  is_resolved: boolean;
  triggered_at: string;
  resolved_at?: string;
  metadata: Record<string, any>;
}

export interface Notification {
  id: string;
  user_id?: string;
  notification_type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  is_read: boolean;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  expires_at?: string;
  created_at: string;
}

export interface InventoryMovement {
  id: string;
  product_id: string;
  movement_type: 'in' | 'out' | 'adjustment' | 'transfer';
  quantity: number;
  unit_cost?: number;
  reference_number?: string;
  notes?: string;
  location_from?: string;
  location_to?: string;
  created_by?: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  role: 'admin' | 'manager' | 'operator' | 'viewer';
  permissions: string[];
  last_active?: string;
  device_id?: string;
  push_token?: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  parent_id?: string;
  level: number;
  sort_order: number;
  is_active: boolean;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface SyncStatus {
  table: string;
  last_sync: string;
  pending_changes: number;
  sync_status: 'synced' | 'pending' | 'error';
  error_message?: string;
}

export interface OfflineChange {
  id: string;
  table: string;
  action: 'insert' | 'update' | 'delete';
  record_id: string;
  data: Record<string, any>;
  timestamp: string;
  synced: boolean;
}

// Edge Function Types
export interface EdgeFunctionResponse<T = any> {
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PredictiveAnalytics {
  product_id: string;
  demand_forecast: number[];
  confidence_interval: [number, number];
  recommended_stock_level: number;
  reorder_point: number;
  seasonality_factors: Record<string, number>;
  trend_analysis: {
    direction: 'up' | 'down' | 'stable';
    magnitude: number;
  };
}

export interface BarcodeResult {
  rawValue: string;
  type: 'product' | 'inventory' | 'location';
  data: Record<string, any>;
}

// Mobile-Specific Types
export interface MobileSession {
  user: UserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
}

export interface NetworkStatus {
  isConnected: boolean;
  connectionType: 'wifi' | 'cellular' | 'none';
  isOnline: boolean;
}