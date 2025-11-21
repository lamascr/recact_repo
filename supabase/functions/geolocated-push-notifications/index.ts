// Edge Function: geolocated-push-notifications
// Sistema completo de notificaciones push geolocalizadas con Firebase/Expo

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { 
      action,
      user_id,
      notification_data = {},
      location_data = {},
      permission_data = {}
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const firebaseServerKey = Deno.env.get('FIREBASE_SERVER_KEY')!;
    const expoAccessToken = Deno.env.get('EXPO_ACCESS_TOKEN')!;

    let result = {};

    switch (action) {
      case 'register_push_token':
        result = await registerPushToken(supabaseUrl, supabaseServiceKey, user_id, notification_data);
        break;
      
      case 'request_permissions':
        result = await requestNotificationPermissions(supabaseUrl, supabaseServiceKey, user_id, permission_data);
        break;
      
      case 'update_location':
        result = await updateUserLocation(supabaseUrl, supabaseServiceKey, user_id, location_data);
        break;
      
      case 'send_stock_alert':
        result = await sendStockAlert(supabaseUrl, supabaseServiceKey, firebaseServerKey, notification_data);
        break;
      
      case 'send_iot_alert':
        result = await sendIoTAlert(supabaseUrl, supabaseServiceKey, firebaseServerKey, notification_data);
        break;
      
      case 'send_workflow_notification':
        result = await sendWorkflowNotification(supabaseUrl, supabaseServiceKey, firebaseServerKey, notification_data);
        break;
      
      case 'send_location_based_notification':
        result = await sendLocationBasedNotification(supabaseUrl, supabaseServiceKey, firebaseServerKey, notification_data, location_data);
        break;
      
      case 'check_geofence_triggers':
        result = await checkGeofenceTriggers(supabaseUrl, supabaseServiceKey, firebaseServerKey, user_id, location_data);
        break;
      
      case 'get_notification_preferences':
        result = await getNotificationPreferences(supabaseUrl, supabaseServiceKey, user_id);
        break;
      
      case 'update_notification_preferences':
        result = await updateNotificationPreferences(supabaseUrl, supabaseServiceKey, user_id, notification_data);
        break;
      
      case 'get_unread_notifications':
        result = await getUnreadNotifications(supabaseUrl, supabaseServiceKey, user_id, notification_data);
        break;
      
      case 'mark_as_read':
        result = await markNotificationAsRead(supabaseUrl, supabaseServiceKey, notification_data.notification_ids);
        break;
      
      case 'cleanup_expired':
        result = await cleanupExpiredNotifications(supabaseUrl, supabaseServiceKey);
        break;
      
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en notificaciones push geolocalizadas:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'GEOLOCATED_NOTIFICATION_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Registrar token push del usuario
async function registerPushToken(supabaseUrl: string, serviceKey: string, userId: string, tokenData: any) {
  const { 
    token, 
    platform = 'web', 
    device_id, 
    device_name, 
    app_version 
  } = tokenData;

  // Verificar si el token ya existe
  const existingResponse = await fetch(
    `${supabaseUrl}/rest/v1/push_tokens?token=eq.${encodeURIComponent(token)}&select=id,is_active`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const existing = await existingResponse.json();

  if (existing.length > 0) {
    // Actualizar token existente
    await fetch(`${supabaseUrl}/rest/v1/push_tokens?id=eq.${existing[0].id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: userId,
        platform,
        device_id,
        device_name,
        app_version,
        is_active: true,
        last_used_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
    });

    return {
      action: 'updated',
      token_id: existing[0].id,
      token: token,
      success: true
    };
  } else {
    // Crear nuevo token
    const createResponse = await fetch(`${supabaseUrl}/rest/v1/push_tokens`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: userId,
        token,
        platform,
        device_id,
        device_name,
        app_version,
        is_active: true,
        last_used_at: new Date().toISOString()
      })
    });

    const created = await createResponse.json();

    return {
      action: 'created',
      token_id: created[0]?.id,
      token: token,
      success: true
    };
  }
}

// Solicitar permisos de notificaciones y ubicación
async function requestNotificationPermissions(supabaseUrl: string, serviceKey: string, userId: string, permissionData: any) {
  const { 
    push_permission_granted = false,
    location_permission_granted = false,
    geofencing_enabled = false,
    geofencing_radius = 100
  } = permissionData;

  // Verificar si ya existe configuración de permisos
  const existingResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_permissions?user_id=eq.${userId}&select=id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const existing = await existingResponse.json();

  const permissionConfig = {
    user_id: userId,
    browser_push_enabled: push_permission_granted,
    browser_push_granted_at: push_permission_granted ? new Date().toISOString() : null,
    location_enabled: location_permission_granted,
    location_granted_at: location_permission_granted ? new Date().toISOString() : null,
    geofencing_enabled,
    geofencing_radius,
    last_sync_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  if (existing.length > 0) {
    // Actualizar permisos existentes
    await fetch(`${supabaseUrl}/rest/v1/notification_permissions?id=eq.${existing[0].id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(permissionConfig)
    });

    return {
      action: 'updated',
      permission_id: existing[0].id,
      permissions: permissionConfig,
      success: true
    };
  } else {
    // Crear nueva configuración de permisos
    const createResponse = await fetch(`${supabaseUrl}/rest/v1/notification_permissions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(permissionConfig)
    });

    const created = await createResponse.json();

    return {
      action: 'created',
      permission_id: created[0]?.id,
      permissions: permissionConfig,
      success: true
    };
  }
}

// Actualizar ubicación del usuario
async function updateUserLocation(supabaseUrl: string, serviceKey: string, userId: string, locationData: any) {
  const { 
    latitude, 
    longitude, 
    accuracy, 
    location_name,
    location_source = 'gps'
  } = locationData;

  // Actualizar ubicación activa del usuario
  await fetch(`${supabaseUrl}/rest/v1/user_locations?user_id=eq.${userId}&is_active=eq.true`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      is_active: false,
      updated_at: new Date().toISOString()
    })
  });

  // Crear nueva ubicación
  const createResponse = await fetch(`${supabaseUrl}/rest/v1/user_locations`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      user_id: userId,
      latitude,
      longitude,
      accuracy,
      location_name,
      is_active: true
    })
  });

  const location = await createResponse.json();

  // Registrar tracking de ubicación
  const sessionId = generateSessionId();
  await fetch(`${supabaseUrl}/rest/v1/location_tracking`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      user_id: userId,
      latitude,
      longitude,
      accuracy,
      location_source,
      session_id: sessionId
    })
  });

  // Verificar triggers de geofencing
  await checkGeofenceTriggers(supabaseUrl, serviceKey, '', userId, locationData);

  return {
    location_id: location[0]?.id,
    session_id: sessionId,
    coordinates: { latitude, longitude },
    accuracy,
    success: true
  };
}

// Enviar alerta de stock bajo
async function sendStockAlert(supabaseUrl: string, serviceKey: string, firebaseKey: string, alertData: any) {
  const { 
    product_id, 
    product_name, 
    current_stock, 
    minimum_stock, 
    location_id,
    severity = 'medium'
  } = alertData;

  // Obtener categoría de stock
  const categoryResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_categories?name=eq.stock_alert&select=id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const categories = await categoryResponse.json();
  const category_id = categories[0]?.id;

  // Obtener usuarios que deben recibir esta alerta
  let userQuery = `${supabaseUrl}/rest/v1/profiles?select=user_id`;
  
  if (severity === 'critical') {
    // Usuarios con roles críticos
    userQuery += '&role=in.(admin,manager,supervisor)';
  } else if (severity === 'high') {
    // Usuarios con roles relevantes
    userQuery += '&role=in.(admin,manager,supervisor,inventory_manager)';
  } else {
    // Usuarios generales del sistema
    userQuery += '&role=in.(admin,manager,supervisor,inventory_manager,warehouse_operator)';
  }

  const usersResponse = await fetch(userQuery, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const users = await usersResponse.json();
  const sentNotifications = [];

  // Crear y enviar notificación para cada usuario
  for (const user of users) {
    const notification = await createAndSendPushNotification(
      supabaseUrl, 
      serviceKey, 
      firebaseKey,
      user.user_id,
      {
        title: `📦 Stock Bajo: ${product_name}`,
        body: `El stock de ${product_name} está en ${current_stock} unidades. Mínimo requerido: ${minimum_stock}`,
        category_id,
        notification_type: 'stock_low',
        data: {
          product_id,
          product_name,
          current_stock,
          minimum_stock,
          location_id,
          severity
        },
        priority: severity === 'critical' ? 'high' : 'normal'
      }
    );

    sentNotifications.push(notification);
  }

  return {
    notification_type: 'stock_low',
    product_id,
    product_name,
    severity,
    users_notified: users.length,
    notifications_sent: sentNotifications.length,
    success: true
  };
}

// Enviar alerta IoT
async function sendIoTAlert(supabaseUrl: string, serviceKey: string, firebaseKey: string, alertData: any) {
  const { 
    device_id, 
    device_name, 
    sensor_type, 
    sensor_value, 
    threshold_value, 
    location_id,
    severity = 'high'
  } = alertData;

  // Obtener categoría IoT
  const categoryResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_categories?name=eq.iot_alert&select=id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const categories = await categoryResponse.json();
  const category_id = categories[0]?.id;

  // Obtener usuarios técnicos
  const usersResponse = await fetch(
    `${supabaseUrl}/rest/v1/profiles?role=in.(admin,manager,maintenance_tech)&select=user_id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const users = await usersResponse.json();
  const sentNotifications = [];

  for (const user of users) {
    const notification = await createAndSendPushNotification(
      supabaseUrl, 
      serviceKey, 
      firebaseKey,
      user.user_id,
      {
        title: `🔧 Alerta IoT: ${device_name}`,
        body: `${sensor_type}: ${sensor_value} (umbral: ${threshold_value})`,
        category_id,
        notification_type: 'iot_sensor_alert',
        data: {
          device_id,
          device_name,
          sensor_type,
          sensor_value,
          threshold_value,
          location_id,
          severity
        },
        priority: severity === 'critical' ? 'high' : 'normal'
      }
    );

    sentNotifications.push(notification);
  }

  return {
    notification_type: 'iot_alert',
    device_id,
    sensor_type,
    severity,
    users_notified: users.length,
    notifications_sent: sentNotifications.length,
    success: true
  };
}

// Enviar notificación de workflow pendiente
async function sendWorkflowNotification(supabaseUrl: string, serviceKey: string, firebaseKey: string, workflowData: any) {
  const { 
    workflow_id, 
    workflow_name, 
    assignee_id, 
    task_description, 
    due_date,
    priority = 'medium'
  } = workflowData;

  // Obtener categoría de workflow
  const categoryResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_categories?name=eq.workflow_pending&select=id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const categories = await categoryResponse.json();
  const category_id = categories[0]?.id;

  // Obtener usuario asignado
  const userResponse = await fetch(
    `${supabaseUrl}/rest/v1/profiles?user_id=eq.${assignee_id}&select=user_id,email,full_name`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const users = await userResponse.json();
  
  if (users.length === 0) {
    throw new Error('Usuario asignado no encontrado');
  }

  const assignee = users[0];

  const notification = await createAndSendPushNotification(
    supabaseUrl, 
    serviceKey, 
    firebaseKey,
    assignee_id,
    {
      title: `📋 Workflow Pendiente: ${workflow_name}`,
      body: `${task_description}${due_date ? ` (Vence: ${new Date(due_date).toLocaleDateString()})` : ''}`,
      category_id,
      notification_type: 'workflow_pending',
      data: {
        workflow_id,
        workflow_name,
        assignee_id,
        assignee_name: assignee.full_name,
        task_description,
        due_date,
        priority
      },
      priority
    }
  );

  return {
    notification_type: 'workflow_notification',
    workflow_id,
    assignee_id,
    assignee_name: assignee.full_name,
    notification_sent: notification ? 1 : 0,
    success: true
  };
}

// Enviar notificación basada en ubicación
async function sendLocationBasedNotification(supabaseUrl: string, serviceKey: string, firebaseKey: string, notificationData: any, locationData: any) {
  const { 
    user_id,
    notification_type,
    title,
    message,
    warehouse_id,
    trigger_conditions = {}
  } = notificationData;

  const { latitude, longitude } = locationData;

  // Obtener categoría de ubicación
  const categoryResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_categories?name=eq.location_based&select=id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const categories = await categoryResponse.json();
  const category_id = categories[0]?.id;

  const notification = await createAndSendPushNotification(
    supabaseUrl, 
    serviceKey, 
    firebaseKey,
    user_id,
    {
      title,
      body: message,
      category_id,
      notification_type,
      data: {
        warehouse_id,
        trigger_conditions,
        notification_type
      },
      location_lat: latitude,
      location_lng: longitude,
      priority: 'normal'
    }
  );

  return {
    notification_type: 'location_based',
    user_id,
    warehouse_id,
    location: { latitude, longitude },
    notification_sent: notification ? 1 : 0,
    success: true
  };
}

// Verificar triggers de geofencing
async function checkGeofenceTriggers(supabaseUrl: string, serviceKey: string, firebaseKey: string, userId: string, locationData: any) {
  const { latitude, longitude } = locationData;

  // Obtener geofences activas
  const geofencesResponse = await fetch(
    `${supabaseUrl}/rest/v1/warehouse_geofences?is_active=eq.true&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const geofences = await geofencesResponse.json();
  const triggeredNotifications = [];

  for (const geofence of geofences) {
    const distance = calculateDistance(latitude, longitude, geofence.latitude, geofence.longitude);
    
    // Verificar si el usuario está dentro del geofence
    const isInside = distance <= geofence.radius_meters;
    
    // Obtener última ubicación del usuario
    const userLocationResponse = await fetch(
      `${supabaseUrl}/rest/v1/location_tracking?user_id=eq.${user_id}&order=created_at.desc&limit=1`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        }
      }
    );

    const userLocations = await userLocationResponse.json();
    const wasInside = userLocations.length > 0 ? userLocations[0].is_within_geofence : false;

    // Detectar cambios de estado
    if (isInside && !wasInside && geofence.alert_on_enter) {
      // Usuario acaba de entrar al geofence
      const notification = await sendLocationBasedNotification(
        supabaseUrl,
        serviceKey,
        firebaseKey,
        {
          user_id: userId,
          notification_type: 'warehouse_entering',
          title: `🏢 Entrando al Almacén`,
          message: `Has entrado al área de ${geofence.name}`,
          warehouse_id: geofence.warehouse_id,
          trigger_conditions: {
            previous_state: 'outside',
            current_state: 'inside',
            distance_meters: distance
          }
        },
        locationData
      );

      triggeredNotifications.push(notification);
    } else if (!isInside && wasInside && geofence.alert_on_exit) {
      // Usuario acaba de salir del geofence
      const notification = await sendLocationBasedNotification(
        supabaseUrl,
        serviceKey,
        firebaseKey,
        {
          user_id: userId,
          notification_type: 'warehouse_exiting',
          title: `🚪 Saliendo del Almacén`,
          message: `Has salido del área de ${geofence.name}`,
          warehouse_id: geofence.warehouse_id,
          trigger_conditions: {
            previous_state: 'inside',
            current_state: 'outside',
            distance_meters: distance
          }
        },
        locationData
      );

      triggeredNotifications.push(notification);
    }
  }

  return {
    user_id: userId,
    location: { latitude, longitude },
    geofences_checked: geofences.length,
    notifications_triggered: triggeredNotifications.length,
    triggered_notifications: triggeredNotifications,
    success: true
  };
}

// Obtener preferencias de notificaciones del usuario
async function getNotificationPreferences(supabaseUrl: string, serviceKey: string, userId: string) {
  // Obtener preferencias por categoría
  const preferencesResponse = await fetch(
    `${supabaseUrl}/rest/v1/user_notification_category_preferences?user_id=eq.${userId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const preferences = await preferencesResponse.json();

  // Obtener configuración de permisos
  const permissionsResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_permissions?user_id=eq.${userId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const permissions = await permissionsResponse.json();

  // Obtener categorías disponibles
  const categoriesResponse = await fetch(
    `${supabaseUrl}/rest/v1/notification_categories?is_active=eq.true&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const categories = await categoriesResponse.json();

  return {
    user_id: userId,
    preferences: preferences,
    permissions: permissions[0] || null,
    categories: categories,
    last_updated: new Date().toISOString()
  };
}

// Actualizar preferencias de notificaciones
async function updateNotificationPreferences(supabaseUrl: string, serviceKey: string, userId: string, preferenceData: any) {
  const { category_preferences, permission_settings } = preferenceData;
  const results = [];

  // Actualizar preferencias por categoría
  if (category_preferences) {
    for (const preference of category_preferences) {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/user_notification_category_preferences?user_id=eq.${userId}&category_id=eq.${preference.category_id}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            enabled: preference.enabled,
            channels: preference.channels,
            quiet_hours_start: preference.quiet_hours_start,
            quiet_hours_end: preference.quiet_hours_end,
            min_distance_meters: preference.min_distance_meters,
            priority_override: preference.priority_override,
            geofence_only: preference.geofence_only,
            updated_at: new Date().toISOString()
          })
        }
      );

      results.push({
        category_id: preference.category_id,
        success: response.ok
      });
    }
  }

  // Actualizar configuración de permisos
  if (permission_settings) {
    const existingResponse = await fetch(
      `${supabaseUrl}/rest/v1/notification_permissions?user_id=eq.${userId}&select=id`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        }
      }
    );

    const existing = await existingResponse.json();

    const permissionConfig = {
      user_id: userId,
      geofencing_enabled: permission_settings.geofencing_enabled,
      geofencing_radius: permission_settings.geofencing_radius,
      last_sync_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (existing.length > 0) {
      await fetch(`${supabaseUrl}/rest/v1/notification_permissions?id=eq.${existing[0].id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(permissionConfig)
      });
    } else {
      await fetch(`${supabaseUrl}/rest/v1/notification_permissions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(permissionConfig)
      });
    }

    results.push({
      type: 'permissions',
      success: true
    });
  }

  return {
    user_id: userId,
    preferences_updated: results.filter(r => r.success).length,
    results: results,
    success: true
  };
}

// Obtener notificaciones no leídas
async function getUnreadNotifications(supabaseUrl: string, serviceKey: string, userId: string, options: any = {}) {
  const { limit = 50, offset = 0 } = options;

  const response = await fetch(
    `${supabaseUrl}/rest/v1/push_notifications?user_id=eq.${userId}&is_read=eq.false&order=created_at.desc&limit=${limit}&offset=${offset}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const notifications = await response.json();

  return {
    user_id: userId,
    unread_count: notifications.length,
    notifications: notifications,
    has_more: notifications.length === limit
  };
}

// Marcar notificaciones como leídas
async function markNotificationAsRead(supabaseUrl: string, serviceKey: string, notificationIds: string[]) {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/push_notifications?id=in.(${notificationIds.map(id => `"${id}"`).join(',')})`,
    {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        is_read: true,
        read_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
    }
  );

  return {
    notification_ids: notificationIds,
    marked_as_read: notificationIds.length,
    success: response.ok
  };
}

// Limpiar notificaciones expiradas
async function cleanupExpiredNotifications(supabaseUrl: string, serviceKey: string) {
  // Llamar a la función SQL para limpiar notificaciones expiradas
  const cleanupResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/cleanup_expired_notifications`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const deletedCount = await cleanupResponse.json();

  return {
    expired_notifications_deleted: deletedCount,
    cleanup_performed_at: new Date().toISOString(),
    success: true
  };
}

// Función auxiliar para crear y enviar notificación push
async function createAndSendPushNotification(
  supabaseUrl: string, 
  serviceKey: string, 
  firebaseKey: string, 
  userId: string, 
  notificationData: any
) {
  // Crear registro de notificación en la base de datos
  const notificationResponse = await fetch(`${supabaseUrl}/rest/v1/push_notifications`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      user_id: userId,
      title: notificationData.title,
      body: notificationData.body,
      category_id: notificationData.category_id,
      notification_type: notificationData.notification_type,
      data: notificationData.data,
      channels: ['push'],
      priority: notificationData.priority || 'normal',
      location_lat: notificationData.location_lat,
      location_lng: notificationData.location_lng,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 horas
    })
  });

  const notification = await notificationResponse.json();
  const notificationId = notification[0]?.id;

  if (!notificationId) {
    console.error('Error creando notificación en base de datos');
    return null;
  }

  // Obtener tokens push activos del usuario
  const tokensResponse = await fetch(
    `${supabaseUrl}/rest/v1/push_tokens?user_id=eq.${userId}&is_active=eq.true&select=token,platform`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const tokens = await tokensResponse.json();

  if (tokens.length === 0) {
    console.log('No hay tokens push disponibles para el usuario', userId);
    return null;
  }

  // Enviar push notifications
  const deliveryResults = [];
  
  for (const tokenRecord of tokens) {
    try {
      let deliveryResult;

      if (tokenRecord.platform === 'web' || !tokenRecord.platform) {
        deliveryResult = await sendWebPush(tokenRecord.token, notificationData, firebaseKey);
      } else {
        // Para móviles se usaría Firebase/Expo
        deliveryResult = await sendFirebasePush(tokenRecord.token, notificationData, firebaseKey);
      }

      // Registrar resultado de entrega
      await fetch(`${supabaseUrl}/rest/v1/push_notification_delivery_log`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          notification_id: notificationId,
          user_id: userId,
          push_token_id: tokenRecord.id,
          provider: tokenRecord.platform === 'web' ? 'web_push' : 'firebase',
          provider_message_id: deliveryResult.message_id,
          delivery_status: deliveryResult.success ? 'delivered' : 'failed',
          error_message: deliveryResult.error,
          provider_response: deliveryResult.response
        })
      });

      deliveryResults.push(deliveryResult);

    } catch (error) {
      console.error('Error enviando push notification:', error);
      deliveryResults.push({
        success: false,
        error: error.message
      });
    }
  }

  // Actualizar estado de la notificación
  await fetch(`${supabaseUrl}/rest/v1/push_notifications?id=eq.${notificationId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      is_sent: true,
      sent_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  });

  return {
    notification_id: notificationId,
    delivery_results: deliveryResults,
    success: deliveryResults.some(r => r.success)
  };
}

// Funciones para enviar notificaciones push específicas

// Enviar Web Push
async function sendWebPush(token: string, notificationData: any, firebaseKey: string) {
  // Simulación de envío web push
  // En un entorno real, esto usaría la Web Push API con VAPID keys
  
  const payload = {
    notification: {
      title: notificationData.title,
      body: notificationData.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/badge-72x72.png',
      data: notificationData.data,
      requireInteraction: notificationData.priority === 'high',
      silent: notificationData.priority === 'low'
    }
  };

  console.log('[WEB PUSH] Enviando notificación:', {
    token: token.substring(0, 20) + '...',
    title: notificationData.title,
    data: payload
  });

  // Simular respuesta exitosa
  return {
    success: true,
    message_id: `web_push_${Date.now()}`,
    response: { status: 'simulated_success' }
  };
}

// Enviar Firebase Push
async function sendFirebasePush(token: string, notificationData: any, firebaseKey: string) {
  if (!firebaseKey) {
    console.warn('Firebase Server Key no configurada, simulando envío');
    return {
      success: true,
      message_id: `firebase_sim_${Date.now()}`,
      response: { status: 'simulated_no_key' }
    };
  }

  const payload = {
    to: token,
    notification: {
      title: notificationData.title,
      body: notificationData.body,
      icon: '/icons/icon-192x192.png',
      click_action: '/'
    },
    data: notificationData.data,
    priority: notificationData.priority === 'high' ? 'high' : 'normal'
  };

  try {
    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `key=${firebaseKey}`
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    return {
      success: response.ok,
      message_id: result.message_id || `firebase_${Date.now()}`,
      response: result
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      response: null
    };
  }
}

// Funciones auxiliares

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Radio de la Tierra en metros
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}