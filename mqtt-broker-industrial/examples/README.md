# MQTT Broker Industrial - Code Examples
# Usage examples for different programming languages and platforms

## 📱 Python Examples

### Basic MQTT Client
```python
import paho.mqtt.client as mqtt
import json
import time
from datetime import datetime

# MQTT Configuration
BROKER_HOST = "mqtt-broker-1"
BROKER_PORT = 1883
CLIENT_ID = "python-sensor-001"
USERNAME = "sensor-001"
PASSWORD = "sensor001"

# Callback functions
def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print("Connected to MQTT broker")
        # Subscribe to commands
        client.subscribe(f"commands/factory/+/line/+/machine/{CLIENT_ID}/#")
        # Publish initial status
        client.publish(f"factory/plant-01/line/A/station/01/sensor/{CLIENT_ID}/status", 
                      json.dumps({"status": "online", "timestamp": datetime.utcnow().isoformat()}))
    else:
        print(f"Connection failed with code {rc}")

def on_message(client, userdata, msg):
    topic = msg.topic
    payload = msg.payload.decode()
    
    if topic.startswith("commands/"):
        # Handle commands
        command_data = json.loads(payload)
        handle_command(command_data)
        
        # Respond to command
        client.publish(f"factory/plant-01/line/A/station/01/sensor/{CLIENT_ID}/response", 
                      json.dumps({"command": command_data, "status": "executed", "timestamp": datetime.utcnow().isoformat()}))

def handle_command(command):
    print(f"Executing command: {command}")
    # Implement command logic here

# Data generation
def generate_sensor_data():
    return {
        "temperature": round(20 + (time.time() % 10), 2),
        "humidity": round(50 + (time.time() % 20), 2),
        "pressure": round(1013 + (time.time() % 10), 2),
        "timestamp": datetime.utcnow().isoformat(),
        "device_id": CLIENT_ID,
        "status": "normal"
    }

# Main client setup
client = mqtt.Client(CLIENT_ID)
client.username_pw_set(USERNAME, PASSWORD)
client.on_connect = on_connect
client.on_message = on_message

# Connect and start loop
client.connect(BROKER_HOST, BROKER_PORT, 60)
client.loop_start()

# Main loop
try:
    while True:
        # Generate and publish sensor data
        data = generate_sensor_data()
        topic = f"factory/plant-01/line/A/station/01/sensor/{CLIENT_ID}/data"
        client.publish(topic, json.dumps(data), qos=1)
        
        # Wait before next reading
        time.sleep(5)
        
except KeyboardInterrupt:
    print("Shutting down...")
    client.loop_stop()
    client.disconnect()
```

### Async MQTT Client
```python
import asyncio
import json
from datetime import datetime
from hbmqtt.client import MQTTClient, ClientException
from hbmqtt.session import Session

class AsyncMQTTClient:
    def __init__(self, broker_url, client_id):
        self.client = MQTTClient(client_id=client_id)
        self.broker_url = broker_url
        self.client_id = client_id
        
    async def connect(self):
        await self.client.connect(self.broker_url)
        print(f"Connected to {self.broker_url}")
        
        # Subscribe to commands
        await self.client.subscribe([
            (f"commands/factory/+/line/+/machine/{self.client_id}/#", 1),
            (f"factory/+/inventory/+/alerts", 1)
        ])
        
    async def publish_sensor_data(self, data, plant="plant-01", line="A", station="01"):
        topic = f"factory/{plant}/line/{line}/station/{station}/sensor/{self.client_id}/data"
        await self.client.publish(topic, json.dumps(data).encode(), qos=1)
        
    async def listen_for_commands(self):
        while True:
            try:
                message = await self.client.deliver_message()
                topic = message.topic
                payload = json.loads(message.payload.decode())
                
                print(f"Received command on {topic}: {payload}")
                await self.handle_command(payload, topic)
                
            except ClientException as ce:
                print(f"Client exception: {ce}")
                
    async def handle_command(self, command, topic):
        # Process command
        response = {
            "command": command,
            "status": "processed",
            "timestamp": datetime.utcnow().isoformat()
        }
        
        # Publish response
        response_topic = topic.replace("commands/", "responses/")
        await self.client.publish(response_topic, json.dumps(response).encode())

# Usage
async def main():
    client = AsyncMQTTClient("mqtt://mqtt-broker-1:1883", "async-sensor-001")
    await client.connect()
    
    # Start listening for commands in background
    listener_task = asyncio.create_task(client.listen_for_commands())
    
    # Publish sensor data periodically
    while True:
        data = {
            "temperature": 23.5,
            "humidity": 45.2,
            "timestamp": datetime.utcnow().isoformat()
        }
        
        await client.publish_sensor_data(data)
        await asyncio.sleep(5)

if __name__ == "__main__":
    asyncio.run(main())
```

