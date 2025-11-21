"""
Generador automático de metadatos para productos industriales
"""

import re
import json
from typing import List, Dict, Any, Optional, Set, Tuple
from dataclasses import dataclass, asdict
from collections import defaultdict, Counter
from datetime import datetime
import hashlib

@dataclass
class GeneratedMetadata:
    """Metadatos generados automáticamente"""
    product_id: str
    auto_tags: List[str]
    categories: Dict[str, float]
    compatibility_info: Dict[str, Any]
    technical_specs: Dict[str, Any]
    application_areas: List[str]
    compliance_info: Dict[str, Any]
    lifecycle_info: Dict[str, Any]
    generation_confidence: float
    generated_at: str
    version: str = "1.0"

@dataclass
class TagRule:
    """Regla para generación de tags"""
    pattern: str
    tags: List[str]
    category: str
    confidence: float
    case_sensitive: bool = False

class MetadataGenerator:
    """Generador de metadatos automáticos para productos industriales"""
    
    def __init__(self, config: Dict[str, Any] = None):
        self.config = config or {}
        
        # Reglas de generación de tags
        self.tag_rules = self._load_tag_rules()
        
        # Diccionario de compatibilidad
        self.compatibility_matrix = self._build_compatibility_matrix()
        
        # Diccionario de aplicaciones
        self.application_dictionary = self._build_application_dictionary()
        
        # Patrones de estándares y certificaciones
        self.standard_patterns = self._load_standard_patterns()
        
        # Cache para metadatos generados
        self.metadata_cache = {}
        
        # Estadísticas de generación
        self.generation_stats = {
            'total_processed': 0,
            'successful_generations': 0,
            'average_confidence': 0.0,
            'tag_categories': defaultdict(int)
        }
    
    def _load_tag_rules(self) -> List[TagRule]:
        """Cargar reglas para generación de tags"""
        rules = [
            # Material tags
            TagRule(r'\bacero\s+inoxidable\b', ['material_metal', 'corrosion_resistant', 'food_grade'], 'material', 0.9),
            TagRule(r'\baluminio\b', ['material_metal', 'lightweight', 'corrosion_resistant'], 'material', 0.9),
            TagRule(r'\bpvc\b', ['material_plastic', 'chemical_resistant', 'low_cost'], 'material', 0.9),
            
            # Pressure tags
            TagRule(r'\b(\d+)\s*psi\b', ['high_pressure'], 'specification', 0.8),
            TagRule(r'\b(\d+)\s*bar\b', ['high_pressure'], 'specification', 0.8),
            TagRule(r'\b(150|200|250)\s*psi\b', ['industrial_pressure'], 'specification', 0.9),
            
            # Temperature tags
            TagRule(r'\b(100|150|200)\s*°c\b', ['high_temperature'], 'specification', 0.8),
            TagRule(r'\b(\-20|0|4)\s*°c\b', ['low_temperature'], 'specification', 0.8),
            TagRule(r'\b(-253|815)\s*°c\b', ['extreme_temperature'], 'specification', 0.9),
            
            # Valve specific tags
            TagRule(r'\bválvula\s+compuerta\b', ['gate_valve', 'on_off_control', 'linear_motion'], 'product_type', 0.9),
            TagRule(r'\bválvula\s+bola\b', ['ball_valve', 'quick_operation', 'quarter_turn'], 'product_type', 0.9),
            TagRule(r'\bválvula\s+mariposa\b', ['butterfly_valve', 'compact_design', 'low_maintenance'], 'product_type', 0.9),
            
            # Application tags
            TagRule(r'\bagua\b', ['water_service', 'fluid_handling'], 'application', 0.8),
            TagRule(r'\bvapor\b', ['steam_service', 'high_temperature'], 'application', 0.8),
            TagRule(r'\bgas\b', ['gas_service', 'compressed_fluid'], 'application', 0.8),
            TagRule(r'\baceite\b', ['oil_service', 'lubricated_service'], 'application', 0.8),
            
            # Industry tags
            TagRule(r'\bquímica\b', ['chemical_industry', 'corrosion_resistant'], 'industry', 0.8),
            TagRule(r'\balimentaria\b', ['food_industry', 'sanitary', 'hygienic'], 'industry', 0.9),
            TagRule(r'\bfarmacéutica\b', ['pharmaceutical', 'sterile', 'clean'], 'industry', 0.9),
            TagRule(r'\bpetróleo\b', ['oil_gas', 'heavy_duty', 'abrasive'], 'industry', 0.8),
            
            # Compliance tags
            TagRule(r'\biso\s*\d+\b', ['iso_standard', 'international_compliance'], 'compliance', 0.9),
            TagRule(r'\bdin\b', ['din_standard', 'german_standard'], 'compliance', 0.9),
            TagRule(r'\bansi\b', ['ansi_standard', 'american_standard'], 'compliance', 0.9),
            TagRule(r'\basme\b', ['asme_standard', 'pressure_vessel'], 'compliance', 0.9),
            
            # Feature tags
            TagRule(r'\bautomático\b', ['automatic_operation', 'smart_control'], 'feature', 0.7),
            TagRule(r'\bmanual\b', ['manual_operation', 'hand_control'], 'feature', 0.7),
            TagRule(r'\bneumático\b', ['pneumatic_actuation', 'compressed_air'], 'feature', 0.8),
            TagRule(r'\bhidráulico\b', ['hydraulic_actuation', 'fluid_power'], 'feature', 0.8),
            TagRule(r'\beléctrico\b', ['electric_actuation', 'motorized'], 'feature', 0.8)
        ]
        
        return rules
    
    def _build_compatibility_matrix(self) -> Dict[str, Dict[str, Any]]:
        """Construir matriz de compatibilidad de materiales y fluidos"""
        return {
            'acero_inoxidable': {
                'fluids': ['agua', 'vapor', 'gas', 'aceite', 'químicos_ligeros', 'aire'],
                'temperature_range': {'min': -253, 'max': 815, 'unit': 'C'},
                'pressure_range': {'max': 1000, 'unit': 'bar'},
                'corrosion_resistance': 'excellent',
                'applications': ['alimentaria', 'química', 'farmacéutica', 'marina']
            },
            'acero_carbono': {
                'fluids': ['agua', 'aceite', 'gas_no_corrosivo'],
                'temperature_range': {'min': -40, 'max': 450, 'unit': 'C'},
                'pressure_range': {'max': 400, 'unit': 'bar'},
                'corrosion_resistance': 'poor',
                'applications': ['general', 'construcción', 'petróleo']
            },
            'aluminio': {
                'fluids': ['agua', 'aire', 'algunos_aceites'],
                'temperature_range': {'min': -200, 'max': 200, 'unit': 'C'},
                'pressure_range': {'max': 160, 'unit': 'bar'},
                'corrosion_resistance': 'good',
                'applications': ['aeroespacial', 'automotriz', 'ligero']
            },
            'pvc': {
                'fluids': ['agua', 'químicos', 'ácidos_diluidos'],
                'temperature_range': {'min': 0, 'max': 60, 'unit': 'C'},
                'pressure_range': {'max': 16, 'unit': 'bar'},
                'corrosion_resistance': 'excellent',
                'applications': ['fontanería', 'químicos', 'construcción']
            },
            'latón': {
                'fluids': ['agua', 'aire', 'aceite', 'gas'],
                'temperature_range': {'min': -20, 'max': 120, 'unit': 'C'},
                'pressure_range': {'max': 200, 'unit': 'bar'},
                'corrosion_resistance': 'good',
                'applications': ['fontanería', 'neumática', 'hidráulica']
            }
        }
    
    def _build_application_dictionary(self) -> Dict[str, Dict[str, Any]]:
        """Construir diccionario de aplicaciones industriales"""
        return {
            'water_treatment': {
                'keywords': ['potabilización', 'tratamiento', 'agua', 'filtración', 'cloración'],
                'materials': ['acero_inoxidable', 'pvc', 'latón'],
                'specifications': {'pressure_range': '1-16 bar', 'temperature_range': '5-40 C'},
                'compliance': ['iso_9001', 'din_2000', 'ansi_a112'],
                'industries': ['utilities', 'municipal', 'industrial']
            },
            'chemical_processing': {
                'keywords': ['química', 'proceso', 'reactor', 'corrosivo', 'ácido', 'base'],
                'materials': ['acero_inoxidable', 'teflon', 'ceramica'],
                'specifications': {'pressure_range': '0.5-100 bar', 'temperature_range': '-50-300 C'},
                'compliance': ['asme', 'iso_14692', 'din_28401'],
                'industries': ['chemical', 'petrochemical', 'pharmaceutical']
            },
            'food_beverage': {
                'keywords': ['alimentario', 'bebida', 'lácteo', 'sanitario', 'higiénico'],
                'materials': ['acero_inoxidable_316', 'pvc', 'silicona'],
                'specifications': {'pressure_range': '0.1-25 bar', 'temperature_range': '-10-150 C'},
                'compliance': ['fda', 'eu_regulation_1935', 'iso_22000'],
                'industries': ['food', 'beverage', 'dairy', 'pharmaceutical']
            },
            'oil_gas': {
                'keywords': ['petróleo', 'gas', 'offshore', 'upstream', 'downstream'],
                'materials': ['acero_aleado', 'acero_inoxidable', 'titanio'],
                'specifications': {'pressure_range': '10-1000 bar', 'temperature_range': '-40-400 C'},
                'compliance': ['api_6a', 'asme_b31.3', 'iso_14313'],
                'industries': ['oil', 'gas', 'refining', 'offshore']
            },
            'power_generation': {
                'keywords': ['energía', 'turbina', 'generador', 'vapor', 'condensador'],
                'materials': ['acero_aleado', 'acero_inoxidable', 'titanio'],
                'specifications': {'pressure_range': '1-300 bar', 'temperature_range': '20-600 C'},
                'compliance': ['asme_pvp', 'iso_5389', 'din_45680'],
                'industries': ['power', 'energy', 'utility']
            },
            'aerospace': {
                'keywords': ['aeroespacial', 'avión', 'satélite', 'espacial', 'ligero'],
                'materials': ['titanio', 'aluminio_7075', 'compuestos'],
                'specifications': {'pressure_range': '0.1-50 bar', 'temperature_range': '-200-300 C'},
                'compliance': ['as9100', 'mil_std', 'fargo_4371'],
                'industries': ['aerospace', 'defense', 'satellite']
            }
        }
    
    def _load_standard_patterns(self) -> Dict[str, List[str]]:
        """Cargar patrones de estándares y certificaciones"""
        return {
            'iso_standards': [
                r'\bISO\s*\d+[\-\w]*\b',
                r'\bISO\s*(9001|14001|45001|50001)\b'
            ],
            'din_standards': [
                r'\bDIN\s*\d+[\-\w]*\b',
                r'\bDIN\s*(28400|28401|28402)\b'
            ],
            'ansi_standards': [
                r'\bANSI\s*[\w\d\-\.]+\b',
                r'\bANSI\s*(B16\.5|B16\.10|B16\.34)\b'
            ],
            'asme_standards': [
                r'\bASME\s*[\w\d\-\.]+\b',
                r'\bASME\s*(B31\.3|BPVC|VIII\.1)\b'
            ],
            'api_standards': [
                r'\bAPI\s*[\w\d\-\.]*\b',
                r'\bAPI\s*(6A|6D|14C|53)\b'
            ],
            'certifications': [
                r'\bCE\b',
                r'\bUL\b',
                r'\bCSA\b',
                r'\bFM\b',
                r'\bATEX\b',
                r'\bPED\b'
            ]
        }
    
    def generate_metadata(self, product: Dict[str, Any]) -> GeneratedMetadata:
        """Generar metadatos completos para un producto"""
        product_id = product.get('id', hashlib.md5(str(product).encode()).hexdigest()[:8])
        
        # Verificar cache
        cache_key = self._generate_cache_key(product)
        if cache_key in self.metadata_cache:
            return self.metadata_cache[cache_key]
        
        start_time = datetime.now()
        
        # Generar componentes de metadatos
        auto_tags = self._generate_auto_tags(product)
        categories = self._infer_categories(product)
        compatibility_info = self._generate_compatibility_info(product)
        technical_specs = self._standardize_technical_specs(product)
        application_areas = self._infer_application_areas(product)
        compliance_info = self._extract_compliance_info(product)
        lifecycle_info = self._generate_lifecycle_info(product)
        
        # Calcular confianza general
        confidence = self._calculate_overall_confidence(
            product, auto_tags, categories, compatibility_info
        )
        
        # Crear metadatos
        metadata = GeneratedMetadata(
            product_id=product_id,
            auto_tags=auto_tags,
            categories=categories,
            compatibility_info=compatibility_info,
            technical_specs=technical_specs,
            application_areas=application_areas,
            compliance_info=compliance_info,
            lifecycle_info=lifecycle_info,
            generation_confidence=confidence,
            generated_at=start_time.isoformat(),
            version="1.0"
        )
        
        # Actualizar estadísticas
        self._update_generation_stats(metadata, confidence)
        
        # Guardar en cache
        self.metadata_cache[cache_key] = metadata
        
        return metadata
    
    def _generate_cache_key(self, product: Dict[str, Any]) -> str:
        """Generar clave de cache para el producto"""
        key_parts = [
            product.get('name', ''),
            product.get('category', ''),
            product.get('subcategory', ''),
            str(sorted(product.get('materials', []))),
            str(sorted(product.get('specifications', {}).items()))
        ]
        key_string = '|'.join(key_parts)
        return hashlib.md5(key_string.encode()).hexdigest()
    
    def _generate_auto_tags(self, product: Dict[str, Any]) -> List[str]:
        """Generar tags automáticos basados en reglas"""
        text_content = self._extract_text_content(product)
        tags = []
        
        for rule in self.tag_rules:
            try:
                flags = 0 if rule.case_sensitive else re.IGNORECASE
                matches = re.finditer(rule.pattern, text_content, flags)
                
                for match in matches:
                    for tag in rule.tags:
                        tags.append(tag)
                    break  # Solo un match por regla
            
            except Exception as e:
                print(f"Error aplicando regla {rule.pattern}: {e}")
                continue
        
        # Agregar tags contextuales
        contextual_tags = self._generate_contextual_tags(product)
        tags.extend(contextual_tags)
        
        # Remover duplicados manteniendo orden
        return list(dict.fromkeys(tags))
    
    def _extract_text_content(self, product: Dict[str, Any]) -> str:
        """Extraer todo el contenido de texto del producto"""
        text_parts = []
        
        # Campos de texto
        text_fields = ['name', 'description', 'category', 'subcategory', 'manufacturer', 'model']
        for field in text_fields:
            value = product.get(field)
            if value:
                text_parts.append(str(value))
        
        # Listas de texto
        list_fields = ['materials', 'standards', 'applications', 'tags']
        for field in list_fields:
            value = product.get(field, [])
            if isinstance(value, list):
                text_parts.extend([str(item) for item in value if item])
        
        # Características técnicas
        specs = product.get('specifications', {})
        if isinstance(specs, dict):
            for key, value in specs.items():
                if isinstance(value, str):
                    text_parts.append(f"{key}: {value}")
        
        return ' '.join(text_parts)
    
    def _generate_contextual_tags(self, product: Dict[str, Any]) -> List[str]:
        """Generar tags contextuales"""
        tags = []
        
        # Tags basados en características técnicas
        specs = product.get('specifications', {})
        
        # Presión alta
        pressure = self._extract_pressure_value(specs)
        if pressure and pressure > 100:
            tags.append('high_pressure')
        
        # Temperatura extrema
        temp = self._extract_temperature_value(specs)
        if temp and (temp > 200 or temp < -50):
            tags.append('extreme_conditions')
        
        # Tamaño
        size = self._extract_dimension_value(specs)
        if size:
            if size > 1000:  # mm
                tags.append('large_size')
            elif size < 10:  # mm
                tags.append('compact_size')
        
        # Tags basados en industria
        industry = product.get('industry', '')
        if industry:
            tags.append(f"industry_{industry.lower()}")
        
        # Tags basados en manufacturer
        manufacturer = product.get('manufacturer', '')
        if manufacturer:
            manufacturer_normalized = re.sub(r'[^a-zA-Z0-9]', '_', manufacturer.lower())
            tags.append(f"manufacturer_{manufacturer_normalized}")
        
        return tags
    
    def _extract_pressure_value(self, specs: Dict[str, Any]) -> Optional[float]:
        """Extraer valor de presión"""
        for key, value in specs.items():
            if any(term in key.lower() for term in ['pressure', 'presion']):
                if isinstance(value, str):
                    # Extraer número de la cadena
                    match = re.search(r'(\d+(?:\.\d+)?)', value)
                    if match:
                        return float(match.group(1))
                elif isinstance(value, (int, float)):
                    return float(value)
        return None
    
    def _extract_temperature_value(self, specs: Dict[str, Any]) -> Optional[float]:
        """Extraer valor de temperatura"""
        for key, value in specs.items():
            if any(term in key.lower() for term in ['temperature', 'temperatura']):
                if isinstance(value, str):
                    match = re.search(r'(-?\d+(?:\.\d+)?)', value)
                    if match:
                        return float(match.group(1))
                elif isinstance(value, (int, float)):
                    return float(value)
        return None
    
    def _extract_dimension_value(self, specs: Dict[str, Any]) -> Optional[float]:
        """Extraer valor de dimensión"""
        for key, value in specs.items():
            if any(term in key.lower() for term in ['diameter', 'size', 'length', 'dimension']):
                if isinstance(value, str):
                    match = re.search(r'(\d+(?:\.\d+)?)', value)
                    if match:
                        return float(match.group(1))
                elif isinstance(value, (int, float)):
                    return float(value)
        return None
    
    def _infer_categories(self, product: Dict[str, Any]) -> Dict[str, float]:
        """Inferir categorías adicionales"""
        categories = {}
        
        # Categoría base
        base_category = product.get('category', 'general')
        categories[base_category] = 1.0
        
        # Inferir categorías basadas en características
        text_content = self._extract_text_content(product)
        
        # Categorías basadas en tipo de producto
        if re.search(r'\bválvula\b', text_content, re.IGNORECASE):
            categories['valvulas'] = 0.9
        if re.search(r'\bbomba\b', text_content, re.IGNORECASE):
            categories['bombas'] = 0.9
        if re.search(r'\bmotor\b', text_content, re.IGNORECASE):
            categories['motores'] = 0.9
        if re.search(r'\bsensor\b', text_content, re.IGNORECASE):
            categories['sensores'] = 0.9
        
        # Categorías basadas en aplicación
        if re.search(r'\balimentari[ao]\b', text_content, re.IGNORECASE):
            categories['alimentario'] = 0.8
        if re.search(r'\bquímica\b', text_content, re.IGNORECASE):
            categories['quimico'] = 0.8
        if re.search(r'\bfarmacéutica\b', text_content, re.IGNORECASE):
            categories['farmaceutico'] = 0.8
        if re.search(r'\bmarina?\b', text_content, re.IGNORECASE):
            categories['marino'] = 0.8
        
        return categories
    
    def _generate_compatibility_info(self, product: Dict[str, Any]) -> Dict[str, Any]:
        """Generar información de compatibilidad"""
        compatibility = {}
        
        materials = product.get('materials', [])
        specs = product.get('specifications', {})
        
        for material in materials:
            material_key = material.lower().replace(' ', '_')
            if material_key in self.compatibility_matrix:
                mat_info = self.compatibility_matrix[material_key]
                
                compatibility[material_key] = {
                    'fluids': mat_info['fluids'],
                    'temperature_range': mat_info['temperature_range'],
                    'pressure_range': mat_info['pressure_range'],
                    'corrosion_resistance': mat_info['corrosion_resistance'],
                    'recommended_applications': mat_info['applications']
                }
        
        # Agregar compatibilidad general basada en especificaciones
        if specs:
            temp_range = self._get_temperature_range(specs)
            pressure_range = self._get_pressure_range(specs)
            
            if temp_range or pressure_range:
                compatibility['general'] = {
                    'temperature_range': temp_range,
                    'pressure_range': pressure_range,
                    'applications': self._infer_applications_from_specs(specs)
                }
        
        return compatibility
    
    def _get_temperature_range(self, specs: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Obtener rango de temperatura de especificaciones"""
        for key, value in specs.items():
            if 'temperature' in key.lower() and isinstance(value, str):
                # Buscar rangos tipo "de X a Y"
                range_match = re.search(r'(\-?\d+)[^\d]+(\-?\d+)', value)
                if range_match:
                    return {
                        'min': float(range_match.group(1)),
                        'max': float(range_match.group(2)),
                        'unit': 'C'
                    }
        
        return None
    
    def _get_pressure_range(self, specs: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Obtener rango de presión de especificaciones"""
        for key, value in specs.items():
            if 'pressure' in key.lower() and isinstance(value, (str, int, float)):
                if isinstance(value, str):
                    # Extraer número
                    match = re.search(r'(\d+(?:\.\d+)?)', value)
                    if match:
                        return {
                            'max': float(match.group(1)),
                            'unit': 'bar'
                        }
                else:
                    return {
                        'max': float(value),
                        'unit': 'bar'
                    }
        
        return None
    
    def _infer_applications_from_specs(self, specs: Dict[str, Any]) -> List[str]:
        """Inferir aplicaciones basadas en especificaciones"""
        applications = []
        
        # Analizar rangos de presión y temperatura
        pressure = self._extract_pressure_value(specs)
        temperature = self._extract_temperature_value(specs)
        
        if pressure:
            if pressure > 500:
                applications.append('high_pressure_systems')
            elif pressure < 1:
                applications.append('low_pressure_systems')
            else:
                applications.append('standard_pressure_systems')
        
        if temperature:
            if temperature > 300:
                applications.append('high_temperature_heat_exchangers')
            elif temperature < 0:
                applications.append('cryogenic_systems')
            else:
                applications.append('standard_temperature_heat_exchangers')
        
        return applications
    
    def _standardize_technical_specs(self, product: Dict[str, Any]) -> Dict[str, Any]:
        """Estandarizar especificaciones técnicas"""
        standardized = {}
        specs = product.get('specifications', {})
        
        for key, value in specs.items():
            standardized_key = self._standardize_spec_key(key)
            
            if isinstance(value, str):
                standardized_value = self._standardize_spec_value(value)
            else:
                standardized_value = value
            
            standardized[standardized_key] = standardized_value
        
        # Agregar especificaciones derivadas
        derived_specs = self._derive_specifications(product)
        standardized.update(derived_specs)
        
        return standardized
    
    def _standardize_spec_key(self, key: str) -> str:
        """Estandarizar nombre de especificación"""
        key_lower = key.lower().strip()
        
        # Mapeo de claves comunes
        key_mappings = {
            'pressure': 'pressure',
            'presion': 'pressure',
            'temperature': 'temperature',
            'temperatura': 'temperature',
            'diameter': 'diameter',
            'diametro': 'diameter',
            'size': 'size',
            'tamano': 'size',
            'length': 'length',
            'largo': 'length',
            'width': 'width',
            'ancho': 'width',
            'height': 'height',
            'alto': 'height'
        }
        
        return key_mappings.get(key_lower, key_lower)
    
    def _standardize_spec_value(self, value: str) -> Dict[str, Any]:
        """Estandarizar valor de especificación"""
        # Extraer número y unidad
        match = re.search(r'(\d+(?:\.\d+)?)\s*([a-zA-Z°]+)?', value)
        
        if match:
            return {
                'value': float(match.group(1)),
                'unit': match.group(2) or '',
                'original': value
            }
        else:
            return {
                'value': value,
                'original': value
            }
    
    def _derive_specifications(self, product: Dict[str, Any]) -> Dict[str, Any]:
        """Derivar especificaciones adicionales"""
        derived = {}
        
        # Derivar rating basado en presión y temperatura
        specs = product.get('specifications', {})
        
        pressure = self._extract_pressure_value(specs)
        if pressure:
            derived['pressure_rating'] = self._calculate_pressure_rating(pressure)
        
        # Derivar clase de temperatura
        temperature = self._extract_temperature_value(specs)
        if temperature:
            derived['temperature_class'] = self._calculate_temperature_class(temperature)
        
        return derived
    
    def _calculate_pressure_rating(self, pressure: float) -> str:
        """Calcular rating de presión"""
        if pressure <= 16:
            return 'PN16'
        elif pressure <= 25:
            return 'PN25'
        elif pressure <= 40:
            return 'PN40'
        elif pressure <= 63:
            return 'PN63'
        elif pressure <= 100:
            return 'PN100'
        else:
            return 'PN160'
    
    def _calculate_temperature_class(self, temperature: float) -> str:
        """Calcular clase de temperatura"""
        if temperature <= 50:
            return 'Class 150'
        elif temperature <= 300:
            return 'Class 300'
        elif temperature <= 450:
            return 'Class 600'
        elif temperature <= 550:
            return 'Class 900'
        else:
            return 'Class 1500'
    
    def _infer_application_areas(self, product: Dict[str, Any]) -> List[str]:
        """Inferir áreas de aplicación"""
        applications = []
        text_content = self._extract_text_content(product)
        
        # Buscar en diccionario de aplicaciones
        for app_key, app_info in self.application_dictionary.items():
            # Verificar keywords
            keyword_matches = 0
            for keyword in app_info['keywords']:
                if re.search(rf'\b{re.escape(keyword)}\b', text_content, re.IGNORECASE):
                    keyword_matches += 1
            
            # Si suficientes keywords coinciden, agregar aplicación
            if keyword_matches >= len(app_info['keywords']) * 0.5:
                applications.append(app_key)
        
        # Inferir aplicaciones basadas en materiales
        materials = product.get('materials', [])
        for material in materials:
            material_key = material.lower().replace(' ', '_')
            if material_key in self.compatibility_matrix:
                apps = self.compatibility_matrix[material_key]['applications']
                applications.extend(apps)
        
        return list(set(applications))
    
    def _extract_compliance_info(self, product: Dict[str, Any]) -> Dict[str, Any]:
        """Extraer información de cumplimiento"""
        compliance = {
            'standards': [],
            'certifications': [],
            'regulations': []
        }
        
        text_content = self._extract_text_content(product)
        
        # Buscar estándares
        for category, patterns in self.standard_patterns.items():
            for pattern in patterns:
                matches = re.findall(pattern, text_content, re.IGNORECASE)
                if category.endswith('standards'):
                    compliance['standards'].extend(matches)
                else:
                    compliance['certifications'].extend(matches)
        
        # Remover duplicados
        compliance['standards'] = list(set(compliance['standards']))
        compliance['certifications'] = list(set(compliance['certifications']))
        
        return compliance
    
    def _generate_lifecycle_info(self, product: Dict[str, Any]) -> Dict[str, Any]:
        """Generar información de ciclo de vida"""
        lifecycle = {}
        
        # Información basada en material
        materials = product.get('materials', [])
        if materials:
            material = materials[0]  # Asumir material principal
            material_key = material.lower().replace(' ', '_')
            
            if material_key in self.compatibility_matrix:
                lifecycle['estimated_lifespan'] = self._estimate_lifespan(material_key)
                lifecycle['maintenance_frequency'] = self._estimate_maintenance(material_key)
                lifecycle['replacement_recommendations'] = self._get_replacement_recommendations(material_key)
        
        # Información basada en especificaciones
        specs = product.get('specifications', {})
        if specs:
            lifecycle['operating_conditions'] = self._analyze_operating_conditions(specs)
        
        return lifecycle
    
    def _estimate_lifespan(self, material_key: str) -> Dict[str, str]:
        """Estimar vida útil basada en material"""
        lifespan_data = {
            'acero_inoxidable': {'years': '15-25', 'factors': 'calidad del fluido, temperatura'},
            'acero_carbono': {'years': '10-15', 'factors': 'corrosión, mantenimiento'},
            'aluminio': {'years': '10-20', 'factors': 'condiciones ambientales'},
            'pvc': {'years': '10-15', 'factors': 'radiación UV, temperatura'},
            'latón': {'years': '15-20', 'factors': 'calidad del agua'}
        }
        
        return lifespan_data.get(material_key, {'years': '10-15', 'factors': 'uso general'})
    
    def _estimate_maintenance(self, material_key: str) -> Dict[str, str]:
        """Estimar frecuencia de mantenimiento"""
        maintenance_data = {
            'acero_inoxidable': {'frequency': 'anual', 'type': 'inspección visual'},
            'acero_carbono': {'frequency': 'semestral', 'type': 'revisar corrosión'},
            'aluminio': {'frequency': 'anual', 'type': 'inspección general'},
            'pvc': {'frequency': 'anual', 'type': 'verificar sellos'},
            'latón': {'frequency': 'anual', 'type': 'lubricación'}
        }
        
        return maintenance_data.get(material_key, {'frequency': 'anual', 'type': 'inspección general'})
    
    def _get_replacement_recommendations(self, material_key: str) -> List[str]:
        """Obtener recomendaciones de reemplazo"""
        recommendations = {
            'acero_inoxidable': [
                'Inspeccionar soldaduras anualmente',
                'Verificar apriete de tornillería',
                'Revisar sellos y empaques'
            ],
            'acero_carbono': [
                'Control de corrosión cada 6 meses',
                'Repintar superficies anualmente',
                'Verificar espesores por ultrasonido'
            ],
            'pvc': [
                'Proteger de radiación UV',
                'Verificar soporte estructural',
                'Revisar uniones soldadas'
            ]
        }
        
        return recommendations.get(material_key, [
            'Seguir programa de mantenimiento preventivo',
            'Realizar inspecciones regulares',
            'Documentar condiciones de operación'
        ])
    
    def _analyze_operating_conditions(self, specs: Dict[str, Any]) -> Dict[str, Any]:
        """Analizar condiciones de operación"""
        conditions = {}
        
        pressure = self._extract_pressure_value(specs)
        temperature = self._extract_temperature_value(specs)
        
        if pressure:
            conditions['pressure_stress'] = 'high' if pressure > 100 else 'normal' if pressure > 10 else 'low'
        
        if temperature:
            conditions['thermal_stress'] = 'high' if temperature > 200 else 'normal' if temperature > 50 else 'low'
        
        return conditions
    
    def _calculate_overall_confidence(self, product: Dict[str, Any], 
                                    auto_tags: List[str], 
                                    categories: Dict[str, float],
                                    compatibility_info: Dict[str, Any]) -> float:
        """Calcular confianza general de generación"""
        
        confidence_factors = []
        
        # Factor 1: Cantidad de tags generados
        tag_score = min(len(auto_tags) / 10, 1.0)
        confidence_factors.append(tag_score)
        
        # Factor 2: Confianza en categorías
        category_scores = list(categories.values())
        avg_category_confidence = sum(category_scores) / len(category_scores) if category_scores else 0
        confidence_factors.append(avg_category_confidence)
        
        # Factor 3: Información de compatibilidad
        compatibility_score = 1.0 if compatibility_info else 0.5
        confidence_factors.append(compatibility_score)
        
        # Factor 4: Completitud de datos del producto
        required_fields = ['name', 'category', 'materials']
        present_fields = sum(1 for field in required_fields if product.get(field))
        completeness_score = present_fields / len(required_fields)
        confidence_factors.append(completeness_score)
        
        # Calcular promedio ponderado
        weights = [0.3, 0.3, 0.2, 0.2]
        overall_confidence = sum(score * weight for score, weight in zip(confidence_factors, weights))
        
        return min(overall_confidence, 1.0)
    
    def _update_generation_stats(self, metadata: GeneratedMetadata, confidence: float):
        """Actualizar estadísticas de generación"""
        self.generation_stats['total_processed'] += 1
        self.generation_stats['successful_generations'] += 1 if confidence > 0.5 else 0
        
        # Actualizar confianza promedio
        total = self.generation_stats['total_processed']
        current_avg = self.generation_stats['average_confidence']
        self.generation_stats['average_confidence'] = (current_avg * (total - 1) + confidence) / total
        
        # Contar categorías de tags
        for tag in metadata.auto_tags:
            if '_' in tag:
                category = tag.split('_')[0]
                self.generation_stats['tag_categories'][category] += 1
    
    def generate_batch_metadata(self, products: List[Dict[str, Any]]) -> List[GeneratedMetadata]:
        """Generar metadatos para lote de productos"""
        print(f"Generando metadatos para {len(products)} productos...")
        
        metadata_list = []
        for i, product in enumerate(products):
            try:
                metadata = self.generate_metadata(product)
                metadata_list.append(metadata)
                
                if (i + 1) % 100 == 0:
                    print(f"Procesados {i + 1}/{len(products)} productos")
            
            except Exception as e:
                print(f"Error generando metadatos para producto {i}: {e}")
                continue
        
        print(f"Metadatos generados para {len(metadata_list)} productos")
        return metadata_list
    
    def export_metadata(self, metadata_list: List[GeneratedMetadata], filepath: str):
        """Exportar metadatos a archivo"""
        metadata_dicts = [asdict(metadata) for metadata in metadata_list]
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(metadata_dicts, f, indent=2, ensure_ascii=False)
        
        print(f"Metadatos exportados a {filepath}")
    
    def get_statistics(self) -> Dict[str, Any]:
        """Obtener estadísticas de generación"""
        stats = self.generation_stats.copy()
        stats['tag_categories'] = dict(stats['tag_categories'])
        stats['cache_size'] = len(self.metadata_cache)
        stats['total_rules'] = len(self.tag_rules)
        stats['compatibility_entries'] = len(self.compatibility_matrix)
        stats['application_areas'] = len(self.application_dictionary)
        
        return stats

# Exportar clases principales
__all__ = [
    'MetadataGenerator',
    'GeneratedMetadata',
    'TagRule'
]