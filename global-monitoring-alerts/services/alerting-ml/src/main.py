"""
Sistema de Alertas Inteligente con Machine Learning
Global Monitoring Alerting Service con detección de anomalías avanzada
"""

import asyncio
import signal
import sys
from typing import Dict, List, Any, Optional

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import Counter, Histogram, Gauge, start_http_server

from .core.config import AlertingMLConfig
from .core.logger import setup_logging
from .ml.anomaly_detector import AnomalyDetector
from .ml.pattern_analyzer import PatternAnalyzer
from .ml.predictive_models import PredictiveModels
from .alerting.alert_engine import AlertEngine
from .alerting.escalation_engine import EscalationEngine
from .alerting.notification_manager import NotificationManager
from .utils.data_manager import DataManager
from .utils.model_manager import ModelManager

# Prometheus Metrics
ALERTS_GENERATED = Counter(
    'alerts_generated_total',
    'Total alerts generated',
    ['severity', 'type', 'region']
)

ANOMALIES_DETECTED = Counter(
    'anomalies_detected_total',
    'Total anomalies detected',
    ['model_type', 'metric_type', 'region']
)

PREDICTIONS_MADE = Counter(
    'predictions_made_total',
    'Total predictions made',
    ['model_type', 'prediction_type']
)

ALERT_RESPONSE_TIME = Histogram(
    'alert_response_time_seconds',
    'Time from detection to alert notification',
    ['severity']
)

ML_MODEL_ACCURACY = Gauge(
    'ml_model_accuracy',
    'Accuracy of ML models',
    ['model_type', 'metric_type']
)

ACTIVE_ALERTS = Gauge(
    'active_alerts_count',
    'Number of active alerts',
    ['severity']
)

# Global configuration
config = AlertingMLConfig()
logger = setup_logging(config.log_level)

# Initialize core components
data_manager = DataManager(config)
model_manager = ModelManager(config)

# Initialize ML components
anomaly_detector = AnomalyDetector(config, data_manager)
pattern_analyzer = PatternAnalyzer(config, data_manager)
predictive_models = PredictiveModels(config, data_manager)

# Initialize alerting components
alert_engine = AlertEngine(config)
escalation_engine = EscalationEngine(config, data_manager)
notification_manager = NotificationManager(config)

