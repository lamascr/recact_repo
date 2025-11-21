#!/usr/bin/env python3
"""
IoT Device Simulator for MQTT Broker Industrial
Simulates various industrial IoT devices for testing and demonstration
"""

import asyncio
import json
import random
import time
import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import threading
import logging

import paho.mqtt.client as mqtt
import requests
import redis
import psutil
from flask import Flask, jsonify, request
from prometheus_client import Counter, Gauge, Histogram, start_http_server
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# =====================================================
# Configuration
# =====================================================
CONFIG = {
    'brokers': os.getenv('MQTT_BROKERS', 'mqtt-broker-1:1883').split(','),
    'simulation_mode': os.getenv('SIMULATION_MODE', 'demo'),
    'device_count': int(os.getenv('DEVICE_COUNT', '50')),
    'message_interval': float(os.getenv('MESSAGE_INTERVAL', '5.0')),
    'redis_url': os.getenv('REDIS_URL', 'redis://localhost:6379'),
    'health_port': int(os.getenv('HEALTH_PORT', '8080')),
    'metrics_port': int(os.getenv('METRICS_PORT', '9090')),
}

# =====================================================
# Logging Configuration
# =====================================================
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('/app/logs/simulator.log')
    ]
)
logger = logging.getLogger(__name__)

# =====================================================
# Prometheus Metrics
# =====================================================
messages_sent = Counter('iot_simulator_messages_sent_total', 'Total messages sent by simulator')
messages_failed = Counter('iot_simulator_messages_failed_total', 'Total failed messages by simulator')
active_devices = Gauge('iot_simulator_active_devices', 'Number of active simulated devices')
devices_connected = Gauge('iot_simulator_devices_connected_total', 'Total devices connected')
message_rate = Gauge('iot_simulator_message_rate', 'Messages per second')
simulation_uptime = Gauge('iot_simulator_uptime_seconds', 'Simulator uptime in seconds')

# =====================================================
# Flask App for Health Checks
# =====================================================
app = Flask(__name__)

@app.route('/health')
def health_check():
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'active_devices': len(active_simulated_devices),
        'simulation_mode': CONFIG['simulation_mode']
    })

@app.route('/metrics')
def metrics():
    return jsonify({
        'messages_sent': messages_sent._value._value,
        'messages_failed': messages_failed._value._value,
        'active_devices': len(active_simulated_devices),
        'devices_connected': devices_connected._value._value,
        'message_rate': message_rate._value._value,
        'uptime': time.time() - start_time
    })

@app.route('/simulate/error')
def simulate_error():
    """Endpoint to simulate device errors"""
    device_id = request.args.get('device_id')
    if device_id and device_id in active_simulated_devices:
        device = active_simulated_devices[device_id]
        device.simulate_error()
        return jsonify({'status': 'error simulated', 'device_id': device_id})
    return jsonify({'error': 'Device not found'}), 404

@app.route('/simulate/offline')
def simulate_offline():
    """Endpoint to simulate device going offline"""
    device_id = request.args.get('device_id')
    if device_id and device_id in active_simulated_devices:
        device = active_simulated_devices[device_id]
        device.go_offline()
        return jsonify({'status': 'offline simulated', 'device_id': device_id})
    return jsonify({'error': 'Device not found'}), 404

