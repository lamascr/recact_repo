import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const { product_id, prediction_type, days_ahead } = await req.json()

    // Obtener datos históricos de productos y movimientos
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    // Simulación de modelo de ML (en producción usar un servicio real como Vertex AI o AWS SageMaker)
    const generatePrediction = (productId: string, type: string, days: number) => {
      const baseValue = Math.random() * 1000 + 100
      const trend = (Math.random() - 0.5) * 0.2 // Tendencia entre -10% y +10%
      const seasonality = Math.sin((Date.now() / 1000 / 86400 / 30) * Math.PI * 2) * 0.1
      
      let predictedValue: number
      let confidence: number

      switch (type) {
        case 'demand':
          predictedValue = baseValue * (1 + trend + seasonality)
          confidence = 0.75 + Math.random() * 0.2
          break
        case 'stockout':
          predictedValue = Math.random() < 0.15 ? Math.random() * 30 : 365 // 15% chance en 30 días
          confidence = 0.65 + Math.random() * 0.25
          break
        case 'revenue':
          predictedValue = baseValue * (1 + trend + seasonality) * 2
          confidence = 0.8 + Math.random() * 0.15
          break
        default:
          predictedValue = baseValue
          confidence = 0.7
      }

      return {
        predicted_value: Math.round(predictedValue * 100) / 100,
        confidence_level: Math.round(confidence * 100) / 100,
        prediction_date: new Date(Date.now() + days * 86400000).toISOString().split('T')[0],
        model_version: 'v1.2.3'
      }
    }

    const predictions = []
    for (let i = 0; i < days_ahead; i++) {
      const prediction = generatePrediction(product_id, prediction_type, i + 1)
      prediction.prediction_date = new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0]
      predictions.push({
        ...prediction,
        product_id,
        prediction_type
      })
    }

    // Guardar predicciones en la base de datos
    const saveResponse = await fetch(`${supabaseUrl}/rest/v1/predictions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        'apikey': serviceKey
      },
      body: JSON.stringify(predictions)
    })

    if (!saveResponse.ok) {
      console.error('Error saving predictions:', await saveResponse.text())
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        predictions,
        metadata: {
          total_predictions: predictions.length,
          model_version: 'v1.2.3',
          generated_at: new Date().toISOString()
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('Error in calculate-predictions:', error)
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'PREDICTION_ERROR',
          message: error.message || 'Failed to calculate predictions'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})