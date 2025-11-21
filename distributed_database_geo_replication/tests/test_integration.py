#!/usr/bin/env python3
"""
Tests de Integración para Sistema de Base de Datos Distribuida
Tests completos para validar funcionalidad del sistema
"""

import unittest
import sys
import os
import time
import tempfile
import shutil
from unittest.mock import Mock, patch, MagicMock
import psycopg2
from psycopg2.extras import RealDictCursor

# Agregar directorio src al path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

from monitoring.health_check import HealthCheckManager
from sharding.shard_manager import ShardManager
from backup.backup_manager import BackupManager
from conflict_resolution.conflict_manager import ConflictManager
from query_optimization.query_optimizer import QueryOptimizer
from replication.replication_manager import ReplicationManager, ReplicationMode

class TestHealthCheckManager(unittest.TestCase):
    """Tests para el HealthCheckManager"""
    
    def setUp(self):
        """Configuración inicial de tests"""
        self.temp_dir = tempfile.mkdtemp()
        self.health_manager = HealthCheckManager(
            log_file=os.path.join(self.temp_dir, 'health.log'),
            report_file=os.path.join(self.temp_dir, 'health_report.json')
        )
    
    def tearDown(self):
        """Limpieza después de tests"""
        shutil.rmtree(self.temp_dir, ignore_errors=True)
    
    @patch('psycopg2.connect')
    def test_database_connection_check(self, mock_connect):
        """Test de verificación de conexión a base de datos"""
        # Mock de conexión exitosa
        mock_conn = Mock()
        mock_cursor = Mock()
        mock_cursor.fetchone.return_value = (123.45,)
        mock_conn.cursor.return_value.__enter__.return_value = mock_cursor
        mock_connect.return_value = mock_conn
        
        # Ejecutar test
        result = self.health_manager.check_connection("test_db", "localhost", 5432)
        
        # Verificar resultado
        self.assertTrue(result['success'])
        self.assertEqual(result['response_time'], 123.45)
    
    @patch('psycopg2.connect')
    def test_connection_failure(self, mock_connect):
        """Test de fallo de conexión"""
        # Mock de conexión que falla
        mock_connect.side_effect = psycopg2.Error("Connection failed")
        
        # Ejecutar test
        result = self.health_manager.check_connection("test_db", "localhost", 5432)
        
        # Verificar resultado
        self.assertFalse(result['success'])
        self.assertIn("Connection failed", result['error'])
    
    def test_check_replication_lag(self):
        """Test de verificación de lag de replicación"""
        # Mock de cursor
        mock_cursor = Mock()
        mock_cursor.fetchone.return_value = (100.5,)  # 100.5 segundos de lag
        
        with patch.object(self.health_manager, '_execute_query', return_value=mock_cursor):
            result = self.health_manager.check_replication_lag("test_connection")
            
            self.assertIsInstance(result, dict)
            self.assertIn('lag_seconds', result)

class TestShardManager(unittest.TestCase):
    """Tests para el ShardManager"""
    
    def setUp(self):
        """Configuración inicial de tests"""
        self.temp_dir = tempfile.mkdtemp()
        self.config_file = os.path.join(self.temp_dir, 'test_config.json')
        
        # Configuración de prueba
        test_config = {
            "shards": [
                {"id": 0, "region": "US-EAST", "hosts": ["us-east-1", "us-east-2"]},
                {"id": 1, "region": "EU-WEST", "hosts": ["eu-west-1", "eu-west-2"]},
                {"id": 2, "region": "ASIA-PACIFIC", "hosts": ["asia-pacific-1", "asia-pacific-2"]}
            ],
            "sharding_strategy": "hash"
        }
        
        with open(self.config_file, 'w') as f:
            import json
            json.dump(test_config, f)
        
        self.shard_manager = ShardManager(self.config_file)
    
    def tearDown(self):
        """Limpieza después de tests"""
        shutil.rmtree(self.temp_dir, ignore_errors=True)
    
    def test_get_shard_for_user_id(self):
        """Test de obtención de shard por user_id"""
        # Test con diferentes user_ids
        test_cases = [
            (1000, 0),  # user_id % 3 = 1 -> shard 0
            (1001, 1),  # user_id % 3 = 1 -> shard 1
            (1002, 2),  # user_id % 3 = 2 -> shard 2
            (1003, 0),  # user_id % 3 = 0 -> shard 0
        ]
        
        for user_id, expected_shard in test_cases:
            with self.subTest(user_id=user_id):
                shard = self.shard_manager.get_shard_for_user_id(user_id)
                self.assertEqual(shard['id'], expected_shard)
    
    def test_get_shard_for_tenant_id(self):
        """Test de obtención de shard por tenant_id"""
        test_cases = [
            ("tenant_abc", 1),   # hash % 3 = 1
            ("tenant_def", 2),   # hash % 3 = 2
            ("tenant_ghi", 0),   # hash % 3 = 0
        ]
        
        for tenant_id, expected_shard in test_cases:
            with self.subTest(tenant_id=tenant_id):
                shard = self.shard_manager.get_shard_for_tenant_id(tenant_id)
                self.assertEqual(shard['id'], expected_shard)
    
    def test_create_shard(self):
        """Test de creación de nuevo shard"""
        new_shard_config = {
            "id": 3,
            "region": "SOUTH-AMERICA",
            "hosts": ["sa-east-1", "sa-east-2"]
        }
        
        result = self.shard_manager.create_shard(new_shard_config)
        self.assertTrue(result)
        
        # Verificar que el shard fue agregado
        updated_config = self.shard_manager.get_config()
        shard_exists = any(shard['id'] == 3 for shard in updated_config['shards'])
        self.assertTrue(shard_exists)