# =====================================================
# Device Types and Templates
# =====================================================
DEVICE_TYPES = {
    'temperature_sensor': {
        'topics': ['factory/{plant}/line/{line}/station/{station}/sensor/{device}/data'],
        'data_template': {
            'temperature': {'min': 18, 'max': 35, 'unit': '°C'},
            'humidity': {'min': 30, 'max': 80, 'unit': '%'},
            'status': {'values': ['normal', 'warning', 'error'], 'prob': [0.85, 0.10, 0.05]}
        },
        'frequency': 10,  # seconds
        'qos': 1
    },
    'pressure_sensor': {
        'topics': ['factory/{plant}/line/{line}/station/{station}/sensor/{device}/data'],
        'data_template': {
            'pressure': {'min': 1.0, 'max': 10.0, 'unit': 'bar'},
            'status': {'values': ['normal', 'warning', 'error'], 'prob': [0.90, 0.08, 0.02]}
        },
        'frequency': 5,
        'qos': 1
    },
    'flow_sensor': {
        'topics': ['factory/{plant}/line/{line}/station/{station}/sensor/{device}/data'],
        'data_template': {
            'flow_rate': {'min': 0, 'max': 1000, 'unit': 'L/min'},
            'total_flow': {'min': 0, 'max': 100000, 'unit': 'L'},
            'status': {'values': ['normal', 'warning', 'error'], 'prob': [0.92, 0.06, 0.02]}
        },
        'frequency': 8,
        'qos': 1
    },
    'plc_controller': {
        'topics': ['factory/{plant}/line/{line}/machine/{device}/status'],
        'data_template': {
            'status': {'values': ['running', 'stopped', 'maintenance', 'error'], 'prob': [0.80, 0.10, 0.05, 0.05]},
            'cycle_time': {'min': 0.5, 'max': 5.0, 'unit': 's'},
            'production_count': {'min': 0, 'max': 10000},
            'error_code': {'values': [None, 'E001', 'E002', 'E003'], 'prob': [0.95, 0.02, 0.02, 0.01]}
        },
        'frequency': 15,
        'qos': 1
    },
    'hmi_terminal': {
        'topics': ['factory/{plant}/line/{line}/station/{station}/hmi/{device}/data'],
        'data_template': {
            'screen_active': {'values': ['main', 'alarms', 'settings', 'help'], 'prob': [0.60, 0.20, 0.15, 0.05]},
            'user_interactions': {'min': 0, 'max': 50},
            'response_time': {'min': 0.1, 'max': 3.0, 'unit': 's'}
        },
        'frequency': 20,
        'qos': 0
    },
    'vibration_sensor': {
        'topics': ['factory/{plant}/line/{line}/machine/{device}/sensors/vibration'],
        'data_template': {
            'vibration_level': {'min': 0, 'max': 10, 'unit': 'mm/s'},
            'frequency': {'min': 10, 'max': 1000, 'unit': 'Hz'},
            'status': {'values': ['normal', 'elevated', 'critical'], 'prob': [0.88, 0.10, 0.02]}
        },
        'frequency': 3,
        'qos': 2
    }
}

