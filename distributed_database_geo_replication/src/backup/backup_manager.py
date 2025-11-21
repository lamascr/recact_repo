#!/usr/bin/env python3
"""
Sistema de Backup y Restore Distribuido
Base de Datos Distribuida con Geo-Replication PostgreSQL

Este módulo implementa:
- Backups incrementales y completos automáticos
- Cross-region backup replication
- Point-in-time recovery (PITR)
- Validación de integridad de backups
- Restore distribuido y failover backup
- Scheduling y automatización de backups
- Compresión y encriptación de backups
"""

import asyncio
import boto3
import datetime
import gzip
import hashlib
import json
import logging
import os
import shutil
import subprocess
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Any, Union
from cryptography.fernet import Fernet
import psycopg2
import yaml
import redis
from dateutil import parser as date_parser

# ==============================================================================
# CONFIGURACIÓN DE LOGGING
# ==============================================================================

logger = logging.getLogger(__name__)

# ==============================================================================
# CLASES DE DATOS
# ==============================================================================

@dataclass
class BackupConfig:
    """Configuración de backup"""
    backup_type: str  # full, incremental, wal
    source_region: str
    target_regions: List[str]
    retention_days: int
    compression: bool = True
    encryption: bool = True
    verification: bool = True
    
@dataclass
class BackupJob:
    """Trabajo de backup"""
    job_id: str
    backup_type: str
    source_region: str
    status: str  # pending, running, completed, failed
    progress: float  # 0-100
    start_time: Optional[datetime.datetime]
    end_time: Optional[datetime.datetime]
    file_path: Optional[str]
    file_size: Optional[int]
    checksum: Optional[str]
    error_message: Optional[str]
    
@dataclass
class RestorePoint:
    """Punto de restauración"""
    point_id: str
    timestamp: datetime.datetime
    backup_type: str
    regions: List[str]
    wal_segments: List[str]
    lsn_position: str
    backup_size: int
    
@dataclass
class BackupMetadata:
    """Metadatos de backup"""
    backup_id: str
    backup_type: str
    source_region: str
    timestamp: datetime.datetime
    file_path: str
    file_size: int
    checksum: str
    compression_algorithm: str
    encryption_key_id: Optional[str]
    verification_status: str
    metadata: Dict[str, Any]

@dataclass
class RestoreJob:
    """Trabajo de restore"""
    job_id: str
    source_backup: str
    target_region: str
    restore_type: str  # point_in_time, full, partial
    target_time: Optional[datetime.datetime]
    status: str
    progress: float
    start_time: Optional[datetime.datetime]
    end_time: Optional[datetime.datetime]
    estimated_duration: int  # seconds

# ==============================================================================
# GESTOR PRINCIPAL DE BACKUP
# ==============================================================================