class TestBackupManager(unittest.TestCase):
    """Tests para el BackupManager"""
    
    def setUp(self):
        """Configuración inicial de tests"""
        self.temp_dir = tempfile.mkdtemp()
        self.backup_dir = os.path.join(self.temp_dir, 'backups')
        os.makedirs(self.backup_dir, exist_ok=True)
        
        self.backup_manager = BackupManager(
            primary_config={
                'host': 'localhost',
                'port': 5432,
                'database': 'test_db',
                'username': 'test_user',
                'password': 'test_pass'
            },
            backup_directory=self.backup_dir
        )
    
    def tearDown(self):
        """Limpieza después de tests"""
        shutil.rmtree(self.temp_dir, ignore_errors=True)
    
    @patch('psycopg2.connect')
    @patch('subprocess.Popen')
    def test_create_full_backup(self, mock_popen, mock_connect):
        """Test de creación de backup completo"""
        # Mock de conexión
        mock_conn = Mock()
        mock_connect.return_value = mock_conn
        
        # Mock de comando subprocess
        mock_process = Mock()
        mock_process.communicate.return_value = (b"Backup completed", b"")
        mock_process.returncode = 0
        mock_popen.return_value = mock_process
        
        # Ejecutar backup
        result = self.backup_manager.create_full_backup("test_backup")
        
        # Verificar resultado
        self.assertTrue(result)
        self.assertTrue(os.path.exists(os.path.join(self.backup_dir, "test_backup.sql")))
    
    @patch('psycopg2.connect')
    @patch('subprocess.Popen')
    def test_incremental_backup(self, mock_popen, mock_connect):
        """Test de creación de backup incremental"""
        # Mock de conexión y proceso
        mock_conn = Mock()
        mock_connect.return_value = mock_conn
        
        mock_process = Mock()
        mock_process.communicate.return_value = (b"Incremental backup completed", b"")
        mock_process.returncode = 0
        mock_popen.return_value = mock_process
        
        # Crear backup completo primero
        full_result = self.backup_manager.create_full_backup("full_backup")
        self.assertTrue(full_result)
        
        # Crear backup incremental
        incremental_result = self.backup_manager.create_incremental_backup("inc_backup")
        
        # Verificar resultado
        self.assertTrue(incremental_result)

class TestConflictManager(unittest.TestCase):
    """Tests para el ConflictManager"""
    
    def setUp(self):
        """Configuración inicial de tests"""
        self.conflict_manager = ConflictManager()
    
    def test_detect_conflict(self):
        """Test de detección de conflictos"""
        # Datos de ejemplo
        data1 = {
            'id': '123',
            'value': 'original_value',
            'timestamp': '2023-01-01T10:00:00Z'
        }
        
        data2 = {
            'id': '123',
            'value': 'updated_value',
            'timestamp': '2023-01-01T11:00:00Z'
        }
        
        # Detectar conflicto
        conflict = self.conflict_manager.detect_conflict(data1, data2)
        
        self.assertIsNotNone(conflict)
        self.assertIn('type', conflict)
        self.assertIn('details', conflict)
    
    def test_resolve_conflict_last_write_wins(self):
        """Test de resolución de conflictos con LWW"""
        conflict_data = {
            'original': {'value': 'old', 'timestamp': '2023-01-01T10:00:00Z'},
            'modified': {'value': 'new', 'timestamp': '2023-01-01T11:00:00Z'}
        }
        
        result = self.conflict_manager.resolve_conflict(
            conflict_data, 
            strategy='last_write_wins'
        )
        
        self.assertEqual(result['value'], 'new')
        self.assertEqual(result['timestamp'], '2023-01-01T11:00:00Z')
    
    def test_resolve_conflict_custom(self):
        """Test de resolución de conflictos con estrategia personalizada"""
        def custom_resolver(data1, data2):
            return {
                'value': data1['value'] + '_merged',
                'timestamp': max(data1['timestamp'], data2['timestamp'])
            }
        
        conflict_data = {
            'original': {'value': 'base', 'timestamp': '2023-01-01T10:00:00Z'},
            'modified': {'value': 'updated', 'timestamp': '2023-01-01T11:00:00Z'}
        }
        
        result = self.conflict_manager.resolve_conflict(
            conflict_data,
            strategy='custom',
            custom_function=custom_resolver
        )
        
        self.assertEqual(result['value'], 'base_merged')

