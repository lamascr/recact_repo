-- Migration: insert_initial_recommendations_data
-- Created at: 1762131164

-- Insertar datos iniciales para el Sistema de Recomendaciones

-- Configuración de algoritmos por defecto
INSERT INTO algorithm_config (algorithm_name, is_enabled, weight, parameters) VALUES
('collaborative', true, 0.25, '{"min_similarity": 0.3, "max_recommendations": 10}'),
('content_based', true, 0.25, '{"min_affinity": 0.4, "content_features": ["category", "material", "size"]}'),
('predictive', true, 0.30, '{"min_confidence": 0.6, "prediction_days": 30, "model_type": "lstm"}'),
('optimization', true, 0.20, '{"min_optimization_score": 0.5, "cost_weight": 0.4, "quality_weight": 0.3}'),
('hybrid', true, 0.0, '{"fusion_method": "weighted", "recalibration": true}');

-- Datos de ejemplo para supplier_analysis
INSERT INTO supplier_analysis (supplier_name, performance_metrics, price_analysis, reliability_score, quality_score, delivery_performance) VALUES
('ValvesCorp Industries', 
 '{"total_orders": 45, "completed_orders": 42, "average_rating": 4.2}',
 '{"price_trend": "stable", "competitive_score": 0.85, "cost_optimization": 0.15}',
 0.90, 0.88,
 '{"on_time_delivery": 0.92, "average_lead_time": 12, "quality_issues": 3}'),
('HydroTech Solutions',
 '{"total_orders": 32, "completed_orders": 30, "average_rating": 4.0}',
 '{"price_trend": "declining", "competitive_score": 0.78, "cost_optimization": 0.22}',
 0.85, 0.94,
 '{"on_time_delivery": 0.87, "average_lead_time": 19, "quality_issues": 1}'),
('FlowControl Systems',
 '{"total_orders": 28, "completed_orders": 27, "average_rating": 4.3}',
 '{"price_trend": "increasing", "competitive_score": 0.82, "cost_optimization": 0.12}',
 0.88, 0.91,
 '{"on_time_delivery": 0.89, "average_lead_time": 15, "quality_issues": 2}');

-- Datos de ejemplo para opportunity_alerts
INSERT INTO opportunity_alerts (alert_type, title, description, severity, actionable, expires_at, potential_savings, affected_products, recommended_actions) VALUES
('price_drops', 
 'Caída de Precio Detectada: Válvula de Compuerta 4"',
 'Precio ha caído 8.5% en el último período. Oportunidad de compra inmediata.',
 'high', 
 true,
 NOW() + INTERVAL '7 days',
 1200.00,
 ARRAY['valve-001'],
 ARRAY['Evaluar compra inmediata de Válvula de Compuerta 4"', 'Comparar con precios de proveedores alternativos', 'Considerar aumentar cantidad solicitada']),
('bulk_discounts',
 'Oportunidad de Descuento por Volumen: Bomba Centrífuga 5HP',
 'Aumentando pedidos a 15 unidades adicionales se puede obtener 12% de descuento.',
 'medium',
 true,
 NOW() + INTERVAL '30 days',
 2250.00,
 ARRAY['pump-002'],
 ARRAY['Evaluar consolidación de pedidos: 15 unidades adicionales', 'Negociar descuentos por volumen con proveedor actual']),
('seasonal',
 'Compra Estacional: Válvulas de Bola',
 'Temporada alta identificada. Previsión de aumento del 40% en demanda de válvulas de bola.',
 'medium',
 true,
 NOW() + INTERVAL '14 days',
 3200.00,
 ARRAY['valve-ball-001'],
 ARRAY['Incrementar stock de válvulas de bola', 'Negociar términos preferenciales para temporada alta']),
('supplier_promotions',
 'Promoción de Primavera - FlowControl Systems',
 '20% de descuento en válvulas de acero inoxidable hasta fin de mes.',
 'high',
 true,
 NOW() + INTERVAL '3 days',
 4500.00,
 ARRAY['valve-ss-001', 'valve-ss-002'],
 ARRAY['Aprovechar descuento en válvulas de acero inoxidable', 'Consolidar pedidos para maximizar descuento']);;