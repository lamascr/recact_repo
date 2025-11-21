-- Create tables for sentiment analysis system

-- Feedback table
CREATE TABLE feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    text TEXT NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 10),
    language VARCHAR(10) NOT NULL DEFAULT 'auto',
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'reviewed', 'resolved')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sentiment analysis results table
CREATE TABLE sentiment_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    feedback_id UUID REFERENCES feedback(id) ON DELETE CASCADE,
    sentiment DECIMAL(4,3) NOT NULL CHECK (sentiment >= -1 AND sentiment <= 1),
    emotion VARCHAR(20) NOT NULL CHECK (emotion IN ('joy', 'sadness', 'anger', 'fear', 'disgust', 'surprise', 'neutral')),
    confidence DECIMAL(4,3) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    satisfaction INTEGER CHECK (satisfaction >= 1 AND satisfaction <= 10),
    language VARCHAR(10) NOT NULL,
    urgency VARCHAR(20) NOT NULL CHECK (urgency IN ('low', 'medium', 'high', 'critical')),
    key_phrases TEXT[] DEFAULT '{}',
    model_version VARCHAR(50) DEFAULT '1.0',
    processing_time_ms INTEGER,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alert configurations table
CREATE TABLE alert_configs (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT true,
    cooldown_minutes INTEGER NOT NULL DEFAULT 30,
    conditions JSONB NOT NULL,
    actions JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alerts table
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_id VARCHAR(50) REFERENCES alert_configs(id),
    feedback_ids UUID[] DEFAULT '{}',
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    triggered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trends and analytics table
CREATE TABLE sentiment_trends (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    granularity VARCHAR(20) NOT NULL CHECK (granularity IN ('hour', 'day', 'week', 'month')),
    language VARCHAR(10),
    total_feedback INTEGER NOT NULL DEFAULT 0,
    average_sentiment DECIMAL(4,3),
    average_satisfaction DECIMAL(4,2),
    emotion_distribution JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_feedback_created_at ON feedback(created_at);
CREATE INDEX idx_feedback_status ON feedback(status);
CREATE INDEX idx_feedback_language ON feedback(language);
CREATE INDEX idx_feedback_user_id ON feedback(user_id);
CREATE INDEX idx_feedback_product_id ON feedback(product_id);

CREATE INDEX idx_sentiment_results_feedback_id ON sentiment_results(feedback_id);
CREATE INDEX idx_sentiment_results_sentiment ON sentiment_results(sentiment);
CREATE INDEX idx_sentiment_results_emotion ON sentiment_results(emotion);
CREATE INDEX idx_sentiment_results_processed_at ON sentiment_results(processed_at);
CREATE INDEX idx_sentiment_results_language ON sentiment_results(language);

CREATE INDEX idx_alerts_status ON alerts(status);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_triggered_at ON alerts(triggered_at);
CREATE INDEX idx_alerts_config_id ON alerts(config_id);

CREATE INDEX idx_sentiment_trends_period ON sentiment_trends(period_start, period_end);
CREATE INDEX idx_sentiment_trends_granularity ON sentiment_trends(granularity);

-- Insert default alert configurations
INSERT INTO alert_configs (id, name, enabled, cooldown_minutes, conditions, actions) VALUES
(
    'critical-sentiment',
    'Sentimiento Crítico',
    true,
    30,
    '[
        {
            "type": "sentiment_threshold",
            "operator": "lt",
            "value": -0.8,
            "timeframe": 60
        }
    ]'::jsonb,
    '[
        {
            "type": "email",
            "target": "admin@company.com",
            "template": "critical-sentiment"
        }
    ]'::jsonb
),
(
    'high-volume-negative',
    'Volumen Alto de Feedback Negativo',
    true,
    60,
    '[
        {
            "type": "volume_spike",
            "operator": "gt",
            "value": 10,
            "timeframe": 30
        }
    ]'::jsonb,
    '[
        {
            "type": "email",
            "target": "support@company.com",
            "template": "volume-alert"
        }
    ]'::jsonb
),
(
    'emotion-crisis',
    'Crisis Emocional',
    true,
    45,
    '[
        {
            "type": "emotion_change",
            "operator": "eq",
            "value": "anger"
        }
    ]'::jsonb,
    '[
        {
            "type": "webhook",
            "target": "https://hooks.slack.com/services/..."
        }
    ]'::jsonb
);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_feedback_updated_at BEFORE UPDATE ON feedback
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alert_configs_updated_at BEFORE UPDATE ON alert_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to automatically create sentiment result when feedback is processed
CREATE OR REPLACE FUNCTION process_feedback_sentiment()
RETURNS TRIGGER AS $$
BEGIN
    -- This would trigger the sentiment analysis process
    -- In a real implementation, this would call the sentiment analyzer Edge Function
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_feedback_sentiment_analysis AFTER INSERT OR UPDATE ON feedback
    FOR EACH ROW WHEN (NEW.status = 'processed')
    EXECUTE FUNCTION process_feedback_sentiment();