# =====================================================
# Simulated Device Class
# =====================================================
class SimulatedDevice:
    def __init__(self, device_id: str, device_type: str, location: Dict[str, str]):
        self.device_id = device_id
        self.device_type = device_type
        self.location = location
        self.mqtt_client = None
        self.is_connected = False
        self.is_error_state = False
        self.last_message_time = time.time()
        self.message_count = 0
        
        # Get device template
        self.template = DEVICE_TYPES[device_type]
        
        # Generate random parameters for this device
        self.device_specific_params = self._generate_device_params()
        
        logger.info(f"Created device {device_id} of type {device_type}")
    
    def _generate_device_params(self) -> Dict:
        """Generate device-specific parameters"""
        params = {}
        
        for param_name, param_config in self.template['data_template'].items():
            if 'values' in param_config:
                # Categorical parameter
                params[param_name] = {
                    'values': param_config['values'],
                    'probabilities': param_config['prob']
                }
            else:
                # Numeric parameter
                params[param_name] = {
                    'min': param_config['min'],
                    'max': param_config['max'],
                    'unit': param_config['unit'],
                    'trend': random.choice(['stable', 'increasing', 'decreasing', 'oscillating'])
                }
        
        return params
    
    def _connect_mqtt(self):
        """Connect to MQTT broker"""
        def on_connect(client, userdata, flags, rc):
            if rc == 0:
                self.is_connected = True
                devices_connected.inc()
                logger.info(f"Device {self.device_id} connected to MQTT broker")
            else:
                logger.error(f"Device {self.device_id} failed to connect to MQTT broker, return code: {rc}")
        
        def on_disconnect(client, userdata, rc):
            self.is_connected = False
            devices_connected.dec()
            logger.warning(f"Device {self.device_id} disconnected from MQTT broker")
        
        self.mqtt_client = mqtt.Client(client_id=f"sim_{self.device_id}")
        self.mqtt_client.on_connect = on_connect
        self.mqtt_client.on_disconnect = on_disconnect
        
        # Connect to first available broker
        for broker in CONFIG['brokers']:
            try:
                broker_host, broker_port = broker.split(':')
                self.mqtt_client.connect(broker_host, int(broker_port), 60)
                self.mqtt_client.loop_start()
                break
            except Exception as e:
                logger.warning(f"Failed to connect to {broker}: {e}")
                continue
    
    def _generate_data(self) -> Dict:
        """Generate sensor data based on device type and parameters"""
        data = {
            'device_id': self.device_id,
            'device_type': self.device_type,
            'timestamp': datetime.utcnow().isoformat(),
            'location': self.location.copy(),
            'status': 'online'
        }
        
        # Generate data for each parameter
        for param_name, param_config in self.device_specific_params.items():
            if 'values' in param_config:
                # Categorical parameter
                value = random.choices(
                    param_config['values'],
                    weights=param_config['probabilities']
                )[0]
                data[param_name] = value
            else:
                # Numeric parameter with trend
                base_value = random.uniform(param_config['min'], param_config['max'])
                
                # Apply trend
                if param_config['trend'] == 'increasing':
                    trend_factor = min(1.2, 1 + (time.time() - start_time) / 1000)
                    base_value *= trend_factor
                elif param_config['trend'] == 'decreasing':
                    trend_factor = max(0.8, 1 - (time.time() - start_time) / 2000)
                    base_value *= trend_factor
                elif param_config['trend'] == 'oscillating':
                    base_value += random.uniform(-2, 2)
                
                # Add some noise
                noise = random.uniform(-0.1, 0.1) * base_value
                final_value = base_value + noise
                
                # Ensure bounds
                final_value = max(param_config['min'], 
                                min(param_config['max'], final_value))
                
                data[param_name] = round(final_value, 2)
        
        # Add some device-specific calculations
        if self.device_type == 'flow_sensor':
            # Calculate flow efficiency
            data['efficiency'] = round((data['flow_rate'] / 1000) * 100, 1)
        
        elif self.device_type == 'plc_controller':
            # Calculate OEE (Overall Equipment Effectiveness)
            cycle_time = data.get('cycle_time', 1.0)
            planned_cycle_time = 2.0  # minutes per cycle
            data['oee'] = round((planned_cycle_time / (cycle_time * 60)) * 100, 1)
        
        return data
    
    def publish_data(self):
        """Publish sensor data to MQTT topics"""
        if not self.is_connected or self.is_error_state:
            return
        
        try:
            data = self._generate_data()
            
            # Generate topics
            for topic_template in self.template['topics']:
                topic = topic_template.format(**self.location, device=self.device_id)
                
                # Publish message
                result = self.mqtt_client.publish(
                    topic,
                    json.dumps(data),
                    qos=self.template['qos'],
                    retain=False
                )
                
                if result.rc == mqtt.MQTT_ERR_SUCCESS:
                    self.message_count += 1
                    messages_sent.inc()
                    self.last_message_time = time.time()
                else:
                    messages_failed.inc()
                    logger.error(f"Failed to publish message for {self.device_id}")
        
        except Exception as e:
            messages_failed.inc()
            logger.error(f"Error publishing data for {self.device_id}: {e}")
    
    def simulate_error(self):
        """Simulate device error condition"""
        self.is_error_state = True
        logger.warning(f"Device {self.device_id} simulating error condition")
    
    def go_offline(self):
        """Simulate device going offline"""
        if self.mqtt_client:
            self.mqtt_client.disconnect()
        logger.info(f"Device {self.device_id} going offline")
    
    def recover(self):
        """Recover from error state"""
        self.is_error_state = False
        logger.info(f"Device {self.device_id} recovering from error")
    
    def start(self):
        """Start the device simulation"""
        self._connect_mqtt()
        
        # Run message publishing loop
        while True:
            try:
                if not self.is_error_state:
                    self.publish_data()
                
                # Wait for next message based on device frequency
                sleep_time = self.template['frequency'] + random.uniform(-1, 1)
                sleep_time = max(1, sleep_time)  # Minimum 1 second
                
                time.sleep(sleep_time)
                
            except Exception as e:
                logger.error(f"Error in device {self.device_id} simulation: {e}")
                time.sleep(5)  # Wait before retrying