class TestQueryOptimizer(unittest.TestCase):
    """Tests para el QueryOptimizer"""
    
    def setUp(self):
        """Configuración inicial de tests"""
        self.temp_dir = tempfile.mkdtemp()
        self.regions_config = {
            'US-EAST': {
                'primary_host': 'us-east-primary',
                'replicas': ['us-east-replica1', 'us-east-replica2'],
                'latency_threshold': 50
            },
            'EU-WEST': {
                'primary_host': 'eu-west-primary',
                'replicas': ['eu-west-replica1'],
                'latency_threshold': 80
            }
        }
        
        # Guardar configuración
        config_file = os.path.join(self.temp_dir, 'regions.json')
        import json
        with open(config_file, 'w') as f:
            json.dump(self.regions_config, f)
        
        self.query_optimizer = QueryOptimizer(config_file)
    
    def tearDown(self):
        """Limpieza después de tests"""
        shutil.rmtree(self.temp_dir, ignore_errors=True)
    
    def test_route_select_query(self):
        """Test de enrutamiento de consulta SELECT"""
        query = "SELECT * FROM users WHERE region = 'US-EAST'"
        
        # Simular latencia
        with patch.object(self.query_optimizer, 'get_replica_latency') as mock_latency:
            mock_latency.return_value = 30  # 30ms, debajo del threshold
            
            replica = self.query_optimizer.route_query(query, 'US-EAST')
            
            self.assertIsNotNone(replica)
            self.assertIn('US-EAST', str(replica))
    
    def test_route_insert_query(self):
        """Test de enrutamiento de consulta INSERT"""
        query = "INSERT INTO users (username, region) VALUES ('test', 'US-EAST')"
        
        # INSERT debe ir al primario
        primary = self.query_optimizer.route_query(query, 'US-EAST')
        
        self.assertIsNotNone(primary)
        self.assertIn('primary', str(primary))
    
    def test_analyze_query(self):
        """Test de análisis de consulta"""
        test_queries = [
            "SELECT * FROM users",
            "INSERT INTO products VALUES (1, 'test')",
            "UPDATE users SET name = 'new' WHERE id = 1",
            "DELETE FROM logs WHERE date < '2023-01-01'"
        ]
        
        for query in test_queries:
            with self.subTest(query=query):
                analysis = self.query_optimizer.analyze_query(query)
                
                self.assertIsInstance(analysis, dict)
                self.assertIn('type', analysis)
                self.assertIn('tables', analysis)

class TestReplicationManager(unittest.TestCase):
    """Tests para el ReplicationManager"""
    
    def setUp(self):
        """Configuración inicial de tests"""
        self.temp_dir = tempfile.mkdtemp()
        self.config_file = os.path.join(self.temp_dir, 'test_config.json')
        
        # Configuración de prueba
        test_config = {
            'primary': {
                'host': 'localhost',
                'port': 5432,
                'database': 'test_db',
                'username': 'test_user',
                'password': 'test_pass'
            },
            'replicas': {
                'replica_us_east': {
                    'host': 'us-east-replica',
                    'port': 5432,
                    'database': 'test_db',
                    'username': 'test_user',
                    'password': 'test_pass'
                }
            }
        }
        
        import json
        with open(self.config_file, 'w') as f:
            json.dump(test_config, f)
    
    def tearDown(self):
        """Limpieza después de tests"""
        shutil.rmtree(self.temp_dir, ignore_errors=True)
    
    @patch('psycopg2.connect')
    def test_get_replication_status(self, mock_connect):
        """Test de obtención de estado de replicación"""
        # Mock de cursor
        mock_cursor = Mock()
        mock_cursor.fetchone.return_value = (False, '0/1234567', '000000010000000000000001')
        mock_connect.return_value.cursor.return_value.__enter__.return_value = mock_cursor
        
        # Mock del cursor para estado de réplica
        mock_replica_cursor = Mock()
        mock_replica_cursor.fetchone.return_value = (True, '0/1234567', '0/1234560', '2023-01-01 10:00:00')
        
        # Configurar mocks
        connections = {'primary': mock_connect.return_value, 'replica_us_east': mock_connect.return_value}
        
        with patch('psycopg2.connect', side_effect=[mock_connect.return_value, mock_connect.return_value]):
            replication_manager = ReplicationManager(self.config_file)
            
            # Mock de los cursors
            replication_manager.connections['primary'].cursor.return_value.__enter__.return_value = mock_cursor
            replication_manager.connections['replica_us_east'].cursor.return_value.__enter__.return_value = mock_replica_cursor
            
            status = replication_manager.get_replication_status()
            
            self.assertIsInstance(status, dict)
            self.assertIn('primary', status)
            self.assertIn('replicas', status)
    
    def test_replication_modes(self):
        """Test de diferentes modos de replicación"""
        replication_manager = ReplicationManager(self.config_file)
        
        # Test creación de modos
        modes = [
            ReplicationMode.SYNCHRONOUS,
            ReplicationMode.ASYNCHRONOUS,
            ReplicationMode.CASCADING
        ]
        
        for mode in modes:
            with self.subTest(mode=mode):
                self.assertEqual(mode.value in ['synchronous', 'asynchronous', 'cascading'], True)