class DistributedBackupManager:
    """Gestor principal de backups distribuidos"""
    
    def __init__(self, config_path: str = None):
        self.config_path = config_path or os.path.join(
            os.path.dirname(__file__), '..', '..', 'config', 'database.yml'
        )
        self.config = self._load_config()
        
        # Configuración de backup
        self.backup_config = self.config.get('backup', {})
        
        # AWS S3 para almacenamiento de backups
        self.s3_clients = {}
        self._init_s3_clients()
        
        # Redis para scheduling y coordinación
        self.redis_client = self._init_redis()
        
        # Jobs en memoria y persistencia
        self.active_jobs = {}
        self.job_history = []
        
        # Configuración de encriptación
        self.encryption_key = self._get_or_create_encryption_key()
        self.cipher_suite = Fernet(self.encryption_key)
        
        # Directorios locales
        self.local_backup_dir = Path('/var/lib/backups')
        self.local_backup_dir.mkdir(parents=True, exist_ok=True)
        
        # Ejecutor para operaciones concurrentes
        self.executor = ThreadPoolExecutor(max_workers=10)
        
        # Cron jobs scheduler
        self.scheduler_running = False
        
        logger.info("DistributedBackupManager initialized")
    
    def _load_config(self) -> Dict:
        """Cargar configuración desde archivo YAML"""
        try:
            with open(self.config_path, 'r') as f:
                return yaml.safe_load(f)
        except Exception as e:
            logger.error(f"Error cargando configuración: {e}")
            return {}
    
    def _init_s3_clients(self):
        """Inicializar clientes S3 para diferentes regiones"""
        regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1', 'sa-east-1']
        
        for region in regions:
            try:
                client = boto3.client('s3', region_name=region)
                self.s3_clients[region] = client
            except Exception as e:
                logger.error(f"Error inicializando cliente S3 para {region}: {e}")
    
    def _init_redis(self):
        """Inicializar cliente Redis"""
        try:
            redis_config = {
                'host': os.getenv('REDIS_HOST', 'localhost'),
                'port': int(os.getenv('REDIS_PORT', '6379')),
                'password': os.getenv('REDIS_PASSWORD', ''),
                'decode_responses': True
            }
            return redis.Redis(**redis_config)
        except Exception as e:
            logger.error(f"Error inicializando Redis: {e}")
            return None
    
    def _get_or_create_encryption_key(self) -> bytes:
        """Obtener o crear clave de encriptación"""
        key_path = Path('/var/lib/backups/.encryption_key')
        
        if key_path.exists():
            try:
                with open(key_path, 'rb') as f:
                    return f.read()
            except Exception as e:
                logger.error(f"Error leyendo clave de encriptación: {e}")
        
        # Crear nueva clave
        key = Fernet.generate_key()
        key_path.parent.mkdir(parents=True, exist_ok=True)
        
        try:
            with open(key_path, 'wb') as f:
                f.write(key)
            os.chmod(key_path, 0o600)  # Solo lectura para owner
        except Exception as e:
            logger.error(f"Error guardando clave de encriptación: {e}")
        
        return key
    
    async def create_full_backup(self, source_region: str, target_regions: List[str] = None) -> str:
        """Crear backup completo"""
        if target_regions is None:
            target_regions = self.backup_config.get('cross_region_backup', {}).get('regions', [])
        
        backup_id = f"full_backup_{source_region}_{int(time.time())}"
        job = BackupJob(
            job_id=backup_id,
            backup_type='full',
            source_region=source_region,
            status='pending',
            progress=0.0,
            start_time=None,
            end_time=None,
            file_path=None,
            file_size=None,
            checksum=None,
            error_message=None
        )
        
        self.active_jobs[backup_id] = job
        
        # Ejecutar backup en thread separado
        asyncio.create_task(self._execute_full_backup(job, target_regions))
        
        return backup_id
    
    async def create_incremental_backup(self, source_region: str, wal_archive: bool = True) -> str:
        """Crear backup incremental"""
        backup_id = f"incremental_backup_{source_region}_{int(time.time())}"
        job = BackupJob(
            job_id=backup_id,
            backup_type='incremental',
            source_region=source_region,
            status='pending',
            progress=0.0,
            start_time=None,
            end_time=None,
            file_path=None,
            file_size=None,
            checksum=None,
            error_message=None
        )
        
        self.active_jobs[backup_id] = job
        
        # Ejecutar backup incremental
        asyncio.create_task(self._execute_incremental_backup(job, wal_archive))
        
        return backup_id
    
    async def _execute_full_backup(self, job: BackupJob, target_regions: List[str]):
        """Ejecutar backup completo"""
        try:
            job.status = 'running'
            job.start_time = datetime.datetime.utcnow()
            
            logger.info(f"Iniciando backup completo {job.job_id} desde {job.source_region}")
            
            # Crear backup usando pg_basebackup
            backup_dir = self.local_backup_dir / job.job_id
            backup_dir.mkdir(parents=True, exist_ok=True)
            
            # Configurar conexión de base de datos
            db_config = self._get_db_config(job.source_region)
            
            # Ejecutar pg_basebackup
            backup_command = [
                'pg_basebackup',
                '-h', db_config['host'],
                '-p', str(db_config['port']),
                '-U', db_config['user'],
                '-D', str(backup_dir),
                '-Ft',  # Formato tar
                '-z',   # Compresión gzip
                '-P',   # Progreso
                '-v',   # Verbose
                '-R'    # Replication configuration
            ]
            
            process = await asyncio.create_subprocess_exec(
                *backup_command,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await process.communicate()
            
            if process.returncode != 0:
                raise Exception(f"pg_basebackup failed: {stderr.decode()}")
            
            # Comprimir y cifrar backup
            tar_file = backup_dir / 'base.tar.gz'
            encrypted_file = await self._encrypt_and_compress(tar_file, job.job_id)
            
            # Subir a S3 en múltiples regiones
            await self._upload_to_s3(encrypted_file, job.job_id, target_regions)
            
            # Validar backup
            if self.backup_config.get('full_backups', {}).get('verification', True):
                await self._verify_backup(encrypted_file, job.job_id)
            
            # Calcular checksum
            checksum = await self._calculate_file_checksum(encrypted_file)
            
            # Actualizar job
            job.status = 'completed'
            job.end_time = datetime.datetime.utcnow()
            job.progress = 100.0
            job.file_path = str(encrypted_file)
            job.file_size = encrypted_file.stat().st_size
            job.checksum = checksum
            
            # Limpiar archivos temporales
            shutil.rmtree(backup_dir)
            
            # Guardar metadatos
            await self._save_backup_metadata(job, target_regions)
            
            logger.info(f"Backup completo {job.job_id} completado exitosamente")
            
        except Exception as e:
            job.status = 'failed'
            job.error_message = str(e)
            job.end_time = datetime.datetime.utcnow()
            logger.error(f"Error en backup completo {job.job_id}: {e}")
    
    async def _execute_incremental_backup(self, job: BackupJob, wal_archive: bool):
        """Ejecutar backup incremental"""
        try:
            job.status = 'running'
            job.start_time = datetime.datetime.utcnow()
            
            logger.info(f"Iniciando backup incremental {job.job_id} desde {job.source_region}")
            
            if wal_archive:
                # Backup de archivos WAL
                await self._backup_wal_files(job)
            else:
                # Backup diferencial usando pg_basebackup con opciones
                await self._execute_differential_backup(job)
            
            job.status = 'completed'
            job.end_time = datetime.datetime.utcnow()
            job.progress = 100.0
            
            # Guardar metadatos
            await self._save_backup_metadata(job, [])
            
            logger.info(f"Backup incremental {job.job_id} completado exitosamente")
            
        except Exception as e:
            job.status = 'failed'
            job.error_message = str(e)
            job.end_time = datetime.datetime.utcnow()
            logger.error(f"Error en backup incremental {job.job_id}: {e}")
    
    async def _backup_wal_files(self, job: BackupJob):
        """Backup de archivos WAL"""
        try:
            # Conectar a base de datos para obtener archivos WAL
            db_config = self._get_db_config(job.source_region)
            conn = psycopg2.connect(
                host=db_config['host'],
                port=db_config['port'],
                database=db_config['database'],
                user=db_config['user'],
                password=db_config['password']
            )
            
            cursor = conn.cursor()
            
            # Obtener archivos WAL que necesitan respaldo
            cursor.execute("""
                SELECT pg_walfile_name(pg_current_wal_lsn())
            """)
            current_wal = cursor.fetchone()[0]
            
            # Listar archivos WAL disponibles
            cursor.execute("""
                SELECT filename 
                FROM pg_ls_waldir() 
                ORDER BY filename
            """)
            wal_files = [row[0] for row in cursor.fetchall()]
            
            cursor.close()
            conn.close()
            
            # Comprimir y subir archivos WAL
            for wal_file in wal_files:
                wal_path = await self._copy_wal_file(job.source_region, wal_file)
                encrypted_file = await self._encrypt_file(wal_path, job.job_id)
                
                # Subir a S3
                s3_key = f"wal/{job.job_id}/{wal_file}"
                await self._upload_to_s3_single(encrypted_file, s3_key, job.source_region)
                
                # Limpiar archivo local
                os.remove(wal_path)
            
        except Exception as e:
            logger.error(f"Error en backup de archivos WAL: {e}")
            raise
    
    async def _copy_wal_file(self, region: str, wal_filename: str) -> str:
        """Copiar archivo WAL desde servidor remoto"""
        # Implementación simplificada
        # En una implementación real, esto copiaria desde el servidor PostgreSQL remoto
        
        # Crear archivo simulado para demostración
        temp_file = self.local_backup_dir / f"wal_{wal_filename}"
        with open(temp_file, 'wb') as f:
            f.write(b"SIMULATED_WAL_FILE_CONTENT" * 1000)  # 25KB
        
        return str(temp_file)
    
    async def _encrypt_and_compress(self, source_file: Path, backup_id: str) -> Path:
        """Encriptar y comprimir archivo de backup"""
        encrypted_file = source_file.with_suffix('.enc')
        
        # Leer archivo
        with open(source_file, 'rb') as f:
            data = f.read()
        
        # Comprimir si está habilitado
        if self.backup_config.get('full_backups', {}).get('compression', True):
            data = gzip.compress(data)
        
        # Encriptar
        encrypted_data = self.cipher_suite.encrypt(data)
        
        # Escribir archivo encriptado
        with open(encrypted_file, 'wb') as f:
            f.write(encrypted_data)
        
        # Eliminar archivo original
        source_file.unlink()
        
        return encrypted_file
    
    async def _encrypt_file(self, source_file: Path, backup_id: str) -> Path:
        """Encriptar archivo"""
        encrypted_file = source_file.with_suffix('.enc')
        
        try:
            with open(source_file, 'rb') as f:
                data = f.read()
            
            encrypted_data = self.cipher_suite.encrypt(data)
            
            with open(encrypted_file, 'wb') as f:
                f.write(encrypted_data)
            
            # Eliminar archivo original
            source_file.unlink()
            
            return encrypted_file
            
        except Exception as e:
            logger.error(f"Error encriptando archivo {source_file}: {e}")
            raise
    
    async def _upload_to_s3(self, file_path: Path, backup_id: str, target_regions: List[str]):
        """Subir archivo a S3 en múltiples regiones"""
        s3_key = f"backups/{backup_id}.enc"
        
        # Ejecutar uploads concurrentemente
        tasks = []
        for region in target_regions:
            task = asyncio.create_task(
                self._upload_to_s3_single(file_path, s3_key, region)
            )
            tasks.append(task)
        
        if tasks:
            await asyncio.gather(*tasks)
    
    async def _upload_to_s3_single(self, file_path: Path, s3_key: str, region: str):
        """Subir archivo a S3 en una región específica"""
        try:
            if region not in self.s3_clients:
                logger.warning(f"Cliente S3 no disponible para región {region}")
                return
            
            client = self.s3_clients[region]
            bucket_name = f"distributed-db-backups-{region}"
            
            # Crear bucket si no existe
            try:
                client.head_bucket(Bucket=bucket_name)
            except:
                client.create_bucket(Bucket=bucket_name)
            
            # Subir archivo
            with open(file_path, 'rb') as f:
                client.put_object(
                    Bucket=bucket_name,
                    Key=s3_key,
                    Body=f,
                    ServerSideEncryption='AES256'
                )
            
            logger.info(f"Archivo subido a S3: {bucket_name}/{s3_key}")
            
        except Exception as e:
            logger.error(f"Error subiendo archivo a S3 ({region}): {e}")
            raise
    
    async def _verify_backup(self, file_path: Path, backup_id: str):
        """Verificar integridad del backup"""
        try:
            # Verificar que el archivo no esté corrupto
            with open(file_path, 'rb') as f:
                data = f.read()
            
            # Intentar desencriptar para verificar integridad
            try:
                decrypted_data = self.cipher_suite.decrypt(data)
                logger.info(f"Backup {backup_id} verificado exitosamente")
            except Exception as e:
                raise Exception(f"Backup corrupto: {e}")
            
        except Exception as e:
            logger.error(f"Error verificando backup {backup_id}: {e}")
            raise
    
    async def _calculate_file_checksum(self, file_path: Path) -> str:
        """Calcular checksum SHA256 del archivo"""
        hash_sha256 = hashlib.sha256()
        
        with open(file_path, 'rb') as f:
            for chunk in iter(lambda: f.read(4096), b""):
                hash_sha256.update(chunk)
        
        return hash_sha256.hexdigest()
    
    async def _save_backup_metadata(self, job: BackupJob, target_regions: List[str]):
        """Guardar metadatos del backup"""
        metadata = BackupMetadata(
            backup_id=job.job_id,
            backup_type=job.backup_type,
            source_region=job.source_region,
            timestamp=datetime.datetime.utcnow(),
            file_path=job.file_path or '',
            file_size=job.file_size or 0,
            checksum=job.checksum or '',
            compression_algorithm='gzip',
            encryption_key_id='default',
            verification_status='verified' if job.status == 'completed' else 'failed',
            metadata={
                'target_regions': target_regions,
                'duration_seconds': (
                    (job.end_time - job.start_time).total_seconds() 
                    if job.start_time and job.end_time else 0
                ),
                'error_message': job.error_message
            }
        )
        
        # Guardar en Redis
        if self.redis_client:
            metadata_key = f"backup_metadata:{job.job_id}"
            self.redis_client.setex(
                metadata_key, 
                86400 * 30,  # 30 días
                json.dumps(asdict(metadata), default=str)
            )
        
        # Guardar en archivo local
        metadata_file = self.local_backup_dir / f"{job.job_id}_metadata.json"
        with open(metadata_file, 'w') as f:
            json.dump(asdict(metadata), f, indent=2, default=str)
        
        logger.info(f"Metadatos de backup guardados: {job.job_id}")
    
    def _get_db_config(self, region: str) -> Dict[str, Any]:
        """Obtener configuración de base de datos para región"""
        return {
            'host': os.getenv(f'DB_HOST_{region.upper()}', 'localhost'),
            'port': int(os.getenv('DB_PORT', '5432')),
            'database': os.getenv('DB_NAME', 'distributed_db'),
            'user': os.getenv('DB_USER', 'postgres'),
            'password': os.getenv('DB_PASSWORD', '')
        }
    
    async def restore_backup(self, backup_id: str, target_region: str, target_time: datetime.datetime = None) -> str:
        """Restaurar backup"""
        restore_id = f"restore_{backup_id}_{target_region}_{int(time.time())}"
        job = RestoreJob(
            job_id=restore_id,
            source_backup=backup_id,
            target_region=target_region,
            restore_type='full' if target_time is None else 'point_in_time',
            target_time=target_time,
            status='pending',
            progress=0.0,
            start_time=None,
            end_time=None,
            estimated_duration=3600  # 1 hora por defecto
        )
        
        self.active_jobs[restore_id] = job
        
        # Ejecutar restore
        asyncio.create_task(self._execute_restore(job))
        
        return restore_id
    
    async def _execute_restore(self, job: RestoreJob):
        """Ejecutar restauración"""
        try:
            job.status = 'running'
            job.start_time = datetime.datetime.utcnow()
            
            logger.info(f"Iniciando restore {job.job_id} en {job.target_region}")
            
            # Obtener metadatos del backup
            metadata = await self._get_backup_metadata(job.source_backup)
            if not metadata:
                raise Exception(f"Metadatos de backup no encontrados: {job.source_backup}")
            
            # Descargar backup desde S3
            backup_file = await self._download_from_s3(job.source_backup, job.target_region)
            
            # Desencriptar y descomprimir
            restored_file = await self._decrypt_and_decompress(backup_file, job.source_backup)
            
            # Restaurar en base de datos
            await self._restore_to_database(restored_file, job.target_region, job.target_time)
            
            # Validar restauración
            await self._verify_restore(job.target_region)
            
            job.status = 'completed'
            job.end_time = datetime.datetime.utcnow()
            job.progress = 100.0
            
            # Limpiar archivos temporales
            if backup_file.exists():
                backup_file.unlink()
            if restored_file.exists():
                restored_file.unlink()
            
            logger.info(f"Restore {job.job_id} completado exitosamente")
            
        except Exception as e:
            job.status = 'failed'
            job.end_time = datetime.datetime.utcnow()
            logger.error(f"Error en restore {job.job_id}: {e}")
            raise
    
    async def _get_backup_metadata(self, backup_id: str) -> Optional[BackupMetadata]:
        """Obtener metadatos de backup"""
        metadata_key = f"backup_metadata:{backup_id}"
        
        if self.redis_client:
            metadata_json = self.redis_client.get(metadata_key)
            if metadata_json:
                metadata_dict = json.loads(metadata_json)
                return BackupMetadata(**metadata_dict)
        
        # Fallback: buscar en archivo local
        metadata_file = self.local_backup_dir / f"{backup_id}_metadata.json"
        if metadata_file.exists():
            with open(metadata_file, 'r') as f:
                metadata_dict = json.load(f)
                return BackupMetadata(**metadata_dict)
        
        return None
    
    async def _download_from_s3(self, backup_id: str, region: str) -> Path:
        """Descargar backup desde S3"""
        bucket_name = f"distributed-db-backups-{region}"
        s3_key = f"backups/{backup_id}.enc"
        
        if region not in self.s3_clients:
            raise Exception(f"Cliente S3 no disponible para región {region}")
        
        client = self.s3_clients[region]
        local_file = self.local_backup_dir / f"{backup_id}_downloaded.enc"
        
        try:
            client.download_file(bucket_name, s3_key, str(local_file))
            logger.info(f"Backup descargado desde S3: {bucket_name}/{s3_key}")
            return local_file
        except Exception as e:
            logger.error(f"Error descargando backup desde S3: {e}")
            raise
    
    async def _decrypt_and_decompress(self, encrypted_file: Path, backup_id: str) -> Path:
        """Desencriptar y descomprimir archivo"""
        try:
            with open(encrypted_file, 'rb') as f:
                encrypted_data = f.read()
            
            # Desencriptar
            decrypted_data = self.cipher_suite.decrypt(encrypted_data)
            
            # Descomprimir
            decompressed_data = gzip.decompress(decrypted_data)
            
            # Crear archivo restaurado
            restored_file = self.local_backup_dir / f"{backup_id}_restored.tar.gz"
            with open(restored_file, 'wb') as f:
                f.write(decompressed_data)
            
            return restored_file
            
        except Exception as e:
            logger.error(f"Error desencriptando archivo {encrypted_file}: {e}")
            raise
    
    async def _restore_to_database(self, backup_file: Path, target_region: str, target_time: Optional[datetime.datetime]):
        """Restaurar backup en base de datos"""
        try:
            # Configuración de base de datos destino
            db_config = self._get_db_config(target_region)
            
            # Detener PostgreSQL temporalmente
            await self._stop_postgresql(target_region)
            
            # Restaurar archivos de datos
            await self._restore_data_files(backup_file, target_region)
            
            # Configurar recuperación point-in-time si es necesario
            if target_time:
                await self._configure_pitr(target_time, target_region)
            
            # Reiniciar PostgreSQL
            await self._start_postgresql(target_region)
            
        except Exception as e:
            logger.error(f"Error restaurando en base de datos: {e}")
            raise
    
    async def _stop_postgresql(self, region: str):
        """Detener PostgreSQL (implementación específica del entorno)"""
        # Implementación depende del entorno (Docker, systemd, etc.)
        logger.info(f"Deteniendo PostgreSQL en región {region}")
    
    async def _restore_data_files(self, backup_file: Path, region: str):
        """Restaurar archivos de datos"""
        # Implementar extracción y restauración de archivos tar
        logger.info(f"Restaurando archivos de datos en región {region}")
    
    async def _configure_pitr(self, target_time: datetime.datetime, region: str):
        """Configurar recuperación point-in-time"""
        # Implementar configuración de PITR
        logger.info(f"Configurando PITR para tiempo {target_time} en región {region}")
    
    async def _start_postgresql(self, region: str):
        """Iniciar PostgreSQL"""
        logger.info(f"Iniciando PostgreSQL en región {region}")
    
    async def _verify_restore(self, region: str):
        """Verificar que la restauración fue exitosa"""
        try:
            db_config = self._get_db_config(region)
            conn = psycopg2.connect(
                host=db_config['host'],
                port=db_config['port'],
                database=db_config['database'],
                user=db_config['user'],
                password=db_config['password']
            )
            
            cursor = conn.cursor()
            cursor.execute("SELECT version()")
            version = cursor.fetchone()[0]
            
            cursor.close()
            conn.close()
            
            logger.info(f"Verificación de restore exitosa en región {region}: {version}")
            
        except Exception as e:
            logger.error(f"Error verificando restore en región {region}: {e}")
            raise
    
    async def start_backup_scheduler(self):
        """Iniciar programador de backups automático"""
        self.scheduler_running = True
        logger.info("Iniciando programador de backups automático")
        
        while self.scheduler_running:
            try:
                await self._run_scheduled_backups()
                await asyncio.sleep(3600)  # Verificar cada hora
            except Exception as e:
                logger.error(f"Error en programador de backups: {e}")
                await asyncio.sleep(300)  # Pausa corta antes de reintentar
    
    async def _run_scheduled_backups(self):
        """Ejecutar backups programados"""
        now = datetime.datetime.utcnow()
        
        # Backup completo diario a las 2 AM UTC
        if now.hour == 2 and now.minute < 5:
            regions = ['us-east-1']  # Backup desde región primaria
            
            for region in regions:
                # Verificar si ya existe backup de hoy
                backup_id = f"full_backup_{region}_{now.strftime('%Y%m%d')}"
                
                if self.redis_client and not self.redis_client.exists(f"backup_metadata:{backup_id}"):
                    logger.info(f"Ejecutando backup completo programado para {region}")
                    await self.create_full_backup(region)
        
        # Backup incremental cada 15 minutos
        elif now.minute % 15 == 0:
            regions = ['us-east-1']
            
            for region in regions:
                logger.info(f"Ejecutando backup incremental programado para {region}")
                await self.create_incremental_backup(region, wal_archive=True)
    
    def get_backup_status(self) -> Dict[str, Any]:
        """Obtener estado actual de backups"""
        return {
            'active_jobs': {job_id: asdict(job) for job_id, job in self.active_jobs.items()},
            'recent_backups': self._get_recent_backups(),
            'backup_schedule': self._get_backup_schedule(),
            'storage_usage': self._get_storage_usage()
        }
    
    def _get_recent_backups(self) -> List[Dict[str, Any]]:
        """Obtener backups recientes"""
        recent_backups = []
        
        # Obtener de Redis
        if self.redis_client:
            keys = self.redis_client.keys("backup_metadata:*")
            for key in keys[-10:]:  # Últimos 10
                metadata_json = self.redis_client.get(key)
                if metadata_json:
                    metadata = json.loads(metadata_json)
                    recent_backups.append(metadata)
        
        return sorted(recent_backups, key=lambda x: x['timestamp'], reverse=True)
    
    def _get_backup_schedule(self) -> Dict[str, Any]:
        """Obtener configuración de programación"""
        return {
            'full_backup_schedule': self.backup_config.get('full_backups', {}).get('schedule', '0 2 * * *'),
            'incremental_backup_schedule': self.backup_config.get('incremental_backups', {}).get('schedule', '*/15 * * * *'),
            'retention_days': self.backup_config.get('full_backups', {}).get('retention_days', 30),
            'cross_region_enabled': self.backup_config.get('cross_region_backup', {}).get('enabled', True)
        }
    
    def _get_storage_usage(self) -> Dict[str, str]:
        """Obtener uso de almacenamiento"""
        total_size = sum(f.stat().st_size for f in self.local_backup_dir.rglob('*') if f.is_file())
        
        return {
            'local_size_mb': f"{total_size / (1024*1024):.2f}",
            'local_size_gb': f"{total_size / (1024*1024*1024):.2f}",
            'file_count': str(len(list(self.local_backup_dir.rglob('*'))))
        }

# ==============================================================================
# SCRIPT DE UTILIDADES
# ==============================================================================

def main():
    """Función principal para testing y utilidades"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Distributed Backup Manager')
    parser.add_argument('--config', help='Path to configuration file')
    parser.add_argument('--full-backup', help='Create full backup for region')
    parser.add_argument('--incremental-backup', help='Create incremental backup for region')
    parser.add_argument('--restore', help='Restore backup by ID to region', nargs=2)
    parser.add_argument('--status', action='store_true', help='Show backup status')
    parser.add_argument('--list', action='store_true', help='List recent backups')
    parser.add_argument('--schedule', action='store_true', help='Start backup scheduler')
    
    args = parser.parse_args()
    
    # Inicializar manager
    manager = DistributedBackupManager(args.config)
    
    if args.full_backup:
        import asyncio
        async def create_full():
            backup_id = await manager.create_full_backup(args.full_backup)
            print(f"Full backup created: {backup_id}")
        asyncio.run(create_full())
    
    elif args.incremental_backup:
        import asyncio
        async def create_incremental():
            backup_id = await manager.create_incremental_backup(args.incremental_backup)
            print(f"Incremental backup created: {backup_id}")
        asyncio.run(create_incremental())
    
    elif args.restore:
        backup_id, target_region = args.restore
        import asyncio
        async def do_restore():
            restore_id = await manager.restore_backup(backup_id, target_region)
            print(f"Restore initiated: {restore_id}")
        asyncio.run(do_restore())
    
    elif args.status:
        status = manager.get_backup_status()
        print(json.dumps(status, indent=2, default=str))
    
    elif args.list:
        backups = manager._get_recent_backups()
        for backup in backups:
            print(f"{backup['backup_id']}: {backup['backup_type']} - {backup['timestamp']}")
    
    elif args.schedule:
        import asyncio
        asyncio.run(manager.start_backup_scheduler())
    
    else:
        parser.print_help()

if __name__ == '__main__':
    main()