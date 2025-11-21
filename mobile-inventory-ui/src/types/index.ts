// Tipos principales para el sistema de inventario móvil

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'operator' | 'viewer';
  avatar?: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  location: string;
  image?: string;
  barcode?: string;
  qrCode?: string;
  lastUpdated: string;
  status: 'active' | 'inactive' | 'out_of_stock';
}

export interface InventoryMovement {
  id: string;
  productId: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  reason: string;
  timestamp: string;
  userId: string;
  location?: string;
}

export interface StockLocation {
  id: string;
  name: string;
  description: string;
  type: 'warehouse' | 'shelf' | 'bin';
  capacity?: number;
}

export interface FilterOptions {
  category?: string;
  location?: string;
  status?: string;
  stockLevel?: 'low' | 'normal' | 'high';
  searchQuery?: string;
}

export interface DashboardMetrics {
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  todayMovements: number;
  pendingAlerts: number;
}

export interface VoiceSearchResult {
  query: string;
  results: Product[];
  confidence: number;
}