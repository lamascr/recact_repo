# Documentación Técnica - Sistema Global de Monitoring y Alertas

## 📋 Tabla de Contenidos

1. [Arquitectura del Sistema](#arquitectura)
2. [Componentes Principales](#componentes)
3. [Configuración Multi-Región](#configuración-regional)
4. [Machine Learning y Alertas Inteligentes](#machine-learning)
5. [Distributed Tracing](#distributed-tracing)
6. [Log Aggregation](#log-aggregation)
7. [API Reference](#api-reference)
8. [Deployment Guide](#deployment-guide)
9. [Monitoring y Alertas](#monitoring-alertas)
10. [Troubleshooting](#troubleshooting)

## 🏗️ Arquitectura del Sistema {#arquitectura}

### Visión General

El Sistema Global de Monitoring es una plataforma distribuida de observabilidad que proporciona:

- **Métricas multi-región en tiempo real**
- **Distributed tracing avanzado**
- **Log aggregation centralizada**
- **Alertas inteligentes con ML**
- **SLA monitoring automatizado**
- **Incident management integrado**

### Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER                          │
├─────────────────────────────────────────────────────────────────┤
│  Dashboard Web    │  Grafana      │  Kibana      │  Jaeger      │
│  :8086           │  :3000        │  :5601       │  :16686      │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY LAYER                         │
├─────────────────────────────────────────────────────────────────┤
│                   Nginx Reverse Proxy                          │
│                       :80 / :443                               │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                      CORE SERVICES LAYER                       │
├─────────────────────────────────────────────────────────────────┤
│  Metrics       │  Log         │  Tracing    │  Alerting ML    │
│  Collector     │  Aggregator  │  Engine     │  :8083          │
│  :8080         │  :8081       │  :8082      │                 │
│                                                                 │
│  SLA Monitor   │  Incident    │  Dashboard  │  Regional       │
│  :8084         │  Manager     │  WebApp     │  Services       │
│                │  :8085       │  :8086      │  :9000-9002     │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                     ML COMPONENTS LAYER                        │
├─────────────────────────────────────────────────────────────────┤
│  Anomaly      │  Pattern      │  Predictive  │  Model         │
│  Detector     │  Analyzer     │  Models      │  Manager       │
│  :9003        │  :9004        │  :9005       │  :9006         │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    DATA STORAGE LAYER                          │
├─────────────────────────────────────────────────────────────────┤
│  Prometheus   │  InfluxDB    │  Redis      │  Elasticsearch   │
│  :9090        │  :8086       │  :6379      │  :9200           │
│                                                                 │
│  Time Series  │  Cache       │  Logs       │  Logs Storage    │
│  Database     │  Store       │  Pipeline   │  & Search        │
└─────────────────────────────────────────────────────────────────┘
```

### Flujo de Datos

1. **Recolección**: Los collectors capturan métricas de múltiples regiones
2. **Agregación**: Los agregadores regionales consolidan datos
3. **Análisis**: Los modelos ML detectan anomalías y patrones
4. **Alertas**: El motor de alertas procesa y distribuye notificaciones
5. **Visualización**: Dashboards muestran métricas en tiempo real

## 🔧 Componentes Principales {#componentes}

### Core Services

#### Metrics Collector (Puerto 8080)
```python
# Recolección de métricas multi-región
class MetricsCollector:
    def __init__(self):
        self.collectors = {
            'prometheus': PrometheusCollector(),
            'system': SystemCollector(),
            'network': NetworkCollector(),
            'application': ApplicationCollector()
        }
    
    async def collect_metrics(self):
        # Recolección paralela de todas las regiones
        tasks = []
        for collector_name, collector in self.collectors.items():
            task = asyncio.create_task(
                collector.collect_metrics()
            )
            tasks.append(task)
        
        return await asyncio.gather(*tasks)
```

**Características:**
- Recolección de métricas desde múltiples fuentes
- Soporte para Prometheus, sistema, red y aplicación
- Procesamiento en tiempo real con rate limiting
- Almacenamiento distribuido en InfluxDB y Redis

#### Alerting ML Service (Puerto 8083)
```python
# Sistema de alertas con ML
class AlertingMLService:
    def __init__(self):
        self.anomaly_detector = AnomalyDetector()
        self.pattern_analyzer = PatternAnalyzer()
        self.predictive_models = PredictiveModels()
        self.alert_engine = AlertEngine()
    
    async def detect_anomalies(self):
        # Detección de anomalías con múltiples algoritmos
        anomalies = await self.anomaly_detector.detect_all()
        return anomalies
    
    async def generate_alerts(self, anomalies):
        # Generación de alertas basada en anomalías
        alerts = await self.alert_engine.create_alerts(anomalies)
        return alerts
```

**Características:**
- Detección de anomalías con múltiples algoritmos ML
- Predicción de problemas futuros
- Análisis de patrones temporales
- Escalamiento automático de alertas

#### Regional Metrics Services (Puertos 9000-9002)
```python
# Servicios regionales especializados
class RegionalMetricsService:
    def __init__(self, region: str):
        self.region = region
        self.endpoint = f"regional-metrics-{region}"
    
    async def collect_regional_metrics(self):
        # Métricas específicas de la región
        return await self.get_regional_specific_metrics()
    
    async def aggregate_regional_data(self):
        # Agregación de datos regionales
        return await self.aggregate_to_global()
```

### ML Components

#### Anomaly Detector (Puerto 9003)
```python
# Detector de anomalías multi-algoritmo
class AnomalyDetector:
    def __init__(self):
        self.models = {
            'isolation_forest': IsolationForest(),
            'lstm_autoencoder': LSTMAutoencoder(),
            'statistical': StatisticalAnomalyDetector(),
            'ensemble': EnsembleAnomalyDetector()
        }
    
    async def detect_anomaly(self, metric_data):
        # Detección usando múltiples algoritmos
        results = []
        for model_name, model in self.models.items():
            score = await model.predict(metric_data)
            results.append({
                'model': model_name,
                'score': score,
                'threshold': model.get_threshold()
            })
        
        return self.ensemble_results(results)
```

**Algoritmos ML utilizados:**
- **Isolation Forest**: Detección de anomalías basada en isolation
- **LSTM Autoencoder**: Redes neuronales para series temporales
- **Statistical Detection**: Análisis estadístico tradicional
- **Ensemble Methods**: Combinación de múltiples modelos

#### Pattern Analyzer (Puerto 9004)
```python
# Analizador de patrones temporales
class PatternAnalyzer:
    def __init__(self):
        self.patterns = {}
        self.seasonal_detector = SeasonalPatternDetector()
        self.trend_analyzer = TrendAnalyzer()
    
    async def analyze_patterns(self, time_series):
        # Detección de patrones complejos
        patterns = []
        
        # Patrones estacionales
        seasonal = await self.seasonal_detector.detect(time_series)
        patterns.extend(seasonal)
        
        # Tendencias
        trends = await self.trend_analyzer.analyze(time_series)
        patterns.extend(trends)
        
        return patterns
```

#### Predictive Models (Puerto 9005)
```python
# Modelos predictivos para alertas proactivas
class PredictiveModels:
    def __init__(self):
        self.models = {
            'failure_prediction': FailurePredictionModel(),
            'performance_degradation': PerformancePredictionModel(),
            'capacity_planning': CapacityPlanningModel()
        }
    
    async def predict_failure(self, current_metrics):
        # Predicción de fallas futuras
        probability = await self.models['failure_prediction'].predict(
            current_metrics
        )
        return probability
    
    async def predict_capacity_needs(self, usage_history):
        # Predicción de necesidades de capacidad
        return await self.models['capacity_planning'].forecast(
            usage_history
        )
```

## 🌍 Configuración Multi-Región {#configuración-regional}

### Configuración de Regiones

```yaml
# config/regions.yml
regions:
  us-east-1:
    name: "US East 1 (N. Virginia)"
    timezone: "America/New_York"
    primary: true
    capacity:
      max_throughput: 1000000
      max_connections: 10000
    sla_targets:
      uptime: 99.95
      latency_p95: 100
      throughput: 100000
    alerting:
      escalation_minutes: 5
      notification_channels:
        - email: "us-devops@company.com"
        - slack: "#us-alerts"

  eu-west-1:
    name: "EU West 1 (Ireland)"
    timezone: "Europe/Dublin"
    primary: false
    capacity:
      max_throughput: 800000
      max_connections: 8000
    sla_targets:
      uptime: 99.9
      latency_p95: 120
      throughput: 80000
    alerting:
      escalation_minutes: 10
      notification_channels:
        - email: "eu-devops@company.com"
        - slack: "#eu-alerts"

  ap-southeast-1:
    name: "AP Southeast 1 (Singapore)"
    timezone: "Asia/Singapore"
    primary: false
    capacity:
      max_throughput: 600000
      max_connections: 6000
    sla_targets:
      uptime: 99.9
      latency_p95: 150
      throughput: 60000
    alerting:
      escalation_minutes: 15
      notification_channels:
        - email: "asia-devops@company.com"
        - slack: "#asia-alerts"
```

### Agregación de Datos Multi-Región

```python
class RegionalAggregator:
    def __init__(self, regions_config):
        self.regions = regions_config
        self.global_aggregator = GlobalAggregator()
    
    async def aggregate_all_regions(self):
        # Agregación en cascada
        regional_data = {}
        
        for region_name in self.regions.keys():
            # Recolección de datos regionales
            region_metrics = await self.collect_region_metrics(region_name)
            
            # Agregación regional específica
            aggregated = await self.aggregate_region_data(region_metrics)
            regional_data[region_name] = aggregated
        
        # Agregación global final
        global_metrics = await self.aggregate_global_data(regional_data)
        
        return {
            'regional': regional_data,
            'global': global_metrics
        }
```

## 🤖 Machine Learning y Alertas Inteligentes {#machine-learning}

### Modelos de Anomalías

#### 1. Isolation Forest
```python
# Detección de anomalías basada en isolation
class IsolationForestDetector:
    def __init__(self, n_estimators=100, contamination=0.1):
        self.model = IsolationForest(
            n_estimators=n_estimators,
            contamination=contamination,
            random_state=42
        )
    
    def train(self, training_data):
        # Entrenamiento con datos históricos
        self.model.fit(training_data)
    
    def predict_anomaly(self, data_point):
        # Predicción de anomalía
        score = self.model.decision_function([data_point])[0]
        is_anomaly = self.model.predict([data_point])[0] == -1
        
        return {
            'is_anomaly': is_anomaly,
            'anomaly_score': score,
            'threshold': self.get_threshold()
        }
```

#### 2. LSTM Autoencoder
```python
# Red neuronal para detección de anomalías en series temporales
class LSTMAutoencoder:
    def __init__(self, sequence_length=50, features=10):
        self.sequence_length = sequence_length
        self.features = features
        self.model = self.build_model()
    
    def build_model(self):
        # Arquitectura del autoencoder LSTM
        input_layer = Input(shape=(self.sequence_length, self.features))
        
        # Encoder
        encoded = LSTM(32, activation='relu')(input_layer)
        encoded = RepeatVector(self.sequence_length)(encoded)
        
        # Decoder
        decoded = LSTM(32, activation='relu', return_sequences=True)(encoded)
        decoded = TimeDistributed(Dense(self.features))(decoded)
        
        autoencoder = Model(input_layer, decoded)
        autoencoder.compile(optimizer='adam', loss='mse')
        
        return autoencoder
    
    def train(self, training_sequences):
        # Entrenamiento del autoencoder
        history = self.model.fit(
            training_sequences, training_sequences,
            epochs=50,
            batch_size=32,
            validation_split=0.2,
            verbose=0
        )
        
        return history
    
    def detect_anomaly(self, test_sequence):
        # Detección de anomalías usando error de reconstrucción
        reconstructed = self.model.predict([test_sequence])[0]
        reconstruction_error = np.mean(np.square(test_sequence - reconstructed))
        
        # Determinar umbral basado en datos de entrenamiento
        threshold = self.calculate_threshold()
        is_anomaly = reconstruction_error > threshold
        
        return {
            'is_anomaly': is_anomaly,
            'reconstruction_error': reconstruction_error,
            'threshold': threshold
        }
```

### Análisis de Patrones

```python
class PatternAnalyzer:
    def __init__(self):
        self.seasonal_detector = STLDecomposition()
        self.trend_analyzer = HodrickPrescottFilter()
        self.correlation_analyzer = CorrelationAnalyzer()
    
    async def detect_seasonal_patterns(self, time_series):
        # Descomposición STL para detectar estacionalidad
        decomposition = STL(time_series).fit()
        
        return {
            'seasonal_strength': calculate_strength(decomposition.seasonal),
            'trend_strength': calculate_strength(decomposition.trend),
            'seasonal_period': detect_period(decomposition.seasonal),
            'seasonal_components': extract_seasonal_components(decomposition)
        }
    
    async def detect_trend_patterns(self, time_series):
        # Análisis de tendencias con filtro HP
        cycle, trend = HodrickPrescottFilter().smooth(time_series)
        
        return {
            'trend_direction': 'increasing' if trend[-1] > trend[0] else 'decreasing',
            'trend_strength': calculate_trend_strength(trend),
            'trend_changes': detect_trend_changes(trend),
            'volatility': np.std(cycle)
        }
    
    async def analyze_correlation_patterns(self, multi_metric_data):
        # Análisis de correlaciones entre métricas
        correlation_matrix = np.corrcoef(multi_metric_data.T)
        
        patterns = []
        for i, metric1 in enumerate(multi_metric_data.columns):
            for j, metric2 in enumerate(multi_metric_data.columns[i+1:], i+1):
                correlation = correlation_matrix[i, j]
                
                if abs(correlation) > 0.7:  # Correlación fuerte
                    patterns.append({
                        'metric1': metric1,
                        'metric2': metric2,
                        'correlation': correlation,
                        'pattern_type': 'strong_correlation'
                    })
        
        return patterns
```

### Modelos Predictivos

```python
class FailurePredictionModel:
    def __init__(self):
        self.model = XGBClassifier()
        self.feature_extractor = FeatureExtractor()
    
    def train(self, training_data, failure_labels):
        # Preparar features para el modelo
        features = self.feature_extractor.extract_features(training_data)
        
        # Entrenar modelo
        self.model.fit(features, failure_labels)
    
    def predict_failure_probability(self, current_metrics):
        # Extraer features actuales
        features = self.feature_extractor.extract_features(current_metrics)
        
        # Predecir probabilidad de falla
        probability = self.model.predict_proba(features)[0][1]
        
        # Factor de confianza basado en similitud histórica
        confidence = self.calculate_confidence(features)
        
        return {
            'failure_probability': probability,
            'confidence': confidence,
            'risk_level': 'high' if probability > 0.8 else 'medium' if probability > 0.5 else 'low',
            'recommended_actions': self.get_recommended_actions(probability)
        }
    
    def get_recommended_actions(self, probability):
        if probability > 0.8:
            return [
                "Iniciar escalamiento inmediato",
                "Contactar equipo on-call",
                "Preparar plan de contingencia"
            ]
        elif probability > 0.5:
            return [
                "Monitoreo intensivo",
                "Revisar logs detalladamente",
                "Verificar métricas relacionadas"
            ]
        else:
            return [
                "Monitoreo regular",
                "Mantener observabilidad"
            ]
```

## 🔍 Distributed Tracing {#distributed-tracing}

### Jaeger Integration

```python
class TracingEngine:
    def __init__(self, jaeger_endpoint="http://jaeger:14268"):
        self.jaeger_endpoint = jaeger_endpoint
        self.tracer = self.initialize_tracer()
    
    def initialize_tracer(self):
        # Configurar Jaeger tracer
        config = Configuration(
            config={
                'sampler': {
                    'type': 'const',
                    'param': 1,
                },
                'local_agent': {
                    'reporting_host': 'jaeger',
                    'reporting_port': 6831,
                },
            },
            service_name='global-monitoring'
        )
        
        return config.initialize_tracer()
    
    def trace_microservice_call(self, service_name, operation):
        def decorator(func):
            def wrapper(*args, **kwargs):
                with self.tracer.start_span(f"{service_name}_{operation}") as span:
                    # Agregar tags
                    span.set_tag('service', service_name)
                    span.set_tag('operation', operation)
                    
                    try:
                        result = func(*args, **kwargs)
                        span.set_tag('status', 'success')
                        return result
                    except Exception as e:
                        span.set_tag('status', 'error')
                        span.set_tag('error', str(e))
                        raise
                    finally:
                        span.finish()
            
            return wrapper
        return decorator
    
    async def trace_database_query(self, query, database="default"):
        with self.tracer.start_span('database_query') as span:
            span.set_tag('sql.query', query)
            span.set_tag('database', database)
            
            start_time = time.time()
            # Ejecutar query
            result = await self.execute_query(query)
            duration = time.time() - start_time
            
            span.set_tag('duration_ms', duration * 1000)
            span.set_tag('rows_affected', len(result))
            
            return result
```

### Service Dependency Mapping

```python
class ServiceDependencyMapper:
    def __init__(self):
        self.dependencies = defaultdict(list)
        self.call_graph = nx.DiGraph()
    
    async def map_service_dependencies(self):
        # Obtener trazas de Jaeger para mapear dependencias
        traces = await self.get_all_traces()
        
        for trace in traces:
            # Extraer información de servicios de cada span
            services = set()
            operations = []
            
            for span in trace.spans:
                service_name = span.tags.get('service')
                operation_name = span.tags.get('operation')
                
                if service_name and operation_name:
                    services.add(service_name)
                    operations.append((service_name, operation_name))
            
            # Mapear dependencias
            for i in range(len(operations) - 1):
                from_service = operations[i][0]
                to_service = operations[i + 1][0]
                
                if from_service != to_service:
                    self.dependencies[from_service].append(to_service)
                    self.call_graph.add_edge(from_service, to_service)
        
        return self.dependencies
    
    def get_critical_path(self, start_service, end_service):
        # Encontrar el path crítico entre servicios
        try:
            path = nx.shortest_path(self.call_graph, start_service, end_service)
            return path
        except nx.NetworkXNoPath:
            return None
    
    def analyze_bottlenecks(self):
        # Analizar servicios que actúan como cuellos de botella
        bottlenecks = []
        
        # Centralidad de intermediación
        betweenness = nx.betweenness_centrality(self.call_graph)
        
        for service, centrality in betweenness.items():
            if centrality > 0.5:  # Threshold para cuellos de botella
                bottlenecks.append({
                    'service': service,
                    'betweenness_centrality': centrality,
                    'recommendation': 'Considerar caching o load balancing'
                })
        
        return bottlenecks
```

## 📊 Log Aggregation {#log-aggregation}

### Logstash Pipeline

```ruby
# config/logstash/pipeline/logstash.conf
input {
  beats {
    port => 5044
  }
  
  http {
    port => 8087
    codec => json
  }
  
  tcp {
    port => 5000
    codec => json_lines
  }
}

filter {
  # Parsear logs de aplicación
  if [fields][log_type] == "application" {
    grok {
      match => { 
        "message" => "%{TIMESTAMP_ISO8601:timestamp} %{LOGLEVEL:level} \[%{DATA:thread}\] %{DATA:logger} : %{GREEDYDATA:log_message}"
      }
    }
    
    # Extraer información de contexto
    if [log_message] =~ /duration=(\d+)ms/ {
      grok {
        match => { "log_message" => "duration=%{NUMBER:duration:int}ms" }
      }
      
      mutate {
        convert => { "duration" => "integer" }
      }
    }
    
    # Detectar errores críticos
    if [level] == "ERROR" {
      mutate {
        add_tag => [ "critical_error" ]
        add_field => { "alert_required" => "true" }
      }
    }
  }
  
  # Parsear logs de métricas
  if [fields][log_type] == "metrics" {
    json {
      source => "message"
    }
    
    # Agregar metadata regional
    if [region] {
      mutate {
        add_field => { "region_tag" => "region_%{region}" }
      }
    }
  }
  
  # Agregar timestamp y geoip
  date {
    match => [ "timestamp", "ISO8601" ]
  }
  
  if [client_ip] {
    geoip {
      source => "client_ip"
      target => "geoip"
    }
  }
  
  # Enriquecimiento con datos de monitoreo
  if [service] {
    translate {
      field => "service"
      destination => "[service_info]"
      dictionary_path => "/usr/share/logstash/config/service_dictionary.yml"
    }
  }
}

output {
  # Almacenamiento principal en Elasticsearch
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "logs-%{+YYYY.MM.dd}"
    template_name => "logs_template"
    template_pattern => "logs-*"
    template => "/usr/share/logstash/templates/logs_template.json"
  }
  
  # Logs críticos para alertas
  if "critical_error" in [tags] {
    elasticsearch {
      hosts => ["elasticsearch:9200"]
      index => "critical-logs-%{+YYYY.MM.dd}"
    }
  }
  
  # Debug logs para desarrollo
  if "debug" in [tags] {
    file {
      path => "/var/log/debug/%{[@metadata][beat]}-%{+YYYY.MM.dd}.log"
    }
  }
}
```

### Kibana Dashboards

```json
{
  "dashboard": {
    "title": "Global Monitoring - Log Analytics",
    "panels": [
      {
        "id": "error-rate-over-time",
        "type": "line",
        "title": "Error Rate Over Time",
        "config": {
          "indexPattern": "logs-*",
          "timeField": "@timestamp",
          "yAxis": {
            "field": "error_rate",
            "type": "number"
          },
          "xAxis": {
            "field": "@timestamp",
            "type": "date"
          }
        }
      },
      {
        "id": "top-errors",
        "type": "table",
        "title": "Top 10 Errors",
        "config": {
          "indexPattern": "logs-*",
          "search": {
            "query": "level:ERROR",
            "language": "lucene"
          },
          "columns": [
            "service",
            "logger",
            "log_message"
          ]
        }
      },
      {
        "id": "regional-error-distribution",
        "type": "pie",
        "title": "Error Distribution by Region",
        "config": {
          "indexPattern": "logs-*",
          "field": "region",
          "metric": "count"
        }
      }
    ]
  }
}
```

## 🔌 API Reference {#api-reference}

### Metrics Collector API

#### GET /health
```json
{
  "status": "healthy",
  "timestamp": "2025-01-03T09:28:27Z",
  "services": {
    "prometheus": "up",
    "influxdb": "up",
    "redis": "up"
  },
  "collectors": {
    "prometheus": "active",
    "system": "active",
    "network": "active",
    "application": "active"
  },
  "regions": {
    "us-east-1": {
      "status": "healthy",
      "health_score": 0.95
    },
    "eu-west-1": {
      "status": "healthy", 
      "health_score": 0.92
    }
  }
}
```

#### GET /metrics
```json
{
  "timestamp": "2025-01-03T09:28:27Z",
  "total_metrics": 15420,
  "metrics": [
    {
      "name": "system_cpu_usage",
      "value": 45.2,
      "labels": {
        "region": "us-east-1",
        "instance": "web-server-01"
      },
      "timestamp": "2025-01-03T09:28:00Z",
      "type": "gauge"
    }
  ]
}
```

#### GET /metrics/region/{region}
```json
{
  "region": "us-east-1",
  "timestamp": "2025-01-03T09:28:27Z",
  "metrics": {
    "system": {
      "cpu_usage": 45.2,
      "memory_usage": 62.8,
      "disk_usage": 34.1
    },
    "application": {
      "response_time": 78.5,
      "throughput": 950,
      "error_rate": 0.02
    },
    "network": {
      "latency": 15.2,
      "bandwidth_utilization": 0.65
    }
  }
}
```

### Alerting ML API

#### GET /alerts/potential
```json
{
  "timestamp": "2025-01-03T09:28:27Z",
  "potential_alerts": [
    {
      "id": "anomaly-001",
      "metric_name": "system_cpu_usage",
      "current_value": 89.5,
      "expected_value": 45.2,
      "anomaly_score": 0.87,
      "confidence": 0.92,
      "severity": "warning",
      "region": "us-east-1",
      "detected_at": "2025-01-03T09:25:00Z",
      "model_type": "isolation_forest"
    }
  ],
  "total_count": 1
}
```

#### POST /anomaly/detect
```json
{
  "metric_name": "custom_metric",
  "metric_data": [12.5, 13.1, 12.8, 45.2, 13.0, 12.9],
  "region": "us-east-1"
}
```

```json
{
  "timestamp": "2025-01-03T09:28:27Z",
  "anomaly": {
    "is_anomaly": true,
    "anomaly_score": 0.95,
    "confidence": 0.88,
    "anomaly_index": 3,
    "models_consensus": true,
    "recommendation": "Investigate potential performance issue"
  }
}
```

### Predictive Models API

#### GET /predictions
```json
{
  "timestamp": "2025-01-03T09:28:27Z",
  "predictions": [
    {
      "model_type": "failure_prediction",
      "prediction_type": "service_failure",
      "service": "api-gateway",
      "failure_probability": 0.23,
      "confidence": 0.87,
      "time_horizon": "24h",
      "factors": {
        "high_latency": 0.8,
        "increasing_errors": 0.6,
        "resource_saturation": 0.3
      },
      "recommendations": [
        "Increase monitoring frequency",
        "Review recent deployments"
      ]
    }
  ]
}
```

## 🚀 Deployment Guide {#deployment-guide}

### Prerequisitos del Sistema

```bash
# Sistema operativo
- Linux (Ubuntu 20.04+ / CentOS 8+)
- Kernel 5.4+
- 64-bit architecture

# Recursos mínimos por región
- CPU: 8 cores
- RAM: 16GB
- Storage: 500GB SSD
- Network: 1Gbps

# Recursos recomendados (producción)
- CPU: 16 cores
- RAM: 32GB
- Storage: 1TB NVMe SSD
- Network: 10Gbps
```

### Instalación Rápida

```bash
# 1. Clonar repositorio
git clone <repository-url>
cd global-monitoring-alerts

# 2. Ejecutar instalación automática
chmod +x scripts/install.sh
./scripts/install.sh

# 3. Verificar instalación
./scripts/health-check.sh
```

### Instalación Manual

```bash
# 1. Configurar dependencias
sudo apt-get update
sudo apt-get install -y docker.io docker-compose python3 python3-pip nodejs npm

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con configuraciones específicas

# 3. Crear estructura de directorios
mkdir -p data/{prometheus,grafana,elasticsearch,influxdb,redis}
mkdir -p logs reports models

# 4. Construir imágenes
docker-compose build

# 5. Iniciar servicios
docker-compose up -d

# 6. Configurar dashboards
# Acceder a http://localhost:3000 para configurar Grafana
```

### Configuración de Producción

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  # Configurar recursos específicos
  metrics-collector:
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '2.0'
        reservations:
          memory: 1G
          cpus: '1.0'
    
  # Configurar redes personalizadas
networks:
  monitoring:
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16

  # Configurar persistencia de volúmenes
volumes:
  prometheus_data:
    driver: local
  grafana_data:
    driver: local
    driver_opts:
      type: none
      device: /data/grafana
      o: bind
```

### Configuración de High Availability

```yaml
# Configuración de cluster Prometheus
global:
  external_labels:
    cluster: 'monitoring-cluster'
    replica: 'prometheus-1'  # prometheus-2 para réplica

rule_files:
  - "/etc/prometheus/rules/*.yml"

scrape_configs:
  - job_name: 'prometheus'
    static_configs:
      - targets:
          - 'prometheus-1:9090'
          - 'prometheus-2:9090'
    scrape_interval: 5s

# Configuración de load balancing
nginx:
  upstream monitoring_backend {
    server prometheus-1:9090;
    server prometheus-2:9090 backup;
  }
  
  server {
    listen 80;
    location /prometheus/ {
      proxy_pass http://monitoring_backend/;
    }
  }
```

## 📊 Monitoring y Alertas {#monitoring-alertas}

### Métricas Clave del Sistema

#### Métricas Técnicas
```prometheus
# Latencia por percentiles
http_request_duration_seconds{quantile="0.50"}
http_request_duration_seconds{quantile="0.95"}
http_request_duration_seconds{quantile="0.99"}

# Throughput
rate(http_requests_total[5m])

# Tasa de errores
rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m])

# Uso de recursos
container_cpu_usage_seconds_total
container_memory_usage_bytes
```

#### Métricas de Negocio
```prometheus
# Ingresos
rate(revenue_total[1h])

# Satisfacción del usuario
avg(user_satisfaction_score)

# Conversión
rate(transactions_total[5m])

# Disponibilidad
avg_over_time(up[24h]) * 100
```

### Reglas de Alertas Críticas

```yaml
# Alerta de Latencia Crítica
- alert: HighLatencyCritical
  expr: histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m])) > 2
  for: 5m
  labels:
    severity: critical
    escalation: immediate
  annotations:
    summary: "Latencia crítica detectada"
    description: "P99 Latencia: {{ $value }}s"
    runbook: "https://runbooks.company.com/high-latency"

# Alerta de Disponibilidad
- alert: ServiceAvailabilityCritical
  expr: avg_over_time(up[10m]) < 0.95
  for: 2m
  labels:
    severity: critical
    escalation: immediate
  annotations:
    summary: "Disponibilidad crítica"
    description: "Disponibilidad: {{ $value | humanizePercentage }}"

# Alerta de ML Anomalía
- alert: MLAnomalyDetection
  expr: ml_anomaly_score > 0.8
  for: 2m
  labels:
    severity: warning
    source: ml-prediction
  annotations:
    summary: "Anomalía detectada por ML"
    description: "Score: {{ $value }}, Confianza: {{ $labels.confidence }}"
```

### Escalamiento de Alertas

```python
class EscalationEngine:
    def __init__(self):
        self.escalation_policies = {
            'critical': {
                'level_1': {'delay': '0m', 'teams': ['oncall']},
                'level_2': {'delay': '5m', 'teams': ['management']},
                'level_3': {'delay': '15m', 'teams': ['executives']}
            },
            'warning': {
                'level_1': {'delay': '0m', 'teams': ['team-lead']},
                'level_2': {'delay': '30m', 'teams': ['manager']}
            }
        }
    
    async def process_escalation(self, alert):
        severity = alert['severity']
        escalation_policy = self.escalation_policies.get(severity)
        
        if not escalation_policy:
            return
        
        current_time = datetime.utcnow()
        alert_age = current_time - alert['created_at']
        
        for level, config in escalation_policy.items():
            delay_minutes = self.parse_delay(config['delay'])
            if alert_age.total_seconds() >= delay_minutes * 60:
                await self.escalate_alert(alert, level, config['teams'])
    
    async def escalate_alert(self, alert, level, teams):
        for team in teams:
            await self.send_notification(team, alert, level)
```

## 🔧 Troubleshooting {#troubleshooting}

### Problemas Comunes

#### 1. Servicios no inician
```bash
# Verificar logs
docker-compose logs [service-name]

# Verificar recursos
docker stats

# Verificar puertos
netstat -tlnp | grep [port]

# Reiniciar servicio específico
docker-compose restart [service-name]
```

#### 2. Métricas no se recolectan
```bash
# Verificar conectividad
curl http://localhost:9090/api/v1/targets

# Verificar configuración
cat config/prometheus/prometheus.yml

# Reiniciar collector
docker-compose restart core-metrics-collector
```

#### 3. Alertas ML no funcionan
```bash
# Verificar modelos
curl http://localhost:8083/models/status

# Verificar entrenamiento
docker-compose logs core-alerting-ml | grep training

# Reiniciar ML service
docker-compose restart core-alerting-ml
```

#### 4. Dashboard no carga
```bash
# Verificar dashboard webapp
curl http://localhost:8086

# Verificar Grafana
curl http://localhost:3000/api/health

# Reiniciar nginx
docker-compose restart monitoring-nginx
```

### Comandos de Diagnóstico

```bash
# Health check completo
./scripts/health-check.sh

# Verificar estado de todos los servicios
docker-compose ps

# Monitorear logs en tiempo real
docker-compose logs -f

# Verificar uso de recursos
docker stats --no-stream

# Verificar conectividad de red
docker network ls
docker network inspect global-monitoring-alerts_monitoring

# Backup de datos importantes
docker exec -it influxdb influx backup /backup /data
docker exec -it redis redis-cli --rdb /data/dump.rdb

# Restaurar configuración
cp config/backup/prometheus.yml config/prometheus/prometheus.yml
docker-compose restart prometheus
```

### Métricas de Performance

```bash
# CPU y memoria
docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"

# I/O de disco
iostat -x 1

# Red
iftop -i eth0

# Conectividad de red
ping -c 3 [service-hostname]

# Latencia a endpoints
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:8080/health
```

Este sistema proporciona una solución completa de observabilidad distribuida con capacidades avanzadas de ML y alertado inteligente para entornos multi-región empresariales.