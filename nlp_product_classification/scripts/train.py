"""
Script de entrenamiento para el sistema NLP de clasificación de productos
"""

import json
import argparse
import sys
from pathlib import Path

# Agregar el directorio src al path
sys.path.append(str(Path(__file__).parent / "src"))

from nlp_classification import ProductClassificationSystem
from config.config import Config

def load_training_data(data_path: str) -> list:
    """Cargar datos de entrenamiento desde archivo JSON"""
    
    with open(data_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    return data

def create_sample_training_data(output_path: str):
    """Crear datos de ejemplo para entrenamiento"""
    
    sample_data = [
        {
            "id": "1",
            "name": "Válvula de Compuerta Acero Inoxidable 2 pulgadas",
            "description": "Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C. Rosca NPT 2 pulgadas. Aplicación: agua, vapor, químicos.",
            "category": "Válvulas",
            "subcategory": "Compuerta",
            "materials": ["acero inoxidable 316"],
            "specifications": {
                "pressure": "150 PSI",
                "temperature": "-20°C a 200°C",
                "size": "2 pulgadas",
                "connection": "NPT"
            },
            "standards": ["API 600", "ASME B16.5"],
            "manufacturer": "ValveCorp"
        },
        {
            "id": "2",
            "name": "Bomba Centrífuga Horizontal 5 HP",
            "description": "Bomba centrífuga horizontal de 5 HP, caudal 50 m³/h, altura 30 m, motor eléctrico AC 220V. Material: hierro fundido.",
            "category": "Bombas",
            "subcategory": "Centrífuga",
            "materials": ["hierro fundido"],
            "specifications": {
                "power": "5 HP",
                "flow": "50 m³/h",
                "head": "30 m",
                "voltage": "220V AC",
                "motor_type": "AC"
            },
            "standards": ["ISO 2858"],
            "manufacturer": "PumpTech"
        },
        {
            "id": "3",
            "name": "Sensor de Temperatura RTD PT100",
            "description": "Sensor de temperatura RTD PT100, rango -50°C a 300°C, precisión ±0.1°C, conexión 1/2 NPT, acero inoxidable 316.",
            "category": "Sensores",
            "subcategory": "Temperatura",
            "materials": ["acero inoxidable 316"],
            "specifications": {
                "type": "RTD PT100",
                "range": "-50°C a 300°C",
                "accuracy": "±0.1°C",
                "connection": "1/2 NPT"
            },
            "standards": ["IEC 60751"],
            "manufacturer": "SensorCorp"
        },
        {
            "id": "4",
            "name": "Actuador Neumático 2 pulgadas",
            "description": "Actuador neumático de doble efecto para válvulas de 2 pulgadas, presión de trabajo 6 bar, carrera 90 grados.",
            "category": "Actuadores",
            "subcategory": "Neumático",
            "materials": ["aluminio"],
            "specifications": {
                "size": "2 pulgadas",
                "pressure": "6 bar",
                "action": "double acting",
                "stroke": "90 grados"
            },
            "standards": ["ISO 5211"],
            "manufacturer": "ActuatorInc"
        },
        {
            "id": "5",
            "name": "Filtro de Aceite Industrial",
            "description": "Filtro de aceite para aplicaciones industriales, caudal 100 L/min, filtrado 25 micrones, carcasa de acero al carbono.",
            "category": "Filtros",
            "subcategory": "Aceite",
            "materials": ["acero al carbono"],
            "specifications": {
                "flow": "100 L/min",
                "filtration": "25 micrones",
                "housing_material": "acero al carbono"
            },
            "standards": ["ISO 4548"],
            "manufacturer": "FilterCorp"
        },
        {
            "id": "6",
            "name": "Válvula de Bola PVC 1/2 pulgada",
            "description": "Válvula de bola de PVC 1/2 pulgada, presión máxima 16 bar, temperatura máxima 60°C, conexión roscada.",
            "category": "Válvulas",
            "subcategory": "Bola",
            "materials": ["PVC"],
            "specifications": {
                "size": "1/2 pulgada",
                "pressure": "16 bar",
                "temperature": "60°C max",
                "connection": "roscada"
            },
            "standards": ["DIN 8063"],
            "manufacturer": "PlasticValve"
        },
        {
            "id": "7",
            "name": "Motor Eléctrico Trifásico 10 kW",
            "description": "Motor eléctrico trifásico de 10 kW, 1500 RPM, protección IP55, voltaje 380V, eficiencia IE3.",
            "category": "Motores",
            "subcategory": "Eléctrico",
            "materials": ["acero", "cobre"],
            "specifications": {
                "power": "10 kW",
                "speed": "1500 RPM",
                "voltage": "380V",
                "efficiency": "IE3",
                "protection": "IP55"
            },
            "standards": ["IEC 60034", "IE3"],
            "manufacturer": "ElectricMotor Corp"
        },
        {
            "id": "8",
            "name": "Intercambiador de Calor Placas 50 kW",
            "description": "Intercambiador de calor de placas 50 kW, área de transferencia 5 m², placas de acero inoxidable 316, Connection DN50.",
            "category": "Intercambiadores",
            "subcategory": "Placas",
            "materials": ["acero inoxidable 316"],
            "specifications": {
                "power": "50 kW",
                "area": "5 m²",
                "plates": "acero inoxidable 316",
                "connection": "DN50"
            },
            "standards": ["ASME VIII"],
            "manufacturer": "HeatExchanger Inc"
        },
        {
            "id": "9",
            "name": "Válvula de Retención Wafer",
            "description": "Válvula de retención tipo wafer, cuerpo de hierro dúctil, disco de acero inoxidable, presión 25 bar, DN100.",
            "category": "Válvulas",
            "subcategory": "Retención",
            "materials": ["hierro dúctil", "acero inoxidable"],
            "specifications": {
                "type": "wafer",
                "pressure": "25 bar",
                "size": "DN100",
                "disc_material": "acero inoxidable"
            },
            "standards": ["API 594"],
            "manufacturer": "CheckValve Corp"
        },
        {
            "id": "10",
            "name": "Bomba de Desplazamiento Positivo",
            "description": "Bomba de desplazamiento positivo de lóbulos, caudal 10 m³/h, presión 10 bar, rotor de acero inoxidable, para fluidos viscosos.",
            "category": "Bombas",
            "subcategory": "Desplazamiento Positivo",
            "materials": ["acero inoxidable"],
            "specifications": {
                "type": "lóbulos",
                "flow": "10 m³/h",
                "pressure": "10 bar",
                "rotor_material": "acero inoxidable",
                "application": "fluidos viscosos"
            },
            "standards": ["API 676"],
            "manufacturer": "PositiveDisplacement Pump"
        }
    ]
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(sample_data, f, indent=2, ensure_ascii=False)
    
    print(f"Datos de ejemplo creados en {output_path}")

def main():
    parser = argparse.ArgumentParser(description="Entrenar sistema NLP de clasificación de productos")
    parser.add_argument("--data", type=str, help="Ruta a archivo de datos de entrenamiento")
    parser.add_argument("--output", type=str, default="./models", help="Directorio de salida para modelos")
    parser.add_argument("--config", type=str, help="Archivo de configuración personalizado")
    parser.add_argument("--create-sample", action="store_true", help="Crear datos de ejemplo")
    parser.add_argument("--sample-output", type=str, default="./data/sample_training_data.json", 
                       help="Archivo de salida para datos de ejemplo")
    parser.add_argument("--validation-split", type=float, default=0.2, help="Fracción de datos para validación")
    parser.add_argument("--epochs", type=int, help="Número de épocas de entrenamiento")
    parser.add_argument("--batch-size", type=int, help="Tamaño de lote")
    parser.add_argument("--learning-rate", type=float, help="Tasa de aprendizaje")
    
    args = parser.parse_args()
    
    # Crear datos de ejemplo si se solicita
    if args.create_sample:
        create_sample_training_data(args.sample_output)
        print(f"Ejecuta el entrenamiento con: python train.py --data {args.sample_output}")
        return
    
    # Validar datos de entrenamiento
    if not args.data:
        print("Error: Especifica un archivo de datos de entrenamiento con --data")
        print("Usa --create-sample para generar datos de ejemplo")
        return
    
    if not Path(args.data).exists():
        print(f"Error: Archivo de datos {args.data} no existe")
        return
    
    # Cargar configuración
    config = Config()
    if args.config and Path(args.config).exists():
        config = Config(args.config)
    
    # Override configuración con argumentos de línea de comandos
    if args.epochs:
        config.model.max_epochs = args.epochs
    if args.batch_size:
        config.model.batch_size = args.batch_size
    if args.learning_rate:
        config.model.learning_rate = args.learning_rate
    
    # Cargar datos de entrenamiento
    print(f"Cargando datos de entrenamiento desde {args.data}...")
    training_data = load_training_data(args.data)
    print(f"Cargados {len(training_data)} ejemplos de entrenamiento")
    
    # Inicializar sistema
    print("Inicializando sistema de clasificación NLP...")
    classification_system = ProductClassificationSystem(config)
    classification_system.initialize()
    
    # Entrenar clasificador
    print("Iniciando entrenamiento del clasificador...")
    training_results = classification_system.train_classifier(
        training_data=training_data,
        validation_split=args.validation_split
    )
    
    # Mostrar resultados
    print("\n=== RESULTADOS DEL ENTRENAMIENTO ===")
    print(f"Exactitud: {training_results.get('eval_accuracy', 'N/A'):.4f}")
    print(f"Pérdida de validación: {training_results.get('eval_loss', 'N/A'):.4f}")
    print(f"F1 Score: {training_results.get('eval_f1', 'N/A'):.4f}")
    
    # Guardar estado del sistema
    state_path = Path(args.output) / "system_state.json"
    classification_system.save_system_state(str(state_path))
    
    # Mostrar estadísticas del sistema
    stats = classification_system.get_system_statistics()
    print(f"\n=== ESTADÍSTICAS DEL SISTEMA ===")
    print(f"Productos procesados: {stats['processing_stats']['total_processed']}")
    print(f"Clasificaciones exitosas: {stats['processing_stats']['successful_classifications']}")
    print(f"Tiempo promedio de procesamiento: {stats['processing_stats']['average_processing_time']:.3f}s")
    
    print(f"\nEntrenamiento completado. Modelos guardados en {args.output}")
    print("Usa classify.py para clasificar productos nuevos")

if __name__ == "__main__":
    main()
