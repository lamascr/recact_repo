import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Configuración para desarrollo
if (import.meta.env.DEV) {
  console.log('🚀 MES Connectivity System - Development Mode')
  console.log('Supabase URL:', supabaseUrl)
}

// Tipos para la base de datos
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          name: string
          role: 'admin' | 'operator' | 'supervisor' | 'viewer'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          name: string
          role?: 'admin' | 'operator' | 'supervisor' | 'viewer'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string
          role?: 'admin' | 'operator' | 'supervisor' | 'viewer'
          created_at?: string
          updated_at?: string
        }
      }
      production_lines: {
        Row: {
          id: string
          name: string
          description?: string
          location: string
          status: 'running' | 'stopped' | 'maintenance' | 'offline'
          current_order?: string
          oee_percentage: number
          throughput_rate: number
          quality_rate: number
          availability: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string
          location: string
          status?: 'running' | 'stopped' | 'maintenance' | 'offline'
          current_order?: string
          oee_percentage?: number
          throughput_rate?: number
          quality_rate?: number
          availability?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          location?: string
          status?: 'running' | 'stopped' | 'maintenance' | 'offline'
          current_order?: string
          oee_percentage?: number
          throughput_rate?: number
          quality_rate?: number
          availability?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}