## ☕ Java Examples

### Spring Boot Integration
```java
import org.eclipse.paho.client.mqttv3.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class MQTTService {
    
    @Value("${mqtt.broker.host}")
    private String brokerHost;
    
    @Value("${mqtt.broker.port}")
    private int brokerPort;
    
    private MqttClient mqttClient;
    
    @PostConstruct
    public void init() {
        try {
            String clientId = "java-sensor-" + System.currentTimeMillis();
            mqttClient = new MqttClient(
                "tcp://" + brokerHost + ":" + brokerPort,
                clientId
            );
            
            // Set callback
            mqttClient.setCallback(new MqttCallback() {
                @Override
                public void connectionLost(Throwable cause) {
                    System.out.println("Connection lost: " + cause.getMessage());
                }
                
                @Override
                public void messageArrived(String topic, MqttMessage message) throws Exception {
                    handleMessage(topic, new String(message.getPayload()));
                }
                
                @Override
                public void deliveryComplete(IMqttDeliveryToken token) {
                    System.out.println("Message delivered: " + token.getMessageId());
                }
            });
            
            // Connect
            MqttConnectOptions options = new MqttConnectOptions();
            options.setCleanSession(true);
            options.setKeepAliveInterval(60);
            options.setAutomaticReconnect(true);
            options.setUsername("java-sensor");
            options.setPassword("java123".toCharArray());
            
            mqttClient.connect(options);
            System.out.println("Connected to MQTT broker");
            
            // Subscribe to commands
            mqttClient.subscribe("commands/factory/+/line/+/machine/+/commands/#");
            
        } catch (MqttException e) {
            throw new RuntimeException("Failed to initialize MQTT client", e);
        }
    }
    
    public void publishSensorData(String plant, String line, String station, 
                                String sensorId, SensorData data) {
        try {
            String topic = String.format("factory/%s/line/%s/station/%s/sensor/%s/data",
                                       plant, line, station, sensorId);
            
            MqttMessage message = new MqttMessage();
            message.setPayload(serialize(data));
            message.setQos(1);
            message.setRetained(false);
            
            mqttClient.publish(topic, message);
            
        } catch (MqttException e) {
            throw new RuntimeException("Failed to publish sensor data", e);
        }
    }
    
    private void handleMessage(String topic, String payload) {
        // Handle incoming commands
        if (topic.startsWith("commands/")) {
            Command command = deserialize(payload, Command.class);
            executeCommand(command);
        }
    }
    
    private void executeCommand(Command command) {
        // Implement command execution logic
        System.out.println("Executing command: " + command.getType());
    }
    
    private byte[] serialize(Object obj) {
        // JSON serialization
        return new com.fasterxml.jackson.databind.ObjectMapper()
            .writeValueAsBytes(obj);
    }
    
    private <T> T deserialize(String json, Class<T> clazz) {
        return new com.fasterxml.jackson.databind.ObjectMapper()
            .readValue(json, clazz);
    }
}

// Sensor Data Model
public class SensorData {
    private String deviceId;
    private double temperature;
    private double humidity;
    private double pressure;
    private String status;
    private String timestamp;
    
    // Getters and setters
}
```

