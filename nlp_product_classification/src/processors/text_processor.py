"""
Procesadores de texto especializados para descripciones técnicas industriales
"""

import re
import string
from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass

@dataclass
class ProcessingResult:
    """Resultado del procesamiento de texto"""
    original_text: str
    cleaned_text: str
    tokens: List[str]
    technical_terms: List[str]
    normalized_terms: List[str]
    entities: List[Dict[str, Any]]
    confidence_score: float

class TechnicalTextProcessor:
    """Procesador especializado para texto técnico industrial"""
    
    def __init__(self):
        # Configurar stopwords en español e inglés
        self.stopwords = set(['el', 'la', 'de', 'que', 'y', 'en', 'un', 'es', 'se', 'no', 'te', 'lo', 'le', 'da', 'su', 'por', 'son', 'con', 'para', 'del', 'las', 'una', 'have', 'has', 'will', 'was', 'are', 'been', 'being', 'made', 'make', 'one', 'two', 'three'])
        
        # Patrones técnicos especializados
        self._setup_technical_patterns()
    
    def _setup_technical_patterns(self):
        """Configurar patrones técnicos especializados"""
        
        # Patrones para unidades de medida
        self.unit_patterns = {
            'pressure': [
                r'\b(\d+(?:\.\d+)?)\s*(?:psi|Psi|PSI|bar|Bar|BAR|MPa|pa|Pa|PA|kPa|torr|atm)\b',
                r'\b(?:presión|pressure)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:psi|bar|MPa|pa|kPa|torr|atm)\b'
            ],
            'temperature': [
                r'\b(\d+(?:\.\d+)?)\s*(?:°?[cCfFkKrR])\b',
                r'\b(?:temperatura|temperature)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:°?[cCfFkKrR])\b',
                r'\b(?:desde|desde\s+hasta|de|a)\s+(\d+(?:\.\d+)?)\s*(?:°?[cCfFkKrR])\s+(?:hasta|a)\s+(\d+(?:\.\d+)?)\s*(?:°?[cCfFkKrR])\b'
            ],
            'dimensions': [
                r'\b(\d+(?:\.\d+)?)\s*(?:mm|cm|m|in|inch|"|ft|yard|metro|centímetro)\b',
                r'\b(?:tamaño|dimensión|size|dimension)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:mm|cm|m|in|inch|")\b',
                r'\b(\d+(?:\/\d+)?)"?\s*(?:x|×)\s*(\d+(?:\/\d+)?)"?\s*(?:x|×)?\s*(\d+(?:\/\d+)?)"?\b'
            ],
            'voltage': [
                r'\b(\d+(?:\.\d+)?)\s*(?:v|V|volt|voltios|vac|vdc|kv)\b',
                r'\b(?:voltaje|voltage)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:v|volt|vac|vdc)\b'
            ]
        }
        
        # Patrones para materiales
        self.material_patterns = [
            r'\b(acero\s+inoxidable|acero\s+al\s+carbono|acero\s+galvanizado|acero\s+aleado)\b',
            r'\b(aluminio|hierro\s+fundido|hierro\s+dúctil|cobre|latón|bronce)\b',
            r'\b(titanio|níquel|cromo|zinc|estaño|plomo)\b',
            r'\b(pvc|polietileno|polipropileno|abs|teflón|delrin)\b',
            r'\b(cerámica|vidrio|goma|elastómero|neopreno|vITON)\b',
            r'\b(acero|metal|material)\s*\+?\s*(inoxidable|al\s+carbono|galvanizado)\b'
        ]
        
        # Patrones para tipos de productos
        self.product_type_patterns = [
            r'\b(válvula|valve)\s*(de\s+)?(compuerta|bola|mariposa|globo|retención|mezcladora|reguladora)\b',
            r'\b(bomba|pump)\s*(centrífuga|desplazamiento|succion|descarga)\b',
            r'\b(motor|motor\s+eléctrico|engine)\s*(ac|dc|síncrono|asíncrono)\b',
            r'\b(sensor|sensor\s*de|probe)\s*(temperatura|presión|flujo|nivel)\b',
            r'\b(actuador|actuator)\s*(neumático|hidráulico|eléctrico)\b'
        ]
        
        # Patrones para normas y estándares
        self.standard_patterns = [
            r'\b(ISO\s*\d+|DIN\s*\d+|ANSI\s*\w+|ASME\s*\w+|IEEE\s*\w+|IEC\s*\w+)\b',
            r'\b(NEMA|UL|CSA|CE|API\s*\w*|ASTM\s*\w*)\b',
            r'\b(estándar|norma|standard)\s*[:\-]?\s*(ISO|DIN|ANSI|ASME|IEEE|IEC)\b'
        ]
    
    def process_text(self, text: str) -> ProcessingResult:
        """Procesar texto técnico completo"""
        if not text or not isinstance(text, str):
            return ProcessingResult(
                original_text="",
                cleaned_text="",
                tokens=[],
                technical_terms=[],
                normalized_terms=[],
                entities=[],
                confidence_score=0.0
            )
        
        # Limpiar texto
        cleaned_text = self._clean_text(text)
        
        # Tokenizar
        tokens = self._tokenize_text(cleaned_text)
        
        # Extraer términos técnicos
        technical_terms = self._extract_technical_terms(text)
        
        # Normalizar términos
        normalized_terms = self._normalize_terms(technical_terms)
        
        # Extraer entidades
        entities = self._extract_entities(text)
        
        # Calcular score de confianza
        confidence_score = self._calculate_confidence(cleaned_text, technical_terms)
        
        return ProcessingResult(
            original_text=text,
            cleaned_text=cleaned_text,
            tokens=tokens,
            technical_terms=technical_terms,
            normalized_terms=normalized_terms,
            entities=entities,
            confidence_score=confidence_score
        )
    
    def _clean_text(self, text: str) -> str:
        """Limpiar texto técnico"""
        # Normalizar espacios
        text = re.sub(r'\s+', ' ', text)
        
        # Remover caracteres especiales excesivos
        text = re.sub(r'[^\w\s\-.,;:/()°\'\"%]', ' ', text)
        
        # Normalizar casos especiales
        text = re.sub(r'\s*(±|°)\s*', r'\1', text)
        text = re.sub(r'\s*%\s*', '%', text)
        
        return text.strip()
    
    def _tokenize_text(self, text: str) -> List[str]:
        """Tokenizar texto preservando términos técnicos"""
        # Tokenización simple por espacios y puntuación
        tokens = re.findall(r'\b\w+\b', text.lower())
        
        # Filtrar stopwords muy comunes
        tokens = [token for token in tokens if token not in self.stopwords]
        
        # Filtrar tokens muy cortos (menos de 2 caracteres)
        tokens = [token for token in tokens if len(token) >= 2]
        
        return tokens
    
    def _extract_technical_terms(self, text: str) -> List[str]:
        """Extraer términos técnicos usando patrones"""
        terms = []
        
        # Extraer usando patrones predefinidos
        all_patterns = (
            list(self.unit_patterns.values()) + 
            [self.material_patterns] + 
            [self.product_type_patterns] + 
            [self.standard_patterns]
        )
        
        for pattern_group in all_patterns:
            if isinstance(pattern_group, list):
                for pattern in pattern_group:
                    matches = re.findall(pattern, text, re.IGNORECASE)
                    if matches:
                        if isinstance(matches[0], tuple):
                            # Si es tupla, tomar el primer elemento no vacío
                            terms.extend([match for match in matches[0] if match])
                        else:
                            terms.extend(matches)
            else:
                matches = re.findall(pattern_group, text, re.IGNORECASE)
                terms.extend(matches)
        
        return list(set(terms))  # Remover duplicados
    
    def _normalize_terms(self, terms: List[str]) -> List[str]:
        """Normalizar términos técnicos"""
        normalized = []
        
        for term in terms:
            # Normalizar caso
            normalized_term = term.lower().strip()
            
            # Normalizar equivalencias comunes
            replacements = {
                r'\bacero\s+inoxidable\b': 'acero_inoxidable',
                r'\bacero\s+al\s+carbono\b': 'acero_carbono',
                r'\bpvc\b': 'pvc',
                r'\bpsi\b': 'psi',
                r'\bmpa\b': 'mpa',
                r'\bv\s*\/\s*dc\b': 'vdc',
                r'\bv\s*\/\s*ac\b': 'vac'
            }
            
            for pattern, replacement in replacements.items():
                normalized_term = re.sub(pattern, replacement, normalized_term)
            
            normalized.append(normalized_term)
        
        return normalized
    
    def _extract_entities(self, text: str) -> List[Dict[str, Any]]:
        """Extraer entidades nombradas del texto"""
        entities = []
        
        # Extraer entidades usando todos los patrones
        entity_patterns = {
            'pressure': self.unit_patterns['pressure'],
            'temperature': self.unit_patterns['temperature'],
            'dimension': self.unit_patterns['dimensions'],
            'voltage': self.unit_patterns['voltage'],
            'material': self.material_patterns,
            'product_type': self.product_type_patterns,
            'standard': self.standard_patterns
        }
        
        for entity_type, patterns in entity_patterns.items():
            for pattern in patterns:
                matches = re.finditer(pattern, text, re.IGNORECASE)
                for match in matches:
                    entities.append({
                        'type': entity_type,
                        'text': match.group(),
                        'value': match.groups()[0] if match.groups() else match.group(),
                        'start': match.start(),
                        'end': match.end(),
                        'confidence': 0.9  # Score por defecto alto para patrones específicos
                    })
        
        return entities
    
    def _calculate_confidence(self, cleaned_text: str, technical_terms: List[str]) -> float:
        """Calcular score de confianza para el procesamiento"""
        if not cleaned_text:
            return 0.0
        
        # Factores de confianza
        text_length_factor = min(len(cleaned_text) / 100, 1.0)
        technical_density_factor = min(len(technical_terms) / 10, 1.0)
        
        # Presencia de patrones técnicos
        has_technical_patterns = bool(
            re.search(r'\b\d+.*?(?:mm|cm|psi|bar|°c|°f|kv|v)\b', cleaned_text, re.IGNORECASE)
        )
        pattern_factor = 1.0 if has_technical_patterns else 0.5
        
        # Calcular score final
        confidence = (
            text_length_factor * 0.3 +
            technical_density_factor * 0.4 +
            pattern_factor * 0.3
        )
        
        return min(confidence, 1.0)

