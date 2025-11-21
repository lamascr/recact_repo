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
    const { action, layout_config, layout_name, user_id, layout_id } = await req.json()

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    let response

    switch (action) {
      case 'save':
        // Guardar nuevo layout o actualizar existente
        const saveData = {
          user_id,
          layout_name,
          layout_config,
          updated_at: new Date().toISOString()
        }

        if (layout_id) {
          // Actualizar layout existente
          response = await fetch(`${supabaseUrl}/rest/v1/dashboard_layouts?id=eq.${layout_id}`, {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${serviceKey}`,
              'Content-Type': 'application/json',
              'apikey': serviceKey
            },
            body: JSON.stringify(saveData)
          })
        } else {
          // Crear nuevo layout
          response = await fetch(`${supabaseUrl}/rest/v1/dashboard_layouts`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${serviceKey}`,
              'Content-Type': 'application/json',
              'apikey': serviceKey,
              'Prefer': 'return=representation'
            },
            body: JSON.stringify(saveData)
          })
        }

        if (!response.ok) {
          throw new Error(`Failed to save layout: ${response.statusText}`)
        }

        const savedLayout = await response.json()
        return new Response(
          JSON.stringify({
            success: true,
            layout: savedLayout[0] || savedLayout,
            message: 'Layout guardado exitosamente'
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        )

      case 'load':
        // Cargar layouts del usuario
        let query = `${supabaseUrl}/rest/v1/dashboard_layouts?user_id=eq.${user_id}`
        
        if (layout_id) {
          query += `&id=eq.${layout_id}`
        }

        const layoutsResponse = await fetch(query, {
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey
          }
        })

        if (!layoutsResponse.ok) {
          throw new Error(`Failed to load layouts: ${layoutsResponse.statusText}`)
        }

        const layouts = await layoutsResponse.json()
        
        return new Response(
          JSON.stringify({
            success: true,
            layouts: layouts,
            message: 'Layouts cargados exitosamente'
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        )

      case 'delete':
        // Eliminar layout
        const deleteResponse = await fetch(`${supabaseUrl}/rest/v1/dashboard_layouts?id=eq.${layout_id}&user_id=eq.${user_id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey
          }
        })

        if (!deleteResponse.ok) {
          throw new Error(`Failed to delete layout: ${deleteResponse.statusText}`)
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Layout eliminado exitosamente'
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        )

      case 'set_default':
        // Establecer layout como predeterminado
        const setDefaultResponse = await fetch(`${supabaseUrl}/rest/v1/dashboard_layouts`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
            'apikey': serviceKey
          },
          body: JSON.stringify({
            is_default: false,
            user_id
          })
        })

        // Establecer el nuevo como predeterminado
        const newDefaultResponse = await fetch(`${supabaseUrl}/rest/v1/dashboard_layouts?id=eq.${layout_id}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
            'apikey': serviceKey
          },
          body: JSON.stringify({
            is_default: true,
            updated_at: new Date().toISOString()
          })
        })

        if (!newDefaultResponse.ok) {
          throw new Error(`Failed to set default layout: ${newDefaultResponse.statusText}`)
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Layout predeterminado actualizado'
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        )

      case 'get_default':
        // Obtener layout predeterminado
        const defaultResponse = await fetch(`${supabaseUrl}/rest/v1/dashboard_layouts?user_id=eq.${user_id}&is_default=eq.true`, {
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey
          }
        })

        if (!defaultResponse.ok) {
          throw new Error(`Failed to get default layout: ${defaultResponse.statusText}`)
        }

        const defaultLayouts = await defaultResponse.json()
        const defaultLayout = defaultLayouts[0] || null

        return new Response(
          JSON.stringify({
            success: true,
            default_layout: defaultLayout,
            message: 'Layout predeterminado obtenido'
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        )

      default:
        throw new Error(`Unknown action: ${action}`)
    }

  } catch (error) {
    console.error('Error in update-dashboard-layout:', error)

    return new Response(
      JSON.stringify({
        error: {
          code: 'LAYOUT_ERROR',
          message: error.message || 'Failed to update dashboard layout'
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})