# =====================================================
# Simulator Manager
# =====================================================
class IoTSimulatorManager:
    def __init__(self):
        self.devices: List[SimulatedDevice] = []
        self.running = False
        self.redis_client = None
        
        # Setup Redis connection
        try:
            self.redis_client = redis.from_url(CONFIG['redis_url'])
            self.redis_client.ping()
            logger.info("Connected to Redis")
        except Exception as e:
            logger.warning(f"Failed to connect to Redis: {e}")
    
    def generate_device_locations(self, count: int) -> List[Dict[str, str]]:
        """Generate realistic device locations"""
        locations = []
        plants = ['plant-01', 'plant-02', 'plant-03']
        lines_per_plant = ['A', 'B', 'C', 'D']
        stations_per_line = [f'station-{i:02d}' for i in range(1, 11)]
        
        for i in range(count):
            plant = random.choice(plants)
            line = random.choice(lines_per_plant)
            station = random.choice(stations_per_line)
            
            locations.append({
                'plant': plant,
                'line': line,
                'station': station
            })
        
        return locations
    
    def create_devices(self):
        """Create simulated devices"""
        locations = self.generate_device_locations(CONFIG['device_count'])
        
        for i, location in enumerate(locations):
            # Select device type based on distribution
            device_type = random.choices(
                list(DEVICE_TYPES.keys()),
                weights=[0.4, 0.2, 0.15, 0.15, 0.05, 0.05]  # More temperature sensors
            )[0]
            
            device_id = f"{device_type}-{i+1:03d}"
            device = SimulatedDevice(device_id, device_type, location)
            
            self.devices.append(device)
            active_simulated_devices[device_id] = device
        
        logger.info(f"Created {len(self.devices)} simulated devices")
        active_devices.set(len(self.devices))
    
    def start_device_threads(self):
        """Start device simulation in separate threads"""
        self.running = True
        
        for device in self.devices:
            thread = threading.Thread(target=device.start, daemon=True)
            thread.start()
            time.sleep(0.1)  # Stagger startup
        
        logger.info("Started all device simulation threads")
    
    def run_simulation(self):
        """Run the complete simulation"""
        logger.info("Starting IoT Device Simulator")
        logger.info(f"Configuration: {CONFIG}")
        
        # Create devices
        self.create_devices()
        
        # Start device simulation
        self.start_device_threads()
        
        # Keep simulation running
        try:
            while self.running:
                time.sleep(10)
                
                # Update metrics
                uptime = time.time() - start_time
                simulation_uptime.set(uptime)
                
                # Calculate message rate
                total_messages = sum(device.message_count for device in self.devices)
                current_rate = total_messages / uptime if uptime > 0 else 0
                message_rate.set(current_rate)
                
                # Log periodic stats
                if int(uptime) % 300 == 0:  # Every 5 minutes
                    logger.info(f"Simulation running for {uptime/60:.1f} minutes")
                    logger.info(f"Active devices: {len(self.devices)}")
                    logger.info(f"Total messages: {total_messages}")
                    logger.info(f"Message rate: {current_rate:.2f} msg/sec")
                
        except KeyboardInterrupt:
            logger.info("Received interrupt signal")
        finally:
            self.running = False
            logger.info("IoT Device Simulator stopped")

# =====================================================
# Global Variables
# =====================================================
active_simulated_devices: Dict[str, SimulatedDevice] = {}
start_time = time.time()

# =====================================================
# Main Function
# =====================================================
async def main():
    """Main function to run the IoT simulator"""
    
    # Start Prometheus metrics server
    start_http_server(CONFIG['metrics_port'])
    logger.info(f"Prometheus metrics server started on port {CONFIG['metrics_port']}")
    
    # Start Flask app in separate thread
    def run_flask():
        app.run(host='0.0.0.0', port=CONFIG['health_port'], debug=False)
    
    flask_thread = threading.Thread(target=run_flask, daemon=True)
    flask_thread.start()
    logger.info(f"Health check server started on port {CONFIG['health_port']}")
    
    # Run the simulator
    simulator = IoTSimulatorManager()
    simulator.run_simulation()

if __name__ == "__main__":
    asyncio.run(main())
