import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4'

export const supabase = createClient(supabaseUrl, supabaseKey)

// Tipos para el sistema de Computer Vision
export interface ValveType {
  id: number
  name: string
  description: string
  created_at: string
}

export interface ValveImage {
  id: string
  valve_id?: string
  image_url: string
  original_filename?: string
  file_size?: number
  image_width?: number
  image_height?: number
  analysis_status: string
  created_at: string
  updated_at: string
}

export interface AnalysisResult {
  id: string
  image_id: string
  valve_type_id: number
  confidence_score: number
  detected_features: any
  analysis_metadata: any
  created_at: string
}

export interface DefectAnalysis {
  id: string
  image_id: string
  defect_type: string
  severity: 'low' | 'medium' | 'high'
  description: string
  bbox_coordinates: any
  confidence: number
  status: string
  created_at: string
}

export interface ValveCharacteristics {
  id: string
  material_type: string
  predicted_color: string
  actual_dimension_measurements?: any
  predicted_measurements: any
  accuracy_score: number
  created_at: string
}

// API para Computer Vision
export class ValveCVAPI {
  private static baseUrl = supabaseUrl
  
  static async analyzeImage(imageData: string, valveId?: string) {
    const response = await fetch(`${this.baseUrl}/functions/v1/valve-cv-analyzer`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ imageData, valveId })
    })
    
    return response.json()
  }
  
  static async trainModel(modelType: string, trainingData: any, config: any) {
    const response = await fetch(`${this.baseUrl}/functions/v1/ml-model-trainer`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'train',
        modelType,
        trainingData,
        modelConfig: config
      })
    })
    
    return response.json()
  }
  
  static async realtimeAnalysis(streamData: any, cameraId?: string, config?: any) {
    const response = await fetch(`${this.baseUrl}/functions/v1/realtime-valve-analysis`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        streamData,
        cameraId,
        analysisConfig: config
      })
    })
    
    return response.json()
  }
  
  static async getValveTypes() {
    const { data, error } = await supabase
      .from('valve_types')
      .select('*')
      .order('name')
    
    if (error) throw error
    return data
  }
  
  static async getAnalysisResults() {
    const { data, error } = await supabase
      .from('image_analysis_results')
      .select(`
        *,
        image_analysis_results:valve_types(name)
      `)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  }
  
  static async getDefects() {
    const { data, error } = await supabase
      .from('defect_analysis')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  }
}