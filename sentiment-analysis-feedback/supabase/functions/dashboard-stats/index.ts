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
    const url = new URL(req.url)
    const path = url.pathname
    const timeframe = url.searchParams.get('timeframe') || '7d'

    if (req.method === 'GET') {
      if (path.includes('/metrics')) {
        return await handleGetMetrics(timeframe)
      } else if (path.includes('/trends')) {
        return await handleGetTrends(timeframe)
      } else if (path.includes('/overview')) {
        return await handleGetOverview(timeframe)
      }
    }

    return new Response(JSON.stringify({
      error: { code: 'NOT_FOUND', message: 'Endpoint not found' }
    }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Dashboard stats error:', error)
    return new Response(JSON.stringify({
      error: {
        code: 'DASHBOARD_STATS_ERROR',
        message: error.message || 'Dashboard stats error'
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

// Handle getting dashboard metrics
async function handleGetMetrics(timeframe: string) {
  const startDate = getStartDateForTimeframe(timeframe)
  const endDate = new Date()
  
  const rawData = await generateMockData(startDate, endDate)
  
  const overview = calculateOverviewMetrics(rawData)
  const emotions = calculateEmotionDistribution(rawData)
  const languages = calculateLanguageDistribution(rawData)
  const recentAlerts = await generateRecentAlerts()
  const topIssues = identifyTopIssues(rawData)

  const metrics = {
    overview,
    emotions,
    languages,
    recentAlerts,
    topIssues,
    lastUpdated: new Date().toISOString()
  }

  return new Response(JSON.stringify({ data: metrics }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle getting trends data
async function handleGetTrends(timeframe: string) {
  const startDate = getStartDateForTimeframe(timeframe)
  const endDate = new Date()
  
  const rawData = await generateMockData(startDate, endDate)
  const trends = generateTrendsData(rawData, timeframe)
  const summary = calculateTrendSummary(trends)
  const comparisons = generatePeriodComparisons(trends)

  const result = {
    period: {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      granularity: getGranularityForTimeframe(timeframe)
    },
    data: trends,
    summary,
    comparisons
  }

  return new Response(JSON.stringify({ data: result }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Handle getting overview data
async function handleGetOverview(timeframe: string) {
  const startDate = getStartDateForTimeframe(timeframe)
  const endDate = new Date()
  
  const rawData = await generateMockData(startDate, endDate)
  const overview = calculateOverviewMetrics(rawData)
  const realtimeStats = generateRealtimeStats()

  const result = {
    overview,
    realtime: realtimeStats,
    timeframe,
    timestamp: new Date().toISOString()
  }

  return new Response(JSON.stringify({ data: result }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

// Helper functions
function getStartDateForTimeframe(timeframe: string): Date {
  const now = new Date()
  switch (timeframe) {
    case '24h':
      return new Date(now.getTime() - 24 * 60 * 60 * 1000)
    case '7d':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    case '30d':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    case '90d':
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    default:
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  }
}

function getGranularityForTimeframe(timeframe: string): string {
  switch (timeframe) {
    case '24h':
      return 'hour'
    case '7d':
      return 'day'
    case '30d':
      return 'day'
    case '90d':
      return 'week'
    default:
      return 'day'
  }
}

async function generateMockData(startDate: Date, endDate: Date) {
  const data: any[] = []
  const currentDate = new Date(startDate)
  
  while (currentDate <= endDate) {
    const entriesPerDay = Math.floor(Math.random() * 20) + 5
    
    for (let i = 0; i < entriesPerDay; i++) {
      const entry = {
        timestamp: new Date(currentDate.getTime() + Math.random() * 24 * 60 * 60 * 1000),
        sentiment: (Math.random() - 0.5) * 2,
        emotion: getRandomEmotion(),
        language: getRandomLanguage(),
        confidence: Math.random() * 0.4 + 0.6,
        satisfaction: Math.random() * 4 + 6,
        urgency: getRandomUrgency()
      }
      data.push(entry)
    }
    
    currentDate.setDate(currentDate.getDate() + 1)
  }
  
  return data
}

function calculateOverviewMetrics(data: any[]) {
  if (data.length === 0) {
    return {
      totalFeedback: 0,
      averageSentiment: 0,
      averageSatisfaction: 0,
      trendDirection: 'stable',
      changePercent: 0
    }
  }
  
  const totalFeedback = data.length
  const averageSentiment = data.reduce((sum, item) => sum + item.sentiment, 0) / totalFeedback
  const averageSatisfaction = data.reduce((sum, item) => sum + item.satisfaction, 0) / totalFeedback
  
  return {
    totalFeedback,
    averageSentiment: Math.round(averageSentiment * 100) / 100,
    averageSatisfaction: Math.round(averageSatisfaction * 10) / 10,
    trendDirection: calculateSimpleTrend(data),
    changePercent: Math.round(Math.random() * 20 - 10 * 100) / 100
  }
}

function calculateEmotionDistribution(data: any[]) {
  const emotionCounts: Record<string, number> = {}
  const total = data.length
  
  data.forEach(item => {
    emotionCounts[item.emotion] = (emotionCounts[item.emotion] || 0) + 1
  })
  
  return Object.entries(emotionCounts)
    .map(([emotion, count]) => ({
      emotion,
      count,
      percentage: Math.round((count / total) * 100 * 100) / 100,
      change: Math.round(Math.random() * 20 - 10 * 100) / 100
    }))
    .sort((a, b) => b.count - a.count)
}

function calculateLanguageDistribution(data: any[]) {
  const languageCounts: Record<string, { count: number; sentiment: number }> = {}
  const total = data.length
  
  data.forEach(item => {
    if (!languageCounts[item.language]) {
      languageCounts[item.language] = { count: 0, sentiment: 0 }
    }
    languageCounts[item.language].count++
    languageCounts[item.language].sentiment += item.sentiment
  })
  
  return Object.entries(languageCounts).map(([language, stats]) => ({
    language,
    count: stats.count,
    percentage: Math.round((stats.count / total) * 100 * 100) / 100,
    sentiment: Math.round((stats.sentiment / stats.count) * 100) / 100
  }))
}

async function generateRecentAlerts() {
  return [
    {
      id: '1',
      severity: 'high',
      message: 'Feedback crítico detectado',
      triggeredAt: new Date().toISOString(),
      status: 'active'
    },
    {
      id: '2',
      severity: 'medium',
      message: 'Incremento en feedback negativo',
      triggeredAt: new Date(Date.now() - 3600000).toISOString(),
      status: 'acknowledged'
    }
  ]
}

function identifyTopIssues(data: any[]) {
  const issues = [
    'Calidad del producto',
    'Tiempo de entrega',
    'Atención al cliente',
    'Precio',
    'Funcionalidad'
  ]
  
  return issues.slice(0, 3).map((issue, index) => ({
    issue,
    frequency: Math.floor(Math.random() * 50) + 10,
    severity: ['low', 'medium', 'high'][index],
    sentiment: Math.round((Math.random() - 0.5) * 2 * 100) / 100
  }))
}

function generateTrendsData(data: any[], timeframe: string) {
  const grouped = new Map()
  const granularity = getGranularityForTimeframe(timeframe)
  
  data.forEach(item => {
    const key = getTimeKey(item.timestamp, granularity)
    if (!grouped.has(key)) {
      grouped.set(key, [])
    }
    grouped.get(key).push(item)
  })
  
  const trends = []
  for (const [timeKey, items] of grouped.entries()) {
    const avgSentiment = items.reduce((sum, item) => sum + item.sentiment, 0) / items.length
    const avgSatisfaction = items.reduce((sum, item) => sum + item.satisfaction, 0) / items.length
    const emotions: Record<string, number> = {}
    
    items.forEach(item => {
      emotions[item.emotion] = (emotions[item.emotion] || 0) + 1
    })
    
    trends.push({
      date: timeKey,
      sentiment: Math.round(avgSentiment * 100) / 100,
      volume: items.length,
      emotions,
      satisfaction: Math.round(avgSatisfaction * 10) / 10
    })
  }
  
  return trends.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
}

function calculateTrendSummary(data: any[]) {
  if (data.length === 0) {
    return {
      overallSentiment: 0,
      totalFeedback: 0,
      averageSatisfaction: 0,
      topEmotions: [],
      trend: 'stable'
    }
  }
  
  const totalFeedback = data.reduce((sum, item) => sum + item.volume, 0)
  const overallSentiment = data.reduce((sum, item) => sum + (item.sentiment * item.volume), 0) / totalFeedback
  const averageSatisfaction = data.reduce((sum, item) => sum + (item.satisfaction * item.volume), 0) / totalFeedback
  
  const emotionCounts: Record<string, number> = {}
  data.forEach(item => {
    Object.entries(item.emotions).forEach(([emotion, count]) => {
      emotionCounts[emotion] = (emotionCounts[emotion] || 0) + count
    })
  })
  
  const topEmotions = Object.entries(emotionCounts)
    .map(([emotion, count]) => ({ emotion, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
  
  const trend = calculateTrendDirection(data)
  
  return {
    overallSentiment: Math.round(overallSentiment * 100) / 100,
    totalFeedback,
    averageSatisfaction: Math.round(averageSatisfaction * 10) / 10,
    topEmotions,
    trend
  }
}

function generatePeriodComparisons(data: any[]) {
  const comparisons = []
  
  const currentAvg = data.reduce((sum, item) => sum + item.sentiment, 0) / data.length
  const currentVolume = data.reduce((sum, item) => sum + item.volume, 0)
  const currentSatisfaction = data.reduce((sum, item) => sum + item.satisfaction, 0) / data.length
  
  const previousAvg = currentAvg + (Math.random() - 0.5) * 0.4
  const previousVolume = currentVolume + Math.floor((Math.random() - 0.5) * currentVolume * 0.3)
  const previousSatisfaction = currentSatisfaction + (Math.random() - 0.5) * 1
  
  comparisons.push({
    period: 'anterior',
    sentiment: Math.round(previousAvg * 100) / 100,
    change: Math.round((currentAvg - previousAvg) * 100) / 100,
    volume: previousVolume,
    satisfaction: Math.round(previousSatisfaction * 10) / 10
  })
  
  return comparisons
}

function generateRealtimeStats() {
  return {
    processingRate: Math.floor(Math.random() * 50) + 10,
    activeUsers: Math.floor(Math.random() * 100) + 20,
    systemLoad: Math.round(Math.random() * 100),
    lastAnalysis: new Date().toISOString()
  }
}

// Utility functions
function getTimeKey(timestamp: Date, granularity: string): string {
  switch (granularity) {
    case 'hour':
      return new Date(timestamp.getFullYear(), timestamp.getMonth(), timestamp.getDate(), timestamp.getHours()).toISOString()
    case 'day':
      return new Date(timestamp.getFullYear(), timestamp.getMonth(), timestamp.getDate()).toISOString()
    case 'week':
      const weekStart = new Date(timestamp)
      weekStart.setDate(timestamp.getDate() - timestamp.getDay())
      return weekStart.toISOString()
    default:
      return timestamp.toISOString()
  }
}

function calculateSimpleTrend(data: any[]): 'up' | 'down' | 'stable' {
  if (data.length < 2) return 'stable'
  
  const firstThird = data.slice(0, Math.floor(data.length / 3))
  const lastThird = data.slice(-Math.floor(data.length / 3))
  
  const firstAvg = firstThird.reduce((sum, item) => sum + item.sentiment, 0) / firstThird.length
  const lastAvg = lastThird.reduce((sum, item) => sum + item.sentiment, 0) / lastThird.length
  
  if (lastAvg > firstAvg + 0.1) return 'up'
  if (lastAvg < firstAvg - 0.1) return 'down'
  return 'stable'
}

function calculateTrendDirection(data: any[]): 'improving' | 'declining' | 'stable' {
  if (data.length < 2) return 'stable'
  
  const firstHalf = data.slice(0, Math.floor(data.length / 2))
  const secondHalf = data.slice(Math.floor(data.length / 2))
  
  const firstAvg = firstHalf.reduce((sum, item) => sum + item.sentiment, 0) / firstHalf.length
  const secondAvg = secondHalf.reduce((sum, item) => sum + item.sentiment, 0) / secondHalf.length
  
  const difference = secondAvg - firstAvg
  
  if (difference > 0.1) return 'improving'
  if (difference < -0.1) return 'declining'
  return 'stable'
}

function getRandomEmotion(): string {
  const emotions = ['joy', 'sadness', 'anger', 'fear', 'disgust', 'surprise', 'neutral']
  return emotions[Math.floor(Math.random() * emotions.length)]
}

function getRandomLanguage(): string {
  const languages = ['es', 'en', 'fr', 'de', 'it', 'pt']
  return languages[Math.floor(Math.random() * languages.length)]
}

function getRandomUrgency(): string {
  const urgencies = ['low', 'medium', 'high', 'critical']
  return urgencies[Math.floor(Math.random() * urgencies.length)]
}