-- Create function to generate trends data
CREATE OR REPLACE FUNCTION generate_sentiment_trends(
    p_start_date TIMESTAMP WITH TIME ZONE,
    p_end_date TIMESTAMP WITH TIME ZONE,
    p_granularity VARCHAR(20)
) RETURNS TABLE (
    period_start TIMESTAMP WITH TIME ZONE,
    period_end TIMESTAMP WITH TIME ZONE,
    total_feedback BIGINT,
    average_sentiment NUMERIC,
    average_satisfaction NUMERIC,
    emotion_distribution JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        date_trunc(p_granularity, sr.processed_at) as period_start,
        date_trunc(p_granularity, sr.processed_at) + 
            CASE p_granularity
                WHEN 'hour' THEN INTERVAL '1 hour'
                WHEN 'day' THEN INTERVAL '1 day'
                WHEN 'week' THEN INTERVAL '1 week'
                WHEN 'month' THEN INTERVAL '1 month'
            END as period_end,
        COUNT(*) as total_feedback,
        AVG(sr.sentiment) as average_sentiment,
        AVG(sr.satisfaction) as average_satisfaction,
        JSON_OBJECT_AGG(sr.emotion, emotion_counts.count) as emotion_distribution
    FROM sentiment_results sr
    LEFT JOIN (
        SELECT 
            emotion,
            COUNT(*) as count
        FROM sentiment_results sr2
        WHERE sr2.processed_at >= p_start_date AND sr2.processed_at < p_end_date
        GROUP BY emotion
    ) emotion_counts ON true
    WHERE sr.processed_at >= p_start_date AND sr.processed_at < p_end_date
    GROUP BY date_trunc(p_granularity, sr.processed_at)
    ORDER BY date_trunc(p_granularity, sr.processed_at);
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE sentiment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sentiment_trends ENABLE ROW LEVEL SECURITY;

-- RLS Policies for feedback table
CREATE POLICY "Users can view their own feedback" ON feedback
    FOR SELECT USING (auth.uid() = user_id OR auth.uid() IS NULL);

CREATE POLICY "Authenticated users can insert feedback" ON feedback
    FOR INSERT WITH CHECK (auth.uid() = user_id OR auth.uid() IS NOT NULL);

-- RLS Policies for sentiment_results table
CREATE POLICY "Anyone can view sentiment results" ON sentiment_results
    FOR SELECT USING (true);

CREATE POLICY "System can insert sentiment results" ON sentiment_results
    FOR INSERT WITH CHECK (true);

-- RLS Policies for alerts table
CREATE POLICY "Authenticated users can view active alerts" ON alerts
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "System can manage alerts" ON alerts
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for sentiment_trends table
CREATE POLICY "Anyone can view sentiment trends" ON sentiment_trends
    FOR SELECT USING (true);

CREATE POLICY "System can manage trends" ON sentiment_trends
    FOR ALL USING (auth.role() = 'service_role');