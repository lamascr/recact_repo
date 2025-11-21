export interface SentimentResult {
  sentiment: number; // -1 (negativo) a 1 (positivo)
  emotion: EmotionType;
  confidence: number; // 0 a 1
  satisfaction: number; // 1 a 10
  language: string;
  keyPhrases: string[];
  urgency: UrgencyLevel;
  processedAt: string;
  feedbackId?: string;
}

export type EmotionType = 
  | 'joy' 
  | 'sadness' 
  | 'anger' 
  | 'fear' 
  | 'disgust' 
  | 'surprise' 
  | 'neutral';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

export interface FeedbackItem {
  id: string;
  text: string;
  userId?: string;
  productId?: string;
  rating?: number;
  metadata?: Record<string, any>;
  createdAt: string;
  language?: string;
  status: FeedbackStatus;
}

export type FeedbackStatus = 'pending' | 'processed' | 'reviewed' | 'resolved';

export interface AnalysisRequest {
  text: string;
  language?: string;
  options?: AnalysisOptions;
}

export interface AnalysisOptions {
  includeKeyPhrases?: boolean;
  includeUrgency?: boolean;
  confidenceThreshold?: number;
  batchMode?: boolean;
}

export interface BatchAnalysisRequest {
  texts: string[];
  languages?: string[];
  options?: AnalysisOptions;
}

export interface SentimentTrends {
  period: TimePeriod;
  data: TrendData[];
  summary: TrendSummary;
  comparisons: PeriodComparison[];
}

export interface TimePeriod {
  startDate: string;
  endDate: string;
  granularity: 'hour' | 'day' | 'week' | 'month';
}

export interface TrendData {
  date: string;
  sentiment: number;
  volume: number;
  emotions: Record<EmotionType, number>;
  satisfaction: number;
}

export interface TrendSummary {
  overallSentiment: number;
  totalFeedback: number;
  averageSatisfaction: number;
  topEmotions: Array<{ emotion: EmotionType; count: number }>;
  trend: 'improving' | 'declining' | 'stable';
}

export interface PeriodComparison {
  period: string;
  sentiment: number;
  change: number;
  volume: number;
  satisfaction: number;
}

export interface AlertConfig {
  id: string;
  name: string;
  enabled: boolean;
  conditions: AlertCondition[];
  actions: AlertAction[];
  cooldown: number; // minutos
}

export interface AlertCondition {
  type: 'sentiment_threshold' | 'volume_spike' | 'emotion_change' | 'keyword_alert';
  operator: 'lt' | 'gt' | 'eq' | 'contains';
  value: number | string;
  timeframe?: number; // minutos
}

export interface AlertAction {
  type: 'email' | 'webhook' | 'slack' | 'teams';
  target: string;
  template?: string;
}

export interface Alert {
  id: string;
  configId: string;
  triggeredAt: string;
  status: 'active' | 'acknowledged' | 'resolved';
  severity: UrgencyLevel;
  message: string;
  data: Record<string, any>;
  feedbackIds: string[];
}

export interface LanguageConfig {
  code: string;
  name: string;
  nativeName: string;
  sentimentModel: string;
  confidence: number;
  enabled: boolean;
}

export interface DashboardMetrics {
  overview: {
    totalFeedback: number;
    averageSentiment: number;
    averageSatisfaction: number;
    trendDirection: 'up' | 'down' | 'stable';
    changePercent: number;
  };
  emotions: Array<{
    emotion: EmotionType;
    count: number;
    percentage: number;
    change: number;
  }>;
  languages: Array<{
    language: string;
    count: number;
    percentage: number;
    sentiment: number;
  }>;
  recentAlerts: Alert[];
  topIssues: Array<{
    issue: string;
    frequency: number;
    severity: UrgencyLevel;
    sentiment: number;
  }>;
}

export interface ModelPerformance {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  language: string;
  lastTrained: string;
  samples: number;
  confusionMatrix?: number[][];
}

export interface ProcessingStats {
  totalProcessed: number;
  successRate: number;
  averageProcessingTime: number;
  cacheHitRate: number;
  errorRate: number;
  lastUpdated: string;
}

export interface NotificationSettings {
  email: boolean;
  slack: boolean;
  teams: boolean;
  webhook: boolean;
  threshold: number; // sentiment threshold para alertas
  quietHours: {
    enabled: boolean;
    start: string; // HH:mm
    end: string;   // HH:mm
    timezone: string;
  };
}