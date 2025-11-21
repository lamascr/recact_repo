import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

// Alert configurations
const alertConfigs = [
  {
    id: 'critical-sentiment',
    name: 'Sentimiento Crítico',
    enabled: true,
    cooldown: 30,
    conditions: [
      {
        type: 'sentiment_threshold',
        operator: 'lt',
        value: -0.8,
        timeframe: 60
      }
    ],
    actions: [
      {
        type: 'email',
        target: 'admin@company.com',
        template: 'critical-sentiment'
      }
    ]
  },
  {
    id: 'high-volume-negative',
    name: 'Volumen Alto de Feedback Negativo',
    enabled: true,
    cooldown: 60,
    conditions: [
      {
        type: 'volume_spike',
        operator: 'gt',
        value: 10,
        timeframe: 30
      }
    ],
    actions: [
      {
        type: 'email',
        target: 'support@company.com',
        template: 'volume-alert'
      }
    ]
  },
  {
    id: 'emotion-crisis',
    name: 'Crisis Emocional',
    enabled: true,
    cooldown: 45,
    conditions: [
      {
        type: 'emotion_change',
        operator: 'eq',
        value: 'anger'
      }
    ],
    actions: [
      {
        type: 'webhook',
        target: 'https://hooks.slack.com/services/...'
      }
    ]
  }
]

