"""
Extractor de características clave de productos industriales
"""

import re
import json
from typing import List, Dict, Any, Optional, Tuple, Union
from dataclasses import dataclass
from collections import defaultdict

@dataclass
class FeatureValue:
    """Valor de característica extraída"""
    value: str
    unit: str
    confidence: float
    start_pos: int
    end_pos: int
    context: str
    raw_match: str

@dataclass
class ExtractedFeatures:
    """Características extraídas del producto"""
    material: Optional[FeatureValue]
    pressure: Optional[FeatureValue]
    temperature: Optional[FeatureValue]
    dimensions: List[FeatureValue]
    voltage: Optional[FeatureValue]
    weight: Optional[FeatureValue]
    frequency: Optional[FeatureValue]
    power: Optional[FeatureValue]
    standards: List[str]
    materials: List[str]
    product_types: List[str]
    overall_confidence: float

class IndustrialFeatureExtractor:
    """Extractor de características industriales"""
    
    def __init__(self):
        self.patterns = self._compile_patterns()
        self.material_dictionary = self._build_material_dictionary()
        self.unit_conversions = self._build_unit_conversions()
    
    def _compile_patterns(self) -> Dict[str, Dict[str, List[str]]]:
        """Compilar patrones regex para extracción"""
        return {
            'material': {
                'patterns': [
                    r'\b(acero\s+inoxidable\s+316|acero\s+inoxidable\s+304|acero\s+inoxidable)\b',
                    r'\b(acero\s+al\s+carbono|acero\s+galvanizado|acero\s+aleado)\b',
                    r'\b(aluminio\s+6061|aluminio\s+7075|aluminio)\b',
                    r'\b(hierro\s+fundido|hierro\s+dúctil|hierro)\b',
                    r'\b(cobre\s+puro|cobre)\b',
                    r'\b(latón\s+dezincificado|latón)\b',
                    r'\b(bronce\s+fosforado|bronce)\b',
                    r'\b(titanio\s+grado\s+5|titanio)\b',
                    r'\b(níquel\s+puro|níquel)\b',
                    r'\b(pvc\s+ schedule\s+40|pvc\s+ schedule\s+80|pvc)\b',
                    r'\b(polietileno\s+hdpe|polietileno|pead)\b',
                    r'\b(polipropileno|pp)\b',
                    r'\b(abs|acrilonitrilo\s+butadieno\s+estireno)\b',
                    r'\b(teflón|ptfe)\b',
                    r'\b(cerámica\s+técnica|cerámica)\b',
                    r'\b(vidrio\s+borosilicato|vidrio)\b',
                    r'\b(elastómero\s+vITON|elastómero\s+nbr|elastómero)\b'
                ],
                'aliases': {
                    'acero inox': 'acero inoxidable',
                    'stainless': 'acero inoxidable',
                    '316l': 'acero inoxidable 316',
                    '304': 'acero inoxidable 304',
                    'al': 'aluminio',
                    'cu': 'cobre',
                    'ti': 'titanio'
                }
            },
            'pressure': {
                'patterns': [
                    r'\b(\d+(?:\.\d+)?)\s*(psi)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(bar)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(mpa)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(kpa)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(pa)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(atm)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(torr)\b',
                    r'\b(presión\s+de\s+trabajo|presión\s+máxima|presión\s+operativa)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(psi|bar|mpa|kpa)\b',
                    r'\b(maximum\s+pressure|working\s+pressure|operating\s+pressure)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(psi|bar|mpa)\b'
                ],
                'context_words': [
                    'presión', 'pressure', 'bar', 'psi', 'mpa', 'kpa', 'trabajo', 'working', 'máxima', 'maximum', 'operativa', 'operating'
                ]
            },
            'temperature': {
                'patterns': [
                    r'\b(\-?\d+(?:\.\d+)?)\s*(°c|°f|k|r)\b',
                    r'\b(\-?\d+(?:\.\d+)?)\s*(c|f|k|r)\b',
                    r'\b(temperatura\s+de\s+operación|temperatura\s+de\s+trabajo|temperatura\s+mínima|temperatura\s+máxima)\s*[:\-]?\s*(\-?\d+(?:\.\d+)?)\s*(°?[cCfFkKrR])\b',
                    r'\b(operating\s+temperature|working\s+temperature|min\s+temperature|max\s+temperature)\s*[:\-]?\s*(\-?\d+(?:\.\d+)?)\s*(°?[cCfFkKrR])\b',
                    r'\b(desde|hasta|de|a|between|from)\s+(\-?\d+(?:\.\d+)?)\s*(°?[cCfFkKrR])\s+(hasta|a|to)\s+(\-?\d+(?:\.\d+)?)\s*(°?[cCfFkKrR])\b'
                ],
                'context_words': [
                    'temperatura', 'temperature', '°c', '°f', 'k', 'operación', 'operating', 'trabajo', 'working'
                ]
            },
            'dimensions': {
                'patterns': [
                    r'\b(\d+(?:\.\d+)?)\s*(mm)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(cm)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(m)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(in|inch|pulgada)\b',
                    r'\b(\d+(?:\/\d+)?)"\s*(?:x|×)\s*(\d+(?:\/\d+)?)"\s*(?:x|×)?\s*(\d+(?:\/\d+)?)"?\b',
                    r'\b(largo|ancho|alto|espesor|diámetro|radio)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|in)\b',
                    r'\b(length|width|height|thickness|diameter|radius)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|in)\b'
                ],
                'context_words': [
                    'dimensión', 'dimension', 'tamaño', 'size', 'largo', 'length', 'ancho', 'width', 'alto', 'height', 'espesor', 'thickness'
                ]
            },
            'voltage': {
                'patterns': [
                    r'\b(\d+(?:\.\d+)?)\s*(v|volt|voltio)\b',
                    r'\b(\d+(?:\.\d+)?)\s*(kv|kilovolt)\b',
                    r'\b(\d+)\s*-\s*(\d+)\s*(v|volt)\b',
                    r'\b(voltaje\s+nominal|voltaje\s+de\s+entrada|voltaje\s+de\s+salida)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(v|volt)\b',
                    r'\b(nominal\s+voltage|input\s+voltage|output\s+voltage)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(v|volt)\b'
                ],
                'context_words': [
                    'voltaje', 'voltage', 'v', 'volt', 'entrada', 'input', 'salida', 'output', 'nominal'
                ]
            },
            'weight': {
                'patterns': [
                    r'\b(\d+(?:\.\d+)?)\s*(kg|g|lb|lbs|gramo|gramos|kilogramo|kilogramos)\b',
                    r'\b(peso\s+neto|peso\s+bruto)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(kg|g|lb|lbs)\b',
                    r'\b(net\s+weight|gross\s+weight)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(kg|g|lb|lbs)\b'
                ],
                'context_words': [
                    'peso', 'weight', 'kg', 'g', 'lb', 'lbs', 'neto', 'net', 'bruto', 'gross'
                ]
            },
            'frequency': {
                'patterns': [
                    r'\b(\d+(?:\.\d+)?)\s*(hz|khz|mhz|hz)\b',
                    r'\b(frecuencia\s+de\s+operación|frecuencia\s+nominal)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(hz|khz|mhz)\b',
                    r'\b(operating\s+frequency|nominal\s+frequency)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(hz|khz|mhz)\b'
                ],
                'context_words': [
                    'frecuencia', 'frequency', 'hz', 'khz', 'mhz', 'operación', 'operating', 'nominal'
                ]
            },
            'power': {
                'patterns': [
                    r'\b(\d+(?:\.\d+)?)\s*(w|kw|hp|cv|vatio|vatios|kilovatio|kilovatios|caballo\s+de\s+fuerza)\b',
                    r'\b(potencia\s+nominal|potencia\s+de\s+salida)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(w|kw|hp|cv)\b',
                    r'\b(nominal\s+power|output\s+power)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(w|kw|hp|cv)\b'
                ],
                'context_words': [
                    'potencia', 'power', 'w', 'kw', 'hp', 'cv', 'nominal', 'salida', 'output'
                ]
            }
        }
    
    def _build_material_dictionary(self) -> Dict[str, Dict[str, Any]]:
        """Construir diccionario de materiales"""
        return {
            'acero_inoxidable_316': {
                'aliases': ['316', '316l', 'acero inox 316', 'stainless 316'],
                'properties': {
                    'corrosion_resistance': 'excelente',
                    'temperature_range': '-253°C a 815°C',
                    'applications': ['química', 'farmacéutica', 'alimentaria']
                }
            },
            'acero_inoxidable_304': {
                'aliases': ['304', '304l', 'acero inox 304', 'stainless 304'],
                'properties': {
                    'corrosion_resistance': 'buena',
                    'temperature_range': '-196°C a 800°C',
                    'applications': ['general', 'construcción', 'automoción']
                }
            },
            'aluminio_6061': {
                'aliases': ['6061', 'al 6061', 'aluminio aleación 6061'],
                'properties': {
                    'weight': 'ligero',
                    'strength': 'medio-alto',
                    'corrosion_resistance': 'buena',
                    'applications': ['aeroespacial', 'automotriz', 'estructural']
                }
            },
            'pvc': {
                'aliases': ['pvc-u', 'pvc-c', 'policloruro de vinilo'],
                'properties': {
                    'corrosion_resistance': 'excelente',
                    'temperature_range': '0°C a 60°C',
                    'applications': ['fontanería', 'química', 'construcción']
                }
            }
        }
    
    def _build_unit_conversions(self) -> Dict[str, Dict[str, float]]:
        """Construir conversiones de unidades"""
        return {
            'pressure': {
                'psi': 1.0,
                'bar': 0.0689476,
                'mpa': 0.00689476,
                'kpa': 6.89476,
                'pa': 6894.76,
                'atm': 0.068046,
                'torr': 51.7149
            },
            'temperature': {
                'c': 1.0,
                'f': 1.8,
                'k': 1.0,
                'r': 1.8
            },
            'dimension': {
                'mm': 1.0,
                'cm': 10.0,
                'm': 1000.0,
                'in': 25.4,
                'inch': 25.4
            },
            'weight': {
                'g': 1.0,
                'kg': 1000.0,
                'lb': 453.592,
                'lbs': 453.592
            }
        }
    
    def extract_features(self, text: str) -> ExtractedFeatures:
        """Extraer todas las características del texto"""
        if not text:
            return ExtractedFeatures(
                material=None, pressure=None, temperature=None, dimensions=[],
                voltage=None, weight=None, frequency=None, power=None,
                standards=[], materials=[], product_types=[], overall_confidence=0.0
            )
        
        # Extraer cada tipo de característica
        material = self._extract_material(text)
        pressure = self._extract_pressure(text)
        temperature = self._extract_temperature(text)
        dimensions = self._extract_dimensions(text)
        voltage = self._extract_voltage(text)
        weight = self._extract_weight(text)
        frequency = self._extract_frequency(text)
        power = self._extract_power(text)
        
        # Extraer listas de características
        standards = self._extract_standards(text)
        materials = self._extract_materials_list(text)
        product_types = self._extract_product_types(text)
        
        # Calcular confianza general
        confidence_scores = [
            material.confidence if material else 0,
            pressure.confidence if pressure else 0,
            temperature.confidence if temperature else 0,
            sum([d.confidence for d in dimensions]) / max(len(dimensions), 1),
            voltage.confidence if voltage else 0,
            weight.confidence if weight else 0,
            frequency.confidence if frequency else 0,
            power.confidence if power else 0
        ]
        
        overall_confidence = sum(confidence_scores) / len([s for s in confidence_scores if s > 0])
        
        return ExtractedFeatures(
            material=material,
            pressure=pressure,
            temperature=temperature,
            dimensions=dimensions,
            voltage=voltage,
            weight=weight,
            frequency=frequency,
            power=power,
            standards=standards,
            materials=materials,
            product_types=product_types,
            overall_confidence=overall_confidence
        )
    
    def _extract_material(self, text: str) -> Optional[FeatureValue]:
        """Extraer material del texto"""
        patterns = self.patterns['material']['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                material_text = match.group(0)
                
                # Buscar alias
                for alias, standard in self.patterns['material']['aliases'].items():
                    if alias.lower() in material_text.lower():
                        material_text = standard
                        break
                
                return FeatureValue(
                    value=material_text,
                    unit="material",
                    confidence=0.9,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=material_text
                )
        
        return None
    
    def _extract_pressure(self, text: str) -> Optional[FeatureValue]:
        """Extraer presión del texto"""
        patterns = self.patterns['pressure']['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                # Determinar si hay grupos múltiples
                if len(match.groups()) >= 2:
                    pressure_value = match.group(1)
                    unit = match.group(2)
                else:
                    pressure_value = match.group(1)
                    unit = match.group(2)
                
                return FeatureValue(
                    value=pressure_value,
                    unit=unit.lower(),
                    confidence=0.8,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=match.group(0)
                )
        
        return None
    
    def _extract_temperature(self, text: str) -> Optional[FeatureValue]:
        """Extraer temperatura del texto"""
        patterns = self.patterns['temperature']['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                if len(match.groups()) >= 2:
                    temp_value = match.group(1)
                    unit = match.group(2)
                else:
                    temp_value = match.group(1)
                    unit = match.group(2)
                
                return FeatureValue(
                    value=temp_value,
                    unit=unit.lower(),
                    confidence=0.8,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=match.group(0)
                )
        
        return None
    
    def _extract_dimensions(self, text: str) -> List[FeatureValue]:
        """Extraer dimensiones del texto"""
        dimensions = []
        patterns = self.patterns['dimensions']['patterns']
        
        for pattern in patterns:
            matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in matches:
                if len(match.groups()) >= 2:
                    dim_value = match.group(1)
                    unit = match.group(2)
                else:
                    dim_value = match.group(1)
                    unit = match.group(2)
                
                dimensions.append(FeatureValue(
                    value=dim_value,
                    unit=unit.lower(),
                    confidence=0.75,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=match.group(0)
                ))
        
        return dimensions
    
    def _extract_voltage(self, text: str) -> Optional[FeatureValue]:
        """Extraer voltaje del texto"""
        patterns = self.patterns['voltage']['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                if len(match.groups()) >= 2:
                    voltage_value = match.group(1)
                    unit = match.group(2)
                else:
                    voltage_value = match.group(1)
                    unit = match.group(2)
                
                return FeatureValue(
                    value=voltage_value,
                    unit=unit.lower(),
                    confidence=0.8,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=match.group(0)
                )
        
        return None
    
    def _extract_weight(self, text: str) -> Optional[FeatureValue]:
        """Extraer peso del texto"""
        patterns = self.patterns['weight']['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                if len(match.groups()) >= 2:
                    weight_value = match.group(1)
                    unit = match.group(2)
                else:
                    weight_value = match.group(1)
                    unit = match.group(2)
                
                return FeatureValue(
                    value=weight_value,
                    unit=unit.lower(),
                    confidence=0.7,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=match.group(0)
                )
        
        return None
    
    def _extract_frequency(self, text: str) -> Optional[FeatureValue]:
        """Extraer frecuencia del texto"""
        patterns = self.patterns['frequency']['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                if len(match.groups()) >= 2:
                    freq_value = match.group(1)
                    unit = match.group(2)
                else:
                    freq_value = match.group(1)
                    unit = match.group(2)
                
                return FeatureValue(
                    value=freq_value,
                    unit=unit.lower(),
                    confidence=0.7,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=match.group(0)
                )
        
        return None
    
    def _extract_power(self, text: str) -> Optional[FeatureValue]:
        """Extraer potencia del texto"""
        patterns = self.patterns['power']['patterns']
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                if len(match.groups()) >= 2:
                    power_value = match.group(1)
                    unit = match.group(2)
                else:
                    power_value = match.group(1)
                    unit = match.group(2)
                
                return FeatureValue(
                    value=power_value,
                    unit=unit.lower(),
                    confidence=0.7,
                    start_pos=match.start(),
                    end_pos=match.end(),
                    context=self._extract_context(text, match.start(), match.end()),
                    raw_match=match.group(0)
                )
        
        return None
    
    def _extract_standards(self, text: str) -> List[str]:
        """Extraer estándares y normas"""
        standards = []
        standard_patterns = [
            r'\bISO\s*\d+[\-\w]*\b',
            r'\bDIN\s*\d+[\-\w]*\b',
            r'\bANSI\s*[\w\d\-]+\b',
            r'\bASME\s*[\w\d\-]+\b',
            r'\bIEEE\s*[\w\d\-]+\b',
            r'\bIEC\s*[\w\d\-]+\b',
            r'\bAPI\s*[\w\d\-]*\b',
            r'\bASTM\s*[\w\d\-]+\b',
            r'\bNEMA\s*[\w\d\-]+\b',
            r'\bUL\s*[\w\d\-]+\b',
            r'\bCE\b',
            r'\bCSA\b'
        ]
        
        for pattern in standard_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            standards.extend(matches)
        
        return list(set(standards))
    
    def _extract_materials_list(self, text: str) -> List[str]:
        """Extraer lista de materiales del texto"""
        materials = []
        
        for material_name, material_info in self.material_dictionary.items():
            # Verificar nombre estándar
            if re.search(rf'\b{re.escape(material_name.replace("_", " "))}\b', text, re.IGNORECASE):
                materials.append(material_name)
            
            # Verificar alias
            for alias in material_info['aliases']:
                if re.search(rf'\b{re.escape(alias)}\b', text, re.IGNORECASE):
                    materials.append(material_name)
                    break
        
        return list(set(materials))
    
    def _extract_product_types(self, text: str) -> List[str]:
        """Extraer tipos de productos"""
        product_types = []
        
        type_patterns = [
            r'\b(válvula|valve)\s+(?:de\s+)?(compuerta|bola|mariposa|globo|retención|mezcladora|reguladora|antirretorno)\b',
            r'\b(bomba|pump)\s+(?:de\s+)?(centrífuga|desplazamiento|submersible|sumergible)\b',
            r'\b(motor|motor\s+eléctrico|engine)\s+(?:de\s+)?(ac|dc|síncrono|asíncrono|trifásico|monofásico)\b',
            r'\b(sensor|sensor\s+de|probe|transmisor)\s+(?:de\s+)?(temperatura|presión|flujo|nivel|proximidad)\b',
            r'\b(actuador|actuator)\s+(?:de\s+)?(neumático|hidráulico|eléctrico|servo)\b',
            r'\b(filtro|filter)\s+(?:de\s+)?(aceite|agua|aire|gas|líquido)\b',
            r'\b(intercambiador|heat\s+exchanger)\s+(?:de\s+)?(placas|tubular|compacto)\b'
        ]
        
        for pattern in type_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches:
                product_types.append(f"{match[0]} {match[1]}")
        
        return list(set(product_types))
    
    def _extract_context(self, text: str, start: int, end: int, context_size: int = 50) -> str:
        """Extraer contexto alrededor de una coincidencia"""
        context_start = max(0, start - context_size)
        context_end = min(len(text), end + context_size)
        return text[context_start:context_end].strip()
    
    def convert_units(self, value: float, from_unit: str, to_unit: str, category: str) -> Optional[float]:
        """Convertir entre unidades"""
        if category not in self.unit_conversions:
            return None
        
        conversions = self.unit_conversions[category]
        
        if from_unit not in conversions or to_unit not in conversions:
            return None
        
        # Convertir a base y luego a destino
        base_value = value / conversions[from_unit]
        return base_value * conversions[to_unit]

# Exportar clases principales
__all__ = [
    'IndustrialFeatureExtractor',
    'FeatureValue',
    'ExtractedFeatures'
]