class IntegrationTestSuite(unittest.TestCase):
    """Suite de tests de integración"""
    
    def test_full_system_workflow(self):
        """Test del flujo completo del sistema"""
        temp_dir = tempfile.mkdtemp()
        
        try:
            # Crear configuración integrada
            config_file = os.path.join(temp_dir, 'integration_config.json')
            import json
            
            config = {
                'primary': {
                    'host': 'localhost',
                    'port': 5432,
                    'database': 'distributed_db',
                    'username': 'postgres',
                    'password': 'postgres'
                },
                'replicas': {
                    'replica_us_east': {
                        'host': 'us-east-replica',
                        'port': 5432,
                        'database': 'distributed_db',
                        'username': 'postgres',
                        'password': 'postgres'
                    }
                }
            }
            
            with open(config_file, 'w') as f:
                json.dump(config, f)
            
            # Crear regiones config
            regions_file = os.path.join(temp_dir, 'regions.json')
            regions_config = {
                'US-EAST': {
                    'primary_host': 'us-east-primary',
                    'replicas': ['us-east-replica1'],
                    'latency_threshold': 50
                }
            }
            
            with open(regions_file, 'w') as f:
                json.dump(regions_config, f)
            
            # Test inicialización de componentes
            shard_manager = ShardManager(os.path.join(os.path.dirname(__file__), '..', 'config', 'shards.json'))
            conflict_manager = ConflictManager()
            query_optimizer = QueryOptimizer(regions_file)
            
            # Test workflow básico
            shard = shard_manager.get_shard_for_user_id(1000)
            self.assertIsNotNone(shard)
            
            # Test de conflicto
            data1 = {'id': '1', 'value': 'original'}
            data2 = {'id': '1', 'value': 'modified'}
            conflict = conflict_manager.detect_conflict(data1, data2)
            self.assertIsNotNone(conflict)
            
            # Test de optimización de query
            query = "SELECT * FROM users WHERE region = 'US-EAST'"
            analysis = query_optimizer.analyze_query(query)
            self.assertEqual(analysis['type'], 'SELECT')
            
        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

def run_performance_tests():
    """Ejecutar tests de rendimiento"""
    print("Ejecutando tests de rendimiento...")
    
    import time
    
    # Test de performance de ShardManager
    start_time = time.time()
    shard_manager = ShardManager("config/shards.json")
    
    # Test 1000 operaciones de sharding
    for i in range(1000):
        shard = shard_manager.get_shard_for_user_id(i)
    
    end_time = time.time()
    print(f"1000 operaciones de sharding completadas en {end_time - start_time:.2f} segundos")
    
    # Test de performance de ConflictManager
    start_time = time.time()
    conflict_manager = ConflictManager()
    
    data1 = {'id': '1', 'value': 'original', 'timestamp': '2023-01-01T10:00:00Z'}
    data2 = {'id': '1', 'value': 'modified', 'timestamp': '2023-01-01T11:00:00Z'}
    
    for i in range(100):
        conflict = conflict_manager.detect_conflict(data1, data2)
        resolution = conflict_manager.resolve_conflict(
            {'original': data1, 'modified': data2}, 
            strategy='last_write_wins'
        )
    
    end_time = time.time()
    print(f"100 operaciones de conflicto completadas en {end_time - start_time:.2f} segundos")

if __name__ == '__main__':
    # Ejecutar tests básicos
    print("Ejecutando tests del sistema de base de datos distribuida...")
    unittest.main(verbosity=2)
    
    # Ejecutar tests de rendimiento
    run_performance_tests()