# Initialize FastAPI app
app = FastAPI(
    title="Global Alerting with ML",
    description="Sistema de alertas inteligente con Machine Learning",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """Initialize all ML and alerting components"""
    logger.info("🤖 Starting Global Alerting ML Service")
    
    try:
        # Start Prometheus metrics server
        start_http_server(8091)
        logger.info("📊 Prometheus metrics server started on port 8091")
        
        # Initialize data manager
        await data_manager.initialize()
        
        # Initialize model manager
        await model_manager.initialize()
        
        # Initialize ML components
        await anomaly_detector.initialize()
        await pattern_analyzer.initialize()
        await predictive_models.initialize()
        
        # Initialize alerting components
        await alert_engine.initialize()
        await escalation_engine.initialize()
        await notification_manager.initialize()
        
        # Start background tasks
        asyncio.create_task(anomaly_detection_loop())
        asyncio.create_task(pattern_analysis_loop())
        asyncio.create_task(prediction_loop())
        asyncio.create_task(alert_processing_loop())
        asyncio.create_task(escalation_loop())
        asyncio.create_task(model_training_loop())
        asyncio.create_task(data_cleanup_loop())
        
        logger.info("✅ All ML and Alerting systems initialized successfully")
        
    except Exception as e:
        logger.error(f"❌ Failed to initialize Alerting ML service: {e}")
        sys.exit(1)


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup resources"""
    logger.info("🛑 Shutting down Alerting ML Service")
    
    try:
        # Cleanup ML components
        await anomaly_detector.cleanup()
        await pattern_analyzer.cleanup()
        await predictive_models.cleanup()
        
        # Cleanup alerting components
        await alert_engine.cleanup()
        await escalation_engine.cleanup()
        await notification_manager.cleanup()
        
        # Cleanup managers
        await data_manager.cleanup()
        await model_manager.cleanup()
        
        logger.info("✅ Shutdown completed")
        
    except Exception as e:
        logger.error(f"❌ Error during shutdown: {e}")


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        health_status = {
            "status": "healthy",
            "timestamp": data_manager.get_timestamp(),
            "ml_components": {
                "anomaly_detector": await anomaly_detector.health_check(),
                "pattern_analyzer": await pattern_analyzer.health_check(),
                "predictive_models": await predictive_models.health_check()
            },
            "alerting_components": {
                "alert_engine": await alert_engine.health_check(),
                "escalation_engine": await escalation_engine.health_check(),
                "notification_manager": await notification_manager.health_check()
            },
            "data_components": {
                "data_manager": await data_manager.health_check(),
                "model_manager": await model_manager.health_check()
            }
        }
        
        # Check if any component is unhealthy
        all_healthy = True
        for component in health_status.values():
            if isinstance(component, dict):
                for value in component.values():
                    if isinstance(value, dict) and value.get("status") != "healthy":
                        all_healthy = False
                        break
        
        health_status["overall_status"] = "healthy" if all_healthy else "degraded"
        
        return health_status
        
    except Exception as e:
        logger.error(f"Error in health check: {e}")
        return {
            "status": "unhealthy",
            "error": str(e),
            "timestamp": data_manager.get_timestamp()
        }


@app.get("/alerts/potential")
async def get_potential_alerts():
    """Get potential alerts from anomaly detection"""
    try:
        alerts = await anomaly_detector.get_potential_alerts()
        return {
            "timestamp": data_manager.get_timestamp(),
            "potential_alerts": alerts,
            "total_count": len(alerts)
        }
    except Exception as e:
        logger.error(f"Error getting potential alerts: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/anomalies/detected")
async def get_detected_anomalies():
    """Get recently detected anomalies"""
    try:
        anomalies = await anomaly_detector.get_recent_anomalies(limit=100)
        return {
            "timestamp": data_manager.get_timestamp(),
            "anomalies": anomalies,
            "total_count": len(anomalies)
        }
    except Exception as e:
        logger.error(f"Error getting detected anomalies: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/predictions")
async def get_predictions():
    """Get ML predictions"""
    try:
        predictions = await predictive_models.get_latest_predictions()
        return {
            "timestamp": data_manager.get_timestamp(),
            "predictions": predictions
        }
    except Exception as e:
        logger.error(f"Error getting predictions: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/patterns/analysis")
async def get_pattern_analysis():
    """Get pattern analysis results"""
    try:
        patterns = await pattern_analyzer.get_patterns()
        return {
            "timestamp": data_manager.get_timestamp(),
            "patterns": patterns
        }
    except Exception as e:
        logger.error(f"Error getting pattern analysis: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/anomaly/detect")
async def detect_anomaly(request: Dict[str, Any]):
    """Trigger anomaly detection for specific metric"""
    try:
        metric_name = request.get("metric_name")
        metric_data = request.get("metric_data", [])
        region = request.get("region", "global")
        
        if not metric_name:
            raise HTTPException(status_code=400, detail="metric_name is required")
        
        anomaly = await anomaly_detector.detect_single_metric(
            metric_name=metric_name,
            metric_data=metric_data,
            region=region
        )
        
        return {
            "timestamp": data_manager.get_timestamp(),
            "anomaly": anomaly
        }
        
    except Exception as e:
        logger.error(f"Error detecting anomaly: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict")
async def make_prediction(request: Dict[str, Any]):
    """Make ML prediction"""
    try:
        prediction_type = request.get("prediction_type")
        data = request.get("data")
        model_name = request.get("model_name")
        
        if not prediction_type or not data:
            raise HTTPException(status_code=400, detail="prediction_type and data are required")
        
        prediction = await predictive_models.predict(
            prediction_type=prediction_type,
            data=data,
            model_name=model_name
        )
        
        return {
            "timestamp": data_manager.get_timestamp(),
            "prediction": prediction
        }
        
    except Exception as e:
        logger.error(f"Error making prediction: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/alerts/active")
async def get_active_alerts():
    """Get currently active alerts"""
    try:
        alerts = await alert_engine.get_active_alerts()
        return {
            "timestamp": data_manager.get_timestamp(),
            "active_alerts": alerts,
            "total_count": len(alerts)
        }
    except Exception as e:
        logger.error(f"Error getting active alerts: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/alert/acknowledge")
async def acknowledge_alert(request: Dict[str, Any]):
    """Acknowledge an alert"""
    try:
        alert_id = request.get("alert_id")
        user_id = request.get("user_id")
        
        if not alert_id:
            raise HTTPException(status_code=400, detail="alert_id is required")
        
        result = await alert_engine.acknowledge_alert(alert_id, user_id)
        return result
        
    except Exception as e:
        logger.error(f"Error acknowledging alert: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/models/status")
async def get_models_status():
    """Get status of all ML models"""
    try:
        models_status = await model_manager.get_models_status()
        return {
            "timestamp": data_manager.get_timestamp(),
            "models": models_status
        }
    except Exception as e:
        logger.error(f"Error getting models status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/models/train")
async def train_model(request: Dict[str, Any]):
    """Trigger model training"""
    try:
        model_type = request.get("model_type")
        metric_names = request.get("metric_names", [])
        
        if not model_type:
            raise HTTPException(status_code=400, detail="model_type is required")
        
        result = await model_manager.train_model(model_type, metric_names)
        return result
        
    except Exception as e:
        logger.error(f"Error training model: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/metrics/confidence")
async def get_anomaly_confidence():
    """Get anomaly detection confidence metrics"""
    try:
        confidence_metrics = await anomaly_detector.get_confidence_metrics()
        return {
            "timestamp": data_manager.get_timestamp(),
            "confidence_metrics": confidence_metrics
        }
    except Exception as e:
        logger.error(f"Error getting confidence metrics: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# === BACKGROUND TASKS ===

async def anomaly_detection_loop():
    """Main anomaly detection loop"""
    logger.info("🔍 Starting anomaly detection loop")
    
    while True:
        try:
            # Detect anomalies across all metrics
            anomalies = await anomaly_detector.detect_all_anomalies()
            
            # Process detected anomalies
            for anomaly in anomalies:
                try:
                    # Generate alert from anomaly
                    alert = await alert_engine.create_alert_from_anomaly(anomaly)
                    
                    # Log metrics
                    ANOMALIES_DETECTED.labels(
                        model_type=anomaly.get("model_type", "unknown"),
                        metric_type=anomaly.get("metric_type", "unknown"),
                        region=anomaly.get("region", "global")
                    ).inc()
                    
                    logger.info(f"✅ Processed anomaly: {anomaly['metric_name']} in {anomaly.get('region', 'global')}")
                    
                except Exception as e:
                    logger.error(f"❌ Error processing anomaly: {e}")
            
            await asyncio.sleep(config.anomaly_detection_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in anomaly detection loop: {e}")
            await asyncio.sleep(60)


async def pattern_analysis_loop():
    """Pattern analysis loop"""
    logger.info("📊 Starting pattern analysis loop")
    
    while True:
        try:
            # Analyze patterns in historical data
            patterns = await pattern_analyzer.analyze_patterns()
            
            # Update prediction models with new patterns
            for pattern in patterns:
                await predictive_models.update_with_pattern(pattern)
            
            await asyncio.sleep(config.pattern_analysis_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in pattern analysis loop: {e}")
            await asyncio.sleep(300)


async def prediction_loop():
    """Prediction loop for proactive alerting"""
    logger.info("🔮 Starting prediction loop")
    
    while True:
        try:
            # Make predictions using trained models
            predictions = await predictive_models.make_batch_predictions()
            
            # Process predictions and generate proactive alerts
            for prediction in predictions:
                try:
                    # Check if prediction indicates potential issue
                    if prediction.get("confidence", 0) > config.prediction_threshold:
                        # Create proactive alert
                        alert = await alert_engine.create_proactive_alert(prediction)
                        
                        # Log metrics
                        PREDICTIONS_MADE.labels(
                            model_type=prediction.get("model_type", "unknown"),
                            prediction_type=prediction.get("type", "unknown")
                        ).inc()
                        
                        logger.info(f"🎯 Created proactive alert based on prediction")
                        
                except Exception as e:
                    logger.error(f"❌ Error processing prediction: {e}")
            
            await asyncio.sleep(config.prediction_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in prediction loop: {e}")
            await asyncio.sleep(180)


async def alert_processing_loop():
    """Alert processing and notification loop"""
    logger.info("🚨 Starting alert processing loop")
    
    while True:
        try:
            # Process pending alerts
            await alert_engine.process_pending_alerts()
            
            # Send notifications for escalated alerts
            notifications = await notification_manager.get_pending_notifications()
            
            for notification in notifications:
                try:
                    start_time = asyncio.get_event_loop().time()
                    
                    # Send notification
                    success = await notification_manager.send_notification(notification)
                    
                    if success:
                        # Update metrics
                        alert_response_time = asyncio.get_event_loop().time() - start_time
                        ALERT_RESPONSE_TIME.labels(
                            severity=notification.get("severity", "unknown")
                        ).observe(alert_response_time)
                        
                        ALERTS_GENERATED.labels(
                            severity=notification.get("severity", "unknown"),
                            type=notification.get("type", "unknown"),
                            region=notification.get("region", "global")
                        ).inc()
                    
                except Exception as e:
                    logger.error(f"❌ Error sending notification: {e}")
            
            await asyncio.sleep(config.alert_processing_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in alert processing loop: {e}")
            await asyncio.sleep(30)


async def escalation_loop():
    """Escalation engine loop"""
    logger.info("📈 Starting escalation loop")
    
    while True:
        try:
            # Check for alerts that need escalation
            escalated_alerts = await escalation_engine.process_escalations()
            
            for escalated_alert in escalated_alerts:
                logger.info(
                    f"📢 Escalated alert {escalated_alert['id']} to {escalated_alert['target_level']}"
                )
            
            await asyncio.sleep(config.escalation_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in escalation loop: {e}")
            await asyncio.sleep(120)


async def model_training_loop():
    """Model training loop"""
    logger.info("🏋️ Starting model training loop")
    
    while True:
        try:
            # Train/update models with new data
            training_results = await model_manager.train_available_models()
            
            for result in training_results:
                # Update accuracy metrics
                ML_MODEL_ACCURACY.labels(
                    model_type=result.get("model_type", "unknown"),
                    metric_type=result.get("metric_type", "unknown")
                ).set(result.get("accuracy", 0))
                
                logger.info(f"🎯 Trained model {result['model_type']} with accuracy {result.get('accuracy', 0):.3f}")
            
            await asyncio.sleep(config.model_training_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in model training loop: {e}")
            await asyncio.sleep(3600)  # Wait 1 hour on error


async def data_cleanup_loop():
    """Data cleanup loop"""
    logger.info("🧹 Starting data cleanup loop")
    
    while True:
        try:
            # Clean up old data
            await data_manager.cleanup_old_data(config.data_retention_days)
            
            # Clean up old models
            await model_manager.cleanup_old_models()
            
            await asyncio.sleep(config.data_cleanup_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in data cleanup loop: {e}")
            await asyncio.sleep(86400)  # Wait 24 hours on error


def signal_handler(signum, frame):
    """Handle shutdown signals"""
    logger.info(f"Received signal {signum}, shutting down...")
    sys.exit(0)


if __name__ == "__main__":
    # Register signal handlers
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Start the server
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8083,
        reload=False,
        log_level=config.log_level.lower()
    )