class IndustrialTextPreprocessor:
    """Preprocesador especializado para texto industrial"""
    
    def __init__(self):
        self.technical_processor = TechnicalTextProcessor()
    
    def preprocess_batch(self, texts: List[str], batch_size: int = 32) -> List[ProcessingResult]:
        """Preprocesar lote de textos"""
        results = []
        
        for i in range(0, len(texts), batch_size):
            batch = texts[i:i + batch_size]
            batch_results = [self.technical_processor.process_text(text) for text in batch]
            results.extend(batch_results)
        
        return results
    
    def extract_product_features(self, text: str) -> Dict[str, Any]:
        """Extraer características específicas del producto"""
        if not text:
            return {}
        
        # Procesar texto
        processed = self.technical_processor.process_text(text)
        
        # Extraer características específicas
        features = {
            'text_stats': {
                'length': len(text),
                'word_count': len(text.split()),
                'technical_density': len(processed.technical_terms) / max(len(text.split()), 1)
            },
            'technical_entities': processed.entities,
            'materials': self._extract_materials(text),
            'specifications': self._extract_specifications(text),
            'standards': self._extract_standards(text),
            'confidence': processed.confidence_score
        }
        
        return features
    
    def _extract_materials(self, text: str) -> List[str]:
        """Extraer materiales específicos"""
        materials = []
        
        material_keywords = {
            'acero_inoxidable': ['acero inoxidable', 'stainless steel', '316', '304'],
            'acero_carbono': ['acero al carbono', 'carbon steel'],
            'aluminio': ['aluminio', 'aluminum'],
            'hierro': ['hierro fundido', 'hierro dúctil', 'cast iron'],
            'cobre': ['cobre', 'copper'],
            'laton': ['latón', 'brass'],
            'bronze': ['bronce', 'bronze'],
            'pvc': ['pvc'],
            'titanio': ['titanio', 'titanium'],
            'ceramica': ['cerámica', 'ceramic'],
            'vidrio': ['vidrio', 'glass'],
            'elastomero': ['elastómero', 'rubber', 'goma']
        }
        
        for material, keywords in material_keywords.items():
            for keyword in keywords:
                if re.search(rf'\b{re.escape(keyword)}\b', text, re.IGNORECASE):
                    materials.append(material)
                    break
        
        return materials
    
    def _extract_specifications(self, text: str) -> Dict[str, str]:
        """Extraer especificaciones técnicas"""
        specs = {}
        
        # Presión
        pressure_match = re.search(
            r'(\d+(?:\.\d+)?)\s*(psi|bar|MPa|pa|kPa)',
            text, re.IGNORECASE
        )
        if pressure_match:
            specs['pressure'] = f"{pressure_match.group(1)} {pressure_match.group(2)}"
        
        # Temperatura
        temp_match = re.search(
            r'(\d+(?:\.\d+)?)\s*(°?[cCfFkKrR])',
            text, re.IGNORECASE
        )
        if temp_match:
            specs['temperature'] = f"{temp_match.group(1)} {temp_match.group(2)}"
        
        # Dimensiones
        dim_match = re.search(
            r'(\d+(?:\.\d+)?)\s*(mm|cm|m|in|inch|")',
            text, re.IGNORECASE
        )
        if dim_match:
            specs['dimension'] = f"{dim_match.group(1)} {dim_match.group(2)}"
        
        # Voltaje
        voltage_match = re.search(
            r'(\d+(?:\.\d+)?)\s*(v|volt|vac|vdc)',
            text, re.IGNORECASE
        )
        if voltage_match:
            specs['voltage'] = f"{voltage_match.group(1)} {voltage_match.group(2)}"
        
        return specs
    
    def _extract_standards(self, text: str) -> List[str]:
        """Extraer estándares y normas"""
        standards = []
        
        standard_patterns = [
            r'\bISO\s*\d+',
            r'\bDIN\s*\d+',
            r'\bANSI\s*\w+',
            r'\bASME\s*\w+',
            r'\bIEEE\s*\w+',
            r'\bIEC\s*\w+',
            r'\bAPI\s*\w*',
            r'\bASTM\s*\w*'
        ]
        
        for pattern in standard_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            standards.extend(matches)
        
        return list(set(standards))

# Exportar clases principales
__all__ = [
    'TechnicalTextProcessor',
    'IndustrialTextPreprocessor',
    'ProcessingResult'
]