// Store active alerts and cooldowns
const activeAlerts = new Map()
const alertCooldowns = new Map()

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)
    const path = url.pathname

    if (req.method === 'POST') {
      if (path.includes('/evaluate')) {
        return await handleEvaluateAlert(req)
      } else if (path.includes('/create')) {
        return await handleCreateAlert(req)
      }
    } else if (req.method === 'GET') {
      if (path.includes('/active')) {
        return await handleGetActiveAlerts(req)
      } else if (path.includes('/configs')) {
        return await handleGetConfigs(req)
      } else if (path.includes('/history')) {
        return await handleGetHistory(req)
      }
    } else if (req.method === 'PATCH') {
      if (path.includes('/acknowledge')) {
        return await handleAcknowledgeAlert(req)
      } else if (path.includes('/resolve')) {
        return await handleResolveAlert(req)
      }
    }

    return new Response(JSON.stringify({
      error: { code: 'NOT_FOUND', message: 'Endpoint not found' }
    }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Alert manager error:', error)
    return new Response(JSON.stringify({
      error: {
        code: 'ALERT_MANAGER_ERROR',
        message: error.message || 'Alert manager error'
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

// Handle alert evaluation
async function handleEvaluateAlert(req: Request): Promise<Response> {
  const { sentimentResult, feedback } = await req.json()

  if (!sentimentResult || !feedback) {
    return new Response(JSON.stringify({
      error: { code: 'INVALID_INPUT', message: 'sentimentResult and feedback are required' }
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  const triggeredAlerts = []

  for (const config of alertConfigs) {
    if (!config.enabled) continue
    
    // Check cooldown
    if (isInCooldown(config.id)) continue
    
    // Evaluate conditions
    if (await evaluateConditions(config.conditions, sentimentResult, feedback)) {
      const alert = createAlert(config, sentimentResult, feedback)
      triggeredAlerts.push(alert)
      
      // Set cooldown
      alertCooldowns.set(config.id, Date.now() + (config.cooldown * 60 * 1000))
      
      // Execute actions
      await executeActions(config.actions, alert)
    }
  }

  return new Response(JSON.stringify({ data: triggeredAlerts }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle getting active alerts
async function handleGetActiveAlerts(req: Request): Promise<Response> {
  const activeAlertsList = Array.from(activeAlerts.values())
    .filter(alert => alert.status === 'active')

  return new Response(JSON.stringify({ data: activeAlertsList }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle getting alert configurations
async function handleGetConfigs(req: Request): Promise<Response> {
  return new Response(JSON.stringify({ data: alertConfigs }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle getting alert history
async function handleGetHistory(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const limit = parseInt(url.searchParams.get('limit') || '100')
  
  // In a real implementation, this would fetch from a database
  const history = Array.from(activeAlerts.values())
    .sort((a, b) => new Date(b.triggeredAt).getTime() - new Date(a.triggeredAt).getTime())
    .slice(0, limit)

  return new Response(JSON.stringify({ data: history }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle alert acknowledgment
async function handleAcknowledgeAlert(req: Request): Promise<Response> {
  const { alertId } = await req.json()
  
  if (!alertId) {
    return new Response(JSON.stringify({
      error: { code: 'INVALID_INPUT', message: 'alertId is required' }
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  const alert = activeAlerts.get(alertId)
  if (alert) {
    alert.status = 'acknowledged'
    return new Response(JSON.stringify({ data: alert }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  return new Response(JSON.stringify({
    error: { code: 'ALERT_NOT_FOUND', message: 'Alert not found' }
  }), {
    status: 404,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle alert resolution
async function handleResolveAlert(req: Request): Promise<Response> {
  const { alertId } = await req.json()
  
  if (!alertId) {
    return new Response(JSON.stringify({
      error: { code: 'INVALID_INPUT', message: 'alertId is required' }
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  const alert = activeAlerts.get(alertId)
  if (alert) {
    alert.status = 'resolved'
    activeAlerts.delete(alertId)
    return new Response(JSON.stringify({ data: alert }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  return new Response(JSON.stringify({
    error: { code: 'ALERT_NOT_FOUND', message: 'Alert not found' }
  }), {
    status: 404,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle creating new alert
async function handleCreateAlert(req: Request): Promise<Response> {
  const { configId, sentimentResult, feedback } = await req.json()
  
  const config = alertConfigs.find(c => c.id === configId)
  if (!config) {
    return new Response(JSON.stringify({
      error: { code: 'CONFIG_NOT_FOUND', message: 'Alert configuration not found' }
    }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  const alert = createAlert(config, sentimentResult, feedback)
  activeAlerts.set(alert.id, alert)
  
  await executeActions(config.actions, alert)

  return new Response(JSON.stringify({ data: alert }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Helper functions
function isInCooldown(configId: string): boolean {
  const cooldownUntil = alertCooldowns.get(configId)
  if (!cooldownUntil) return false
  
  return Date.now() < cooldownUntil
}

async function evaluateConditions(conditions: any[], result: any, feedback: any): Promise<boolean> {
  for (const condition of conditions) {
    if (!await evaluateCondition(condition, result, feedback)) {
      return false
    }
  }
  return true
}

async function evaluateCondition(condition: any, result: any, feedback: any): Promise<boolean> {
  let actualValue: any
  
  switch (condition.type) {
    case 'sentiment_threshold':
      actualValue = result.sentiment
      break
    case 'emotion_change':
      actualValue = result.emotion
      break
    case 'urgency_alert':
      actualValue = result.urgency
      break
    default:
      return false
  }
  
  return compareValues(actualValue, condition.operator, condition.value)
}

function compareValues(actual: any, operator: string, expected: any): boolean {
  switch (operator) {
    case 'lt':
      return actual < expected
    case 'gt':
      return actual > expected
    case 'eq':
      return actual === expected
    case 'contains':
      return String(actual).toLowerCase().includes(String(expected).toLowerCase())
    default:
      return false
  }
}

function createAlert(config: any, result: any, feedback: any) {
  const alert = {
    id: crypto.randomUUID(),
    configId: config.id,
    triggeredAt: new Date().toISOString(),
    status: 'active',
    severity: determineSeverity(result),
    message: generateAlertMessage(config, result, feedback),
    data: {
      sentiment: result.sentiment,
      emotion: result.emotion,
      confidence: result.confidence,
      urgency: result.urgency,
      feedbackText: feedback.text.substring(0, 200) + '...'
    },
    feedbackIds: [feedback.id]
  }
  
  return alert
}

function determineSeverity(result: any): string {
  if (result.urgency === 'critical') return 'critical'
  if (result.sentiment < -0.7) return 'high'
  if (result.sentiment < -0.5) return 'medium'
  return 'low'
}

function generateAlertMessage(config: any, result: any, feedback: any): string {
  const emotionText = {
    joy: 'alegría', sadness: 'tristeza', anger: 'ira', fear: 'miedo',
    disgust: 'disgusto', surprise: 'sorpresa', neutral: 'neutral'
  }[result.emotion]

  switch (config.id) {
    case 'critical-sentiment':
      return `Feedback crítico: Sentimiento ${result.sentiment}, Emoción: ${emotionText}`
    case 'high-volume-negative':
      return `Alto volumen de feedback negativo: ${result.sentiment} de sentimiento`
    case 'emotion-crisis':
      return `Crisis emocional: ${emotionText} con confianza ${(result.confidence * 100).toFixed(1)}%`
    default:
      return `Alerta de ${config.name}: ${result.emotion} (${result.sentiment})`
  }
}

async function executeActions(actions: any[], alert: any): Promise<void> {
  for (const action of actions) {
    try {
      await executeAction(action, alert)
    } catch (error) {
      console.error(`Error executing action ${action.type}:`, error)
    }
  }
}

async function executeAction(action: any, alert: any): Promise<void> {
  switch (action.type) {
    case 'email':
      await sendEmail(action.target, alert, action.template)
      break
    case 'webhook':
      await sendWebhook(action.target, alert)
      break
    case 'slack':
      await sendSlackMessage(action.target, alert)
      break
    case 'teams':
      await sendTeamsMessage(action.target, alert)
      break
  }
}

async function sendEmail(to: string, alert: any, template?: string): Promise<void> {
  console.log(`Sending email to ${to}:`, {
    subject: `🚨 Alerta de Sentimientos - ${alert.severity.toUpperCase()}`,
    body: generateEmailBody(alert),
    template: template || 'default'
  })
}

async function sendWebhook(url: string, alert: any): Promise<void> {
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        alertId: alert.id,
        severity: alert.severity,
        message: alert.message,
        data: alert.data,
        timestamp: alert.triggeredAt
      })
    })
  } catch (error) {
    console.error('Error sending webhook:', error)
  }
}

async function sendSlackMessage(channel: string, alert: any): Promise<void> {
  const severityEmoji = { low: '🟡', medium: '🟠', high: '🔴', critical: '🚨' }
  
  const message = {
    channel,
    text: `${severityEmoji[alert.severity]} ${alert.message}`,
    attachments: [{
      color: getSlackColor(alert.severity),
      fields: [
        { title: 'Severity', value: alert.severity.toUpperCase(), short: true },
        { title: 'Confidence', value: `${(alert.data.confidence * 100).toFixed(1)}%`, short: true }
      ],
      footer: 'Sistema de Análisis de Sentimientos',
      ts: Math.floor(new Date(alert.triggeredAt).getTime() / 1000)
    }]
  }
  
  console.log('Sending Slack message:', message)
}

async function sendTeamsMessage(webhook: string, alert: any): Promise<void> {
  const teamsMessage = {
    '@type': 'MessageCard',
    '@context': 'http://schema.org/extensions',
    summary: `Alerta de Sentimientos - ${alert.severity}`,
    themeColor: getTeamsColor(alert.severity),
    sections: [{
      activityTitle: `${getSeverityEmoji(alert.severity)} ${alert.message}`,
      facts: [
        { name: 'Severidad', value: alert.severity.toUpperCase() },
        { name: 'Sentimiento', value: alert.data.sentiment.toString() },
        { name: 'Emoción', value: alert.data.emotion }
      ],
      markdown: true
    }]
  }
  
  console.log('Sending Teams message:', teamsMessage)
}

function generateEmailBody(alert: any): string {
  return `
    <h2>🚨 Alerta de Análisis de Sentimientos</h2>
    <p><strong>Severidad:</strong> ${alert.severity.toUpperCase()}</p>
    <p><strong>Mensaje:</strong> ${alert.message}</p>
    <hr>
    <h3>Detalles del Análisis:</h3>
    <ul>
      <li><strong>Sentimiento:</strong> ${alert.data.sentiment}</li>
      <li><strong>Emoción:</strong> ${alert.data.emotion}</li>
      <li><strong>Confianza:</strong> ${(alert.data.confidence * 100).toFixed(1)}%</li>
      <li><strong>Urgencia:</strong> ${alert.data.urgency}</li>
    </ul>
    <h3>Feedback:</h3>
    <p>${alert.data.feedbackText}</p>
  `
}

function getSlackColor(severity: string): string {
  const colors = { low: 'warning', medium: 'danger', high: 'danger', critical: 'danger' }
  return colors[severity]
}

function getTeamsColor(severity: string): string {
  const colors = { low: 'FFA500', medium: 'FF6600', high: 'FF0000', critical: '8B0000' }
  return colors[severity]
}

function getSeverityEmoji(severity: string): string {
  const emojis = { low: '🟡', medium: '🟠', high: '🔴', critical: '🚨' }
  return emojis[severity]
}