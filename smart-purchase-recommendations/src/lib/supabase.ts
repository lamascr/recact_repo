import { createClient } from '@supabase/supabase-js';

// Configuración de Supabase - estos valores se deberían cargar desde variables de entorno
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || 'your-supabase-url';
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY || 'your-supabase-anon-key';

export const supabase = createClient(supabaseUrl, supabaseKey);

// Tipos para las tablas de Supabase
export interface Database {
  public: {
    Tables: {
      products: {
        Row: {
          id: string;
          name: string;
          category: string;
          current_stock: number;
          min_stock: number;
          max_stock: number;
          unit_price: number;
          supplier_id: string;
          lead_time: number;
          last_purchase_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: string;
          current_stock: number;
          min_stock: number;
          max_stock: number;
          unit_price: number;
          supplier_id: string;
          lead_time: number;
          last_purchase_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category?: string;
          current_stock?: number;
          min_stock?: number;
          max_stock?: number;
          unit_price?: number;
          supplier_id?: string;
          lead_time?: number;
          last_purchase_date?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      suppliers: {
        Row: {
          id: string;
          name: string;
          contact_email: string;
          contact_phone: string;
          address: string;
          payment_terms: string;
          performance_rating: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          contact_email: string;
          contact_phone: string;
          address: string;
          payment_terms: string;
          performance_rating?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          contact_email?: string;
          contact_phone?: string;
          address?: string;
          payment_terms?: string;
          performance_rating?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      consumption_history: {
        Row: {
          id: string;
          product_id: string;
          date: string;
          quantity: number;
          unit_price: number;
          total_cost: number;
          reason: string;
          seasonality_factor: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          date: string;
          quantity: number;
          unit_price: number;
          total_cost: number;
          reason: string;
          seasonality_factor?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          date?: string;
          quantity?: number;
          unit_price?: number;
          total_cost?: number;
          reason?: string;
          seasonality_factor?: number;
          created_at?: string;
        };
      };
      price_history: {
        Row: {
          id: string;
          product_id: string;
          supplier_id: string;
          date: string;
          price: number;
          market_condition: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          supplier_id: string;
          date: string;
          price: number;
          market_condition: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          supplier_id?: string;
          date?: string;
          price?: number;
          market_condition?: string;
          created_at?: string;
        };
      };
      demand_predictions: {
        Row: {
          id: string;
          product_id: string;
          prediction_date: string;
          predicted_quantity: number;
          confidence: number;
          model_version: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          prediction_date: string;
          predicted_quantity: number;
          confidence: number;
          model_version?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          prediction_date?: string;
          predicted_quantity?: number;
          confidence?: number;
          model_version?: string;
          created_at?: string;
        };
      };
      recommendations: {
        Row: {
          id: string;
          product_id: string;
          recommendation_type: string;
          priority: string;
          confidence: number;
          reasoning: string;
          suggested_quantity: number;
          suggested_timing: string;
          suggested_supplier: string;
          estimated_cost: number;
          potential_savings: number;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          recommendation_type: string;
          priority: string;
          confidence: number;
          reasoning: string;
          suggested_quantity: number;
          suggested_timing: string;
          suggested_supplier: string;
          estimated_cost: number;
          potential_savings: number;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          recommendation_type?: string;
          priority?: string;
          confidence?: number;
          reasoning?: string;
          suggested_quantity?: number;
          suggested_timing?: string;
          suggested_supplier?: string;
          estimated_cost?: number;
          potential_savings?: number;
          status?: string;
          created_at?: string;
        };
      };
      alerts: {
        Row: {
          id: string;
          alert_type: string;
          title: string;
          description: string;
          severity: string;
          actionable: boolean;
          expires_at: string;
          potential_savings: number;
          affected_products: string[];
          recommended_actions: string[];
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          alert_type: string;
          title: string;
          description: string;
          severity: string;
          actionable: boolean;
          expires_at: string;
          potential_savings: number;
          affected_products: string[];
          recommended_actions: string[];
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          alert_type?: string;
          title?: string;
          description?: string;
          severity?: string;
          actionable?: boolean;
          expires_at?: string;
          potential_savings?: number;
          affected_products?: string[];
          recommended_actions?: string[];
          status?: string;
          created_at?: string;
        };
      };
    };
  };
}

// Funciones de utilidad para interactuar con Supabase
export const supabaseService = {
  // Obtener todos los productos
  async getProducts() {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  // Crear nuevo producto
  async createProduct(product: Database['public']['Tables']['products']['Insert']) {
    const { data, error } = await supabase
      .from('products')
      .insert(product)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Actualizar producto
  async updateProduct(id: string, updates: Database['public']['Tables']['products']['Update']) {
    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Obtener historial de consumo de un producto
  async getConsumptionHistory(productId: string) {
    const { data, error } = await supabase
      .from('consumption_history')
      .select('*')
      .eq('product_id', productId)
      .order('date', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  // Agregar registro de consumo
  async addConsumptionRecord(record: Database['public']['Tables']['consumption_history']['Insert']) {
    const { data, error } = await supabase
      .from('consumption_history')
      .insert(record)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Obtener predicciones de demanda
  async getDemandPredictions(productId?: string) {
    let query = supabase
      .from('demand_predictions')
      .select('*')
      .order('prediction_date', { ascending: true });
    
    if (productId) {
      query = query.eq('product_id', productId);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return data;
  },

  // Crear nueva predicción
  async createDemandPrediction(prediction: Database['public']['Tables']['demand_predictions']['Insert']) {
    const { data, error } = await supabase
      .from('demand_predictions')
      .insert(prediction)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Obtener recomendaciones
  async getRecommendations(status?: string) {
    let query = supabase
      .from('recommendations')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (status) {
      query = query.eq('status', status);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return data;
  },

  // Crear recomendación
  async createRecommendation(recommendation: Database['public']['Tables']['recommendations']['Insert']) {
    const { data, error } = await supabase
      .from('recommendations')
      .insert(recommendation)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Actualizar recomendación
  async updateRecommendation(id: string, updates: Database['public']['Tables']['recommendations']['Update']) {
    const { data, error } = await supabase
      .from('recommendations')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Obtener alertas
  async getAlerts(status?: string) {
    let query = supabase
      .from('alerts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (status) {
      query = query.eq('status', status);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return data;
  },

  // Crear alerta
  async createAlert(alert: Database['public']['Tables']['alerts']['Insert']) {
    const { data, error } = await supabase
      .from('alerts')
      .insert(alert)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Actualizar alerta
  async updateAlert(id: string, updates: Database['public']['Tables']['alerts']['Update']) {
    const { data, error } = await supabase
      .from('alerts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Obtener proveedores
  async getSuppliers() {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  // Obtener historial de precios
  async getPriceHistory(productId: string, supplierId?: string) {
    let query = supabase
      .from('price_history')
      .select('*')
      .eq('product_id', productId)
      .order('date', { ascending: false });
    
    if (supplierId) {
      query = query.eq('supplier_id', supplierId);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return data;
  },

  // Agregar registro de precio
  async addPriceRecord(record: Database['public']['Tables']['price_history']['Insert']) {
    const { data, error } = await supabase
      .from('price_history')
      .insert(record)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Funciones de utilidad para autenticación
export const authService = {
  async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });
    
    if (error) throw error;
    return data;
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  }
};

// Funciones para manejo de archivos (Storage)
export const storageService = {
  async uploadFile(bucket: string, path: string, file: File) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file);
    
    if (error) throw error;
    return data;
  },

  async getPublicUrl(bucket: string, path: string) {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);
    
    return data.publicUrl;
  },

  async deleteFile(bucket: string, path: string) {
    const { error } = await supabase.storage
      .from(bucket)
      .remove([path]);
    
    if (error) throw error;
  }
};