### JavaFX Dashboard
```java
import javafx.application.Application;
import javafx.collections.FXCollections;
import javafx.geometry.Insets;
import javafx.scene.Scene;
import javafx.scene.control.TableColumn;
import javafx.scene.control.TableView;
import javafx.scene.control.cell.PropertyValueFactory;
import javafx.scene.layout.BorderPane;
import javafx.stage.Stage;
import org.eclipse.paho.client.mqttv3.*;

public class MQTTDashboard extends Application {
    
    private TableView<SensorReading> tableView;
    private ObservableList<SensorReading> data = FXCollections.observableArrayList();
    
    @Override
    public void start(Stage primaryStage) {
        BorderPane root = new BorderPane();
        root.setPadding(new Insets(10));
        
        // Create table
        tableView = new TableView<>();
        tableView.setItems(data);
        
        // Create columns
        TableColumn<SensorReading, String> deviceCol = new TableColumn<>("Device ID");
        deviceCol.setCellValueFactory(new PropertyValueFactory<>("deviceId"));
        
        TableColumn<SensorReading, Double> tempCol = new TableColumn<>("Temperature");
        tempCol.setCellValueFactory(new PropertyValueFactory<>("temperature"));
        
        TableColumn<SensorReading, Double> humidityCol = new TableColumn<>("Humidity");
        humidityCol.setCellValueFactory(new PropertyValueFactory<>("humidity"));
        
        TableColumn<SensorReading, String> timestampCol = new TableColumn<>("Timestamp");
        timestampCol.setCellValueFactory(new PropertyValueFactory<>("timestamp"));
        
        tableView.getColumns().addAll(deviceCol, tempCol, humidityCol, timestampCol);
        root.setCenter(tableView);
        
        Scene scene = new Scene(root, 800, 600);
        primaryStage.setScene(scene);
        primaryStage.setTitle("MQTT Industrial Dashboard");
        primaryStage.show();
        
        // Initialize MQTT connection
        initializeMQTT();
    }
    
    private void initializeMQTT() {
        try {
            MqttClient mqttClient = new MqttClient(
                "tcp://mqtt-broker-1:1883",
                "javafx-dashboard"
            );
            
            mqttClient.setCallback(new MqttCallback() {
                @Override
                public void messageArrived(String topic, MqttMessage message) {
                    if (topic.contains("/data")) {
                        SensorReading reading = parseMessage(topic, message);
                        Platform.runLater(() -> data.add(reading));
                    }
                }
                
                // ... other callback methods
            });
            
            mqttClient.connect();
            mqttClient.subscribe("factory/+/line/+/station/+/sensor/+/data");
            
        } catch (MqttException e) {
            e.printStackTrace();
        }
    }
    
    private SensorReading parseMessage(String topic, MqttMessage message) {
        // Parse MQTT message to SensorReading object
        return new SensorReading(/* parsed data */);
    }
    
    public static void main(String[] args) {
        launch(args);
    }
}

public class SensorReading {
    private String deviceId;
    private double temperature;
    private double humidity;
    private String timestamp;
    
    // Constructor, getters and setters
}
```

## 🐹 Go Examples

### Basic MQTT Client
```go
package main

import (
    "encoding/json"
    "fmt"
    "log"
    "time"
    
    "github.com/eclipse/paho.mqtt.golang"
)

type SensorData struct {
    DeviceID    string  `json:"device_id"`
    Temperature float64 `json:"temperature"`
    Humidity    float64 `json:"humidity"`
    Pressure    float64 `json:"pressure"`
    Status      string  `json:"status"`
    Timestamp   string  `json:"timestamp"`
}

type Command struct {
    Type        string `json:"type"`
    Parameters  map[string]interface{} `json:"parameters"`
    Timestamp   string `json:"timestamp"`
}

func main() {
    // MQTT client options
    opts := mqtt.NewClientOptions()
    opts.AddBroker("mqtt://mqtt-broker-1:1883")
    opts.SetClientID("go-sensor-001")
    opts.SetUsername("go-sensor")
    opts.SetPassword("go123")
    opts.SetKeepAlive(60 * time.Second)
    opts.SetPingTimeout(10 * time.Second)
    
    // Set callback handlers
    opts.OnConnect = func(c mqtt.Client) {
        fmt.Println("Connected to MQTT broker")
        
        // Subscribe to commands
        token := c.Subscribe("commands/factory/+/line/+/machine/+/commands/#", 1, messageHandler)
        if token.Wait() && token.Error() != nil {
            log.Fatal(token.Error())
        }
    }
    
    opts.OnConnectionLost = func(c mqtt.Client, err error) {
        log.Printf("Connection lost: %v", err)
    }
    
    // Create client
    client := mqtt.NewClient(opts)
    
    // Connect
    if token := client.Connect(); token.Wait() && token.Error() != nil {
        log.Fatal(token.Error())
    }
    
    // Publish sensor data periodically
    publishSensorData(client)
}

func messageHandler(client mqtt.Client, msg mqtt.Message) {
    var command Command
    if err := json.Unmarshal(msg.Payload(), &command); err != nil {
        log.Printf("Error parsing command: %v", err)
        return
    }
    
    fmt.Printf("Received command: %s\n", command.Type)
    handleCommand(command)
}

func handleCommand(command Command) {
    // Implement command handling logic
    switch command.Type {
    case "start":
        fmt.Println("Starting sensor...")
    case "stop":
        fmt.Println("Stopping sensor...")
    case "calibrate":
        fmt.Println("Calibrating sensor...")
    default:
        fmt.Printf("Unknown command: %s\n", command.Type)
    }
}

func publishSensorData(client mqtt.Client) {
    ticker := time.NewTicker(5 * time.Second)
    defer ticker.Stop()
    
    for {
        select {
        case <-ticker.C:
            data := SensorData{
                DeviceID:    "go-sensor-001",
                Temperature: 20.0 + (time.Now().Unix() % 10),
                Humidity:    50.0 + (time.Now().Unix() % 20),
                Pressure:    1013.0 + (time.Now().Unix() % 10),
                Status:      "normal",
                Timestamp:   time.Now().UTC().Format(time.RFC3339),
            }
            
            payload, err := json.Marshal(data)
            if err != nil {
                log.Printf("Error marshaling data: %v", err)
                continue
            }
            
            topic := "factory/plant-01/line/A/station/01/sensor/go-sensor-001/data"
            token := client.Publish(topic, 1, false, payload)
            
            if token.Wait() && token.Error() != nil {
                log.Printf("Error publishing data: %v", token.Error())
            }
        }
    }
}
```

