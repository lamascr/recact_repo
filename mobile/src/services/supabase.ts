import { createClient, SupabaseClient } from '@supabase/supabase-js';
import config from '../config';

// Initialize Supabase client
export const supabase: SupabaseClient = createClient(
  config.supabase.url,
  config.supabase.anonKey
);

// Auth service
export const authService = {
  // Sign in with email and password
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) throw error;
    return data;
  },

  // Sign up with email and password
  async signUp(email: string, password: string, metadata?: Record<string, any>) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });
    
    if (error) throw error;
    return data;
  },

  // Sign out
  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  // Get current user
  async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  },

  // Get session
  async getSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
  },

  // Reset password
  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  },

  // Update password
  async updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  },

  // Update user metadata
  async updateUserMetadata(metadata: Record<string, any>) {
    const { error } = await supabase.auth.updateUser({ data: metadata });
    if (error) throw error;
  },
};

// Database service
export const dbService = {
  // Generic CRUD operations
  async create<T>(table: string, data: Partial<T>) {
    const { data: result, error } = await supabase
      .from(table)
      .insert(data)
      .select()
      .single();
    
    if (error) throw error;
    return result;
  },

  async getById<T>(table: string, id: string) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async getAll<T>(table: string, options?: {
    select?: string;
    filters?: Record<string, any>;
    order?: { column: string; ascending?: boolean };
    limit?: number;
    offset?: number;
  }) {
    let query = supabase.from(table).select(options?.select || '*');

    // Apply filters
    if (options?.filters) {
      Object.entries(options.filters).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          query = query.in(key, value);
        } else {
          query = query.eq(key, value);
        }
      });
    }

    // Apply ordering
    if (options?.order) {
      query = query.order(options.order.column, {
        ascending: options.order.ascending ?? true,
      });
    }

    // Apply pagination
    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async update<T>(table: string, id: string, data: Partial<T>) {
    const { data: result, error } = await supabase
      .from(table)
      .update(data)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return result;
  },

  async delete(table: string, id: string) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Custom queries
  async query<T>(table: string, queryBuilder: (query: any) => any) {
    let query = supabase.from(table).select('*');
    query = queryBuilder(query);
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },
};

// Valve-specific services
export const valveService = {
  async getAll(filters?: Record<string, any>) {
    return dbService.getAll('valves', { filters });
  },

  async getById(id: string) {
    return dbService.getById('valves', id);
  },

  async create(valve: Partial<any>) {
    return dbService.create('valves', valve);
  },

  async update(id: string, valve: Partial<any>) {
    return dbService.update('valves', id, valve);
  },

  async delete(id: string) {
    return dbService.delete('valves', id);
  },

  async search(query: string) {
    return supabase
      .from('valves')
      .select('*')
      .or(`code.ilike.%${query}%,name.ilike.%${query}%,manufacturer.ilike.%${query}%`)
      .order('name');
  },

  async getByStatus(status: string) {
    return dbService.getAll('valves', { filters: { status } });
  },

  async getByLocation(location: string) {
    return dbService.getAll('valves', { 
      filters: { 
        'location.facility': location 
      } 
    });
  },
};

// Inventory-specific services
export const inventoryService = {
  async getAll(filters?: Record<string, any>) {
    return dbService.getAll('inventory_items', { 
      select: '*, valves(*)',
      filters 
    });
  },

  async getById(id: string) {
    return dbService.getById('inventory_items', id);
  },

  async create(item: Partial<any>) {
    return dbService.create('inventory_items', item);
  },

  async update(id: string, item: Partial<any>) {
    return dbService.update('inventory_items', id, item);
  },

  async delete(id: string) {
    return dbService.delete('inventory_items', id);
  },

  async getLowStock(threshold: number = 10) {
    return supabase
      .from('inventory_items')
      .select('*, valves(*)')
      .lte('quantity', threshold)
      .order('quantity', { ascending: true });
  },

  async getByValveId(valveId: string) {
    return dbService.getAll('inventory_items', { 
      filters: { valve_id: valveId } 
    });
  },
};

// Maintenance-specific services
export const maintenanceService = {
  async getAll(filters?: Record<string, any>) {
    return dbService.getAll('maintenance_records', { 
      select: '*, valves(*)',
      filters 
    });
  },

  async getById(id: string) {
    return dbService.getById('maintenance_records', id);
  },

  async create(record: Partial<any>) {
    return dbService.create('maintenance_records', record);
  },

  async update(id: string, record: Partial<any>) {
    return dbService.update('maintenance_records', id, record);
  },

  async delete(id: string) {
    return dbService.delete('maintenance_records', id);
  },

  async getUpcoming(days: number = 30) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    return supabase
      .from('maintenance_records')
      .select('*, valves(*)')
      .eq('status', 'scheduled')
      .lte('scheduled_date', futureDate.toISOString())
      .order('scheduled_date');
  },

  async getOverdue() {
    const today = new Date().toISOString();

    return supabase
      .from('maintenance_records')
      .select('*, valves(*)')
      .eq('status', 'scheduled')
      .lt('scheduled_date', today)
      .order('scheduled_date');
  },

  async getByValveId(valveId: string) {
    return dbService.getAll('maintenance_records', { 
      filters: { valve_id: valveId } 
    });
  },
};

// Real-time subscriptions
export const subscriptionService = {
  subscribeToTable(table: string, callback: (payload: any) => void) {
    return supabase
      .channel(`public:${table}`)
      .on('postgres_changes', 
        { event: '*', schema: 'public', table }, 
        callback
      )
      .subscribe();
  },

  subscribeToValves(callback: (payload: any) => void) {
    return subscriptionService.subscribeToTable('valves', callback);
  },

  subscribeToInventory(callback: (payload: any) => void) {
    return subscriptionService.subscribeToTable('inventory_items', callback);
  },

  subscribeToMaintenance(callback: (payload: any) => void) {
    return subscriptionService.subscribeToTable('maintenance_records', callback);
  },
};