import { supabase, EDGE_FUNCTIONS } from '../lib/supabase';
import { Database, Product, InventoryStock, MLPrediction, Alert, Notification, UserProfile, EdgeFunctionResponse } from '../types/supabase';

type Tables = Database['public']['Tables'];

export class MobileAPIService {
  // =================== AUTENTICACIÓN ===================
  
  static async signUp(email: string, password: string, metadata?: any) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });
    
    if (error) throw error;
    return data;
  }

  static async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) throw error;
    return data;
  }

  static async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  static async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  }

  static async updateUserMetadata(metadata: any) {
    const { data, error } = await supabase.auth.updateUser({
      data: metadata,
    });
    
    if (error) throw error;
    return data;
  }

  static async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  }

  // =================== PRODUCTOS ===================
  
  static async getProducts(filters?: {
    category_id?: string;
    search?: string;
    is_active?: boolean;
    limit?: number;
    offset?: number;
  }) {
    let query = supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.category_id) {
      query = query.eq('category_id', filters.category_id);
    }
    
    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%,sku.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }
    
    if (filters?.is_active !== undefined) {
      query = query.eq('is_active', filters.is_active);
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    
    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 50) - 1);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as Product[];
  }

  static async getProduct(id: string) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data as Product;
  }

  static async createProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('products')
      .insert([product])
      .select()
      .single();
    
    if (error) throw error;
    return data as Product;
  }

  static async updateProduct(id: string, updates: Partial<Omit<Product, 'id' | 'created_at'>>) {
    const { data, error } = await supabase
      .from('products')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Product;
  }

  static async deleteProduct(id: string) {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  }

  static async searchProducts(query: string, limit = 20) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .or(`name.ilike.%${query}%,sku.ilike.%${query}%,barcode.ilike.%${query}%`)
      .limit(limit);
    
    if (error) throw error;
    return data as Product[];
  }

  // =================== STOCK DE INVENTARIO ===================
  
  static async getInventoryStock(filters?: {
    product_id?: string;
    location_id?: string;
    low_stock?: boolean;
    limit?: number;
  }) {
    let query = supabase
      .from('inventory_stock')
      .select(`
        *,
        products(id, name, sku, unit_measure)
      `)
      .order('updated_at', { ascending: false });

    if (filters?.product_id) {
      query = query.eq('product_id', filters.product_id);
    }
    
    if (filters?.location_id) {
      query = query.eq('location_id', filters.location_id);
    }
    
    if (filters?.low_stock) {
      query = query.lt('quantity', supabase.raw('min_stock'));
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as (InventoryStock & { products: Product })[];
  }

  static async updateStock(productId: string, locationId: string, quantity: number, notes?: string) {
    // Actualizar stock
    const { data: stockData, error: stockError } = await supabase
      .from('inventory_stock')
      .upsert({
        product_id: productId,
        location_id: locationId,
        quantity,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (stockError) throw stockError;

    // Registrar movimiento
    if (notes) {
      await this.createInventoryMovement({
        product_id: productId,
        movement_type: 'adjustment',
        quantity: quantity,
        notes: notes,
        location_to: locationId,
      });
    }

    return stockData as InventoryStock;
  }

  static async getLowStockItems(limit = 50) {
    const { data, error } = await supabase
      .from('inventory_stock')
      .select(`
        *,
        products(id, name, sku, stock_minimum)
      `)
      .lt('quantity', supabase.raw('min_stock'))
      .limit(limit);

    if (error) throw error;
    return data as (InventoryStock & { products: Product })[];
  }

  // =================== MOVIMIENTOS DE INVENTARIO ===================
  
  static async createInventoryMovement(movement: {
    product_id: string;
    movement_type: 'in' | 'out' | 'adjustment' | 'transfer';
    quantity: number;
    unit_cost?: number;
    reference_number?: string;
    notes?: string;
    location_from?: string;
    location_to?: string;
  }) {
    const { data, error } = await supabase
      .from('inventory_movements')
      .insert([movement])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  static async getInventoryMovements(filters?: {
    product_id?: string;
    start_date?: string;
    end_date?: string;
    movement_type?: string;
    limit?: number;
  }) {
    let query = supabase
      .from('inventory_movements')
      .select(`
        *,
        products(id, name, sku)
      `)
      .order('created_at', { ascending: false });

    if (filters?.product_id) {
      query = query.eq('product_id', filters.product_id);
    }
    
    if (filters?.start_date) {
      query = query.gte('created_at', filters.start_date);
    }
    
    if (filters?.end_date) {
      query = query.lte('created_at', filters.end_date);
    }
    
    if (filters?.movement_type) {
      query = query.eq('movement_type', filters.movement_type);
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  // =================== ALERTAS ===================
  
  static async getAlerts(filters?: {
    severity?: string;
    is_read?: boolean;
    product_id?: string;
    limit?: number;
  }) {
    let query = supabase
      .from('alerts')
      .select('*')
      .order('triggered_at', { ascending: false });

    if (filters?.severity) {
      query = query.eq('severity', filters.severity);
    }
    
    if (filters?.is_read !== undefined) {
      query = query.eq('is_read', filters.is_read);
    }
    
    if (filters?.product_id) {
      query = query.eq('product_id', filters.product_id);
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as Alert[];
  }

  static async createAlert(alert: Omit<Alert, 'id' | 'triggered_at'>) {
    const { data, error } = await supabase
      .from('alerts')
      .insert([alert])
      .select()
      .single();
    
    if (error) throw error;
    return data as Alert;
  }

  static async markAlertAsRead(id: number) {
    const { data, error } = await supabase
      .from('alerts')
      .update({ is_read: true })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Alert;
  }

  static async resolveAlert(id: number, resolvedAt?: string) {
    const { data, error } = await supabase
      .from('alerts')
      .update({ 
        is_resolved: true,
        resolved_at: resolvedAt || new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Alert;
  }

  // =================== NOTIFICACIONES ===================
  
  static async getNotifications(filters?: {
    user_id?: string;
    is_read?: boolean;
    priority?: string;
    limit?: number;
  }) {
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.user_id) {
      query = query.eq('user_id', filters.user_id);
    }
    
    if (filters?.is_read !== undefined) {
      query = query.eq('is_read', filters.is_read);
    }
    
    if (filters?.priority) {
      query = query.eq('priority', filters.priority);
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as Notification[];
  }

  static async markNotificationAsRead(id: string) {
    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Notification;
  }

  // =================== PERFILES DE USUARIO ===================
  
  static async getUserProfile(userId: string) {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) throw error;
    return data as UserProfile;
  }

  static async updateUserProfile(userId: string, updates: Partial<Omit<UserProfile, 'id' | 'created_at'>>) {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select()
      .single();
    
    if (error) throw error;
    return data as UserProfile;
  }

  // =================== CATEGORÍAS ===================
  
  static async getCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    
    if (error) throw error;
    return data;
  }

  // =================== PREDICCIONES ML ===================
  
  static async getPredictions(filters?: {
    product_id?: string;
    prediction_type?: string;
    start_date?: string;
    end_date?: string;
    limit?: number;
  }) {
    let query = supabase
      .from('predictions')
      .select('*')
      .order('prediction_date', { ascending: false });

    if (filters?.product_id) {
      query = query.eq('product_id', filters.product_id);
    }
    
    if (filters?.prediction_type) {
      query = query.eq('prediction_type', filters.prediction_type);
    }
    
    if (filters?.start_date) {
      query = query.gte('prediction_date', filters.start_date);
    }
    
    if (filters?.end_date) {
      query = query.lte('prediction_date', filters.end_date);
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as MLPrediction[];
  }

  // =================== EDGE FUNCTIONS ===================
  
  static async callEdgeFunction<T = any>(
    functionName: string,
    payload: any
  ): Promise<EdgeFunctionResponse<T>> {
    try {
      const { data, error } = await supabase.functions.invoke(functionName, {
        body: payload,
      });

      if (error) {
        return {
          error: {
            code: 'EDGE_FUNCTION_ERROR',
            message: error.message,
            details: error,
          },
        };
      }

      return { data };
    } catch (error: any) {
      return {
        error: {
          code: 'NETWORK_ERROR',
          message: error.message,
          details: error,
        },
      };
    }
  }

  // Análisis predictivo
  static async getPredictiveAnalytics(productId?: string) {
    return this.callEdgeFunction(EDGE_FUNCTIONS.PREDICTive_ANALYTICS, {
      product_id: productId,
    });
  }

  // Búsqueda inteligente
  static async intelligentSearch(query: string, filters?: any) {
    return this.callEdgeFunction(EDGE_FUNCTIONS.INTELLIGENT_SEARCH, {
      query,
      filters,
    });
  }

  // Generar reporte
  static async generateReport(reportType: string, params: any) {
    return this.callEdgeFunction(EDGE_FUNCTIONS.GENERATE_REPORT, {
      report_type: reportType,
      parameters: params,
    });
  }

  // Procesar alertas de stock
  static async processStockAlerts() {
    return this.callEdgeFunction(EDGE_FUNCTIONS.STOCK_ALERT_PROCESSOR, {});
  }

  // Análisis de búsqueda
  static async analyzeSearchPatterns() {
    return this.callEdgeFunction(EDGE_FUNCTIONS.ANALYZE_SEARCH_PATTERNS, {});
  }

  // =================== CÓDIGOS DE BARRAS Y QR ===================
  
  static async generateQRCode(data: any) {
    return this.callEdgeFunction(EDGE_FUNCTIONS.GENERATE_QR_CODE, {
      data,
    });
  }

  static async generateBarcode(code: string, type = 'CODE128') {
    return this.callEdgeFunction(EDGE_FUNCTIONS.BARCODE_GENERATOR, {
      code,
      type,
    });
  }

  // =================== UTILIDADES ===================
  
  static async checkConnection() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('count')
        .limit(1);
      
      return { connected: !error, error: error?.message };
    } catch (error: any) {
      return { connected: false, error: error.message };
    }
  }

  static async healthCheck() {
    try {
      const [auth, db] = await Promise.all([
        supabase.auth.getSession(),
        supabase.from('products').select('count').limit(1),
      ]);

      return {
        auth: !auth.error,
        database: !db.error,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        auth: false,
        database: false,
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export default MobileAPIService;