## 📱 JavaScript/Node.js Examples

### Node.js MQTT Client
```javascript
const mqtt = require('mqtt');
const express = require('express');
const WebSocket = require('ws');

// MQTT Configuration
const MQTT_BROKER = 'mqtt://mqtt-broker-1:1883';
const CLIENT_ID = 'nodejs-sensor-' + Math.random().toString(16).substr(2, 8);

// Connect to MQTT broker
const client = mqtt.connect(MQTT_BROKER, {
  clientId: CLIENT_ID,
  username: 'nodejs-sensor',
  password: 'nodejs123',
  keepalive: 60,
  clean: true
});

// MQTT Event Handlers
client.on('connect', () => {
  console.log('Connected to MQTT broker');
  
  // Subscribe to commands
  client.subscribe('commands/factory/+/line/+/machine/+/commands/#');
  
  // Publish initial status
  publishSensorStatus('online');
});

client.on('error', (error) => {
  console.error('MQTT error:', error);
});

client.on('message', (topic, message) => {
  try {
    const command = JSON.parse(message.toString());
    console.log(`Received command on ${topic}:`, command);
    handleCommand(command, topic);
  } catch (error) {
    console.error('Error parsing message:', error);
  }
});

// WebSocket Server for Real-time Dashboard
const app = express();
const server = app.listen(3000, () => {
  console.log('HTTP server running on port 3000');
});

const wss = new WebSocket.Server({ server });

// Connected WebSocket clients
const wsClients = new Set();

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('WebSocket client connected');
  wsClients.add(ws);
  
  ws.on('close', () => {
    wsClients.delete(ws);
  });
  
  // Send recent sensor data
  sendRecentData(ws);
});

// Sensor Data Generation
function generateSensorData() {
  return {
    deviceId: CLIENT_ID,
    temperature: 20 + (Date.now() % 10),
    humidity: 50 + (Date.now() % 20),
    pressure: 1013 + (Date.now() % 10),
    status: 'normal',
    timestamp: new Date().toISOString()
  };
}

function publishSensorData() {
  const data = generateSensorData();
  const topic = `factory/plant-01/line/A/station/01/sensor/${CLIENT_ID}/data`;
  
  client.publish(topic, JSON.stringify(data), { qos: 1 }, (error) => {
    if (error) {
      console.error('Error publishing data:', error);
    }
  });
  
  // Broadcast to WebSocket clients
  broadcastToWebSocketClients(data);
}

function publishSensorStatus(status) {
  const statusData = {
    deviceId: CLIENT_ID,
    status: status,
    timestamp: new Date().toISOString()
  };
  
  const topic = `factory/plant-01/line/A/station/01/sensor/${CLIENT_ID}/status`;
  client.publish(topic, JSON.stringify(statusData), { qos: 1 });
}

function handleCommand(command, topic) {
  console.log('Handling command:', command);
  
  // Update sensor based on command
  switch (command.type) {
    case 'start':
      publishSensorStatus('online');
      break;
    case 'stop':
      publishSensorStatus('offline');
      break;
    case 'calibrate':
      publishSensorStatus('calibrating');
      setTimeout(() => publishSensorStatus('online'), 5000);
      break;
    default:
      console.log('Unknown command:', command.type);
  }
  
  // Send command response
  const responseTopic = topic.replace('commands/', 'responses/');
  const response = {
    command: command,
    status: 'executed',
    timestamp: new Date().toISOString()
  };
  
  client.publish(responseTopic, JSON.stringify(response));
}

function broadcastToWebSocketClients(data) {
  const message = JSON.stringify({
    type: 'sensor_data',
    data: data
  });
  
  wsClients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

function sendRecentData(ws) {
  // Send recent sensor readings
  for (let i = 0; i < 10; i++) {
    const data = {
      deviceId: CLIENT_ID,
      temperature: 20 + Math.random() * 10,
      humidity: 50 + Math.random() * 20,
      pressure: 1013 + Math.random() * 10,
      status: 'normal',
      timestamp: new Date(Date.now() - i * 5000).toISOString()
    };
    
    ws.send(JSON.stringify({
      type: 'sensor_data',
      data: data
    }));
  }
}

// Main loop - publish sensor data every 5 seconds
setInterval(publishSensorData, 5000);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    clientId: CLIENT_ID,
    mqttConnected: client.connected,
    wsClients: wsClients.size,
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  publishSensorStatus('offline');
  client.end();
  server.close(() => {
    process.exit(0);
  });
});
```

