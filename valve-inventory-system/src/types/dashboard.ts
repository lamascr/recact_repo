// Tipos para el Dashboard - Movidos desde DashboardPage.tsx para mejor organización

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  minimum_stock: number;
  price: number;
  location: string;
}

export interface Widget {
  id: string;
  type: string;
  title: string;
  position: { x: number; y: number; w: number; h: number };
  config: any;
  data?: any;
}

export interface Alert {
  id: string;
  title: string;
  message: string;
  type: string;
  severity: 'low' | 'medium' | 'high';
  created_at: string;
  is_read: boolean;
}

export interface Insight {
  type: string;
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'info';
  recommendation: string;
  actionable: boolean;
  impact_score: number;
}

export interface Prediction {
  id: string;
  product_id: string;
  prediction_type: string;
  predicted_value: number;
  confidence_level: number;
  prediction_date: string;
  model_version: string;
}

export interface Analytics {
  totalProducts: number;
  totalValue: number;
  criticalStock: number;
  outOfStock: number;
  avgStock: number;
  categoryData: any[];
}

export interface DashboardConfig {
  theme: 'light' | 'dark';
  timeRange: string;
  refreshInterval: number;
  autoRefresh: boolean;
}

// Colores y configuraciones de tema
export const CHART_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'];

export const SEVERITY_COLORS = {
  low: '#10B981',
  medium: '#F59E0B',
  high: '#EF4444',
  info: '#3B82F6'
};

export const THEME_COLORS = {
  light: {
    background: '#f8fafc',
    cardBackground: '#ffffff',
    text: '#1e293b',
    textSecondary: '#64748b',
    border: '#e2e8f0'
  },
  dark: {
    background: '#0f172a',
    cardBackground: '#1e293b',
    text: '#f1f5f9',
    textSecondary: '#94a3b8',
    border: '#334155'
  }
};

export interface AvailableWidget {
  id: string;
  title: string;
  size: 'small' | 'medium' | 'large';
  icon: any;
}