### Browser WebSocket Client
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MQTT Industrial Dashboard</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .dashboard {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 20px;
        }
        .device-card {
            background: white;
            border-radius: 8px;
            padding: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .status-indicator {
            display: inline-block;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            margin-right: 8px;
        }
        .status-online { background-color: #4CAF50; }
        .status-offline { background-color: #f44336; }
        .status-warning { background-color: #ff9800; }
        .metric {
            margin: 10px 0;
        }
        .metric-label {
            font-weight: bold;
            color: #666;
        }
        .metric-value {
            font-size: 1.2em;
            color: #333;
        }
        .timestamp {
            font-size: 0.8em;
            color: #999;
        }
    </style>
</head>
<body>
    <h1>MQTT Industrial Dashboard</h1>
    
    <div class="dashboard" id="dashboard">
        <!-- Device cards will be populated dynamically -->
    </div>

    <script>
        class MQTTDashboard {
            constructor() {
                this.devices = new Map();
                this.wsConnection = null;
                this.init();
            }
            
            init() {
                this.connectWebSocket();
                this.setupEventListeners();
            }
            
            connectWebSocket() {
                const wsUrl = 'ws://localhost:3000';
                this.wsConnection = new WebSocket(wsUrl);
                
                this.wsConnection.onopen = () => {
                    console.log('Connected to WebSocket server');
                    this.updateConnectionStatus('online');
                };
                
                this.wsConnection.onclose = () => {
                    console.log('WebSocket connection closed');
                    this.updateConnectionStatus('offline');
                    // Attempt to reconnect after 5 seconds
                    setTimeout(() => this.connectWebSocket(), 5000);
                };
                
                this.wsConnection.onmessage = (event) => {
                    const message = JSON.parse(event.data);
                    this.handleMessage(message);
                };
                
                this.wsConnection.onerror = (error) => {
                    console.error('WebSocket error:', error);
                    this.updateConnectionStatus('error');
                };
            }
            
            handleMessage(message) {
                switch (message.type) {
                    case 'sensor_data':
                        this.updateDeviceData(message.data);
                        break;
                    case 'alert':
                        this.showAlert(message.data);
                        break;
                }
            }
            
            updateDeviceData(deviceData) {
                const { deviceId, temperature, humidity, pressure, status, timestamp } = deviceData;
                
                if (!this.devices.has(deviceId)) {
                    this.devices.set(deviceId, {
                        deviceId,
                        temperature: 0,
                        humidity: 0,
                        pressure: 0,
                        status: 'unknown',
                        timestamp: null
                    });
                    this.createDeviceCard(deviceId);
                }
                
                const device = this.devices.get(deviceId);
                Object.assign(device, { temperature, humidity, pressure, status, timestamp });
                
                this.updateDeviceCard(deviceId, device);
            }
            
            createDeviceCard(deviceId) {
                const dashboard = document.getElementById('dashboard');
                const card = document.createElement('div');
                card.className = 'device-card';
                card.id = `device-${deviceId}`;
                card.innerHTML = `
                    <h3>
                        <span class="status-indicator status-offline" id="status-${deviceId}"></span>
                        Device: ${deviceId}
                    </h3>
                    <div class="metric">
                        <div class="metric-label">Temperature:</div>
                        <div class="metric-value" id="temp-${deviceId}">-- °C</div>
                    </div>
                    <div class="metric">
                        <div class="metric-label">Humidity:</div>
                        <div class="metric-value" id="humidity-${deviceId}">-- %</div>
                    </div>
                    <div class="metric">
                        <div class="metric-label">Pressure:</div>
                        <div class="metric-value" id="pressure-${deviceId}">-- hPa</div>
                    </div>
                    <div class="timestamp" id="timestamp-${deviceId}">--</div>
                `;
                dashboard.appendChild(card);
            }
            
            updateDeviceCard(deviceId, device) {
                // Update status indicator
                const statusIndicator = document.getElementById(`status-${deviceId}`);
                statusIndicator.className = `status-indicator status-${device.status}`;
                
                // Update metrics
                document.getElementById(`temp-${deviceId}`).textContent = `${device.temperature.toFixed(1)} °C`;
                document.getElementById(`humidity-${deviceId}`).textContent = `${device.humidity.toFixed(1)} %`;
                document.getElementById(`pressure-${deviceId}`).textContent = `${device.pressure.toFixed(1)} hPa`;
                document.getElementById(`timestamp-${deviceId}`).textContent = new Date(device.timestamp).toLocaleString();
            }
            
            updateConnectionStatus(status) {
                // Update connection status indicator
                console.log(`Connection status: ${status}`);
            }
            
            showAlert(alertData) {
                // Show alert notification
                console.log('Alert:', alertData);
                
                // Create alert element
                const alertDiv = document.createElement('div');
                alertDiv.style.cssText = `
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: ${alertData.severity === 'critical' ? '#f44336' : '#ff9800'};
                    color: white;
                    padding: 15px;
                    border-radius: 5px;
                    z-index: 1000;
                `;
                alertDiv.textContent = `${alertData.type}: ${alertData.message}`;
                
                document.body.appendChild(alertDiv);
                
                // Remove alert after 5 seconds
                setTimeout(() => {
                    document.body.removeChild(alertDiv);
                }, 5000);
            }
            
            setupEventListeners() {
                // Handle page visibility changes
                document.addEventListener('visibilitychange', () => {
                    if (document.hidden) {
                        console.log('Page hidden, reducing update frequency');
                    } else {
                        console.log('Page visible, resuming normal updates');
                    }
                });
            }
        }
        
        // Initialize dashboard when page loads
        document.addEventListener('DOMContentLoaded', () => {
            new MQTTDashboard();
        });
    </script>
</body>
</html>
```

## 🔧 Testing and Development

### Load Testing Script
```bash
#!/bin/bash

# MQTT Load Testing Script
# Tests the broker with multiple concurrent clients

BROKER="mqtt-broker-1"
PORT="1883"
CLIENT_COUNT=100
MESSAGES_PER_CLIENT=100
TOPIC_PREFIX="test/load"

echo "Starting MQTT load test..."
echo "Broker: $BROKER:$PORT"
echo "Clients: $CLIENT_COUNT"
echo "Messages per client: $MESSAGES_PER_CLIENT"

# Function to run a client
run_client() {
    local client_id=$1
    local topic="${TOPIC_PREFIX}/${client_id}"
    
    for i in $(seq 1 $MESSAGES_PER_CLIENT); do
        mosquitto_pub -h $BROKER -p $PORT -t $topic \
                     -m "Message $i from client $client_id" -q 1 -d
        sleep 0.1
    done
}

# Start clients in background
for i in $(seq 1 $CLIENT_COUNT); do
    run_client $i &
done

# Wait for all clients to finish
wait

echo "Load test completed"
```

---

**📚 Estos ejemplos demuestran la integración completa con el MQTT Broker Industrial implementado.**
