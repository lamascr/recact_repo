"""
Sistema de clasificación semántica usando transformers para productos industriales
"""

import torch
import torch.nn as nn
from transformers import (
    AutoTokenizer, AutoModel, AutoConfig,
    TrainingArguments, Trainer, DataCollatorWithPadding,
    EarlyStoppingCallback
)
from torch.utils.data import Dataset
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass
import json
import pickle
from pathlib import Path

@dataclass
class ClassificationResult:
    """Resultado de clasificación"""
    predicted_category: str
    confidence: float
    all_probabilities: Dict[str, float]
    hierarchical_path: List[str]
    features_used: List[str]
    processing_time: float

@dataclass
class TrainingExample:
    """Ejemplo de entrenamiento"""
    text: str
    category: str
    subcategory: str
    features: Dict[str, Any]
    metadata: Dict[str, Any]

class IndustrialDataset(Dataset):
    """Dataset para entrenamiento de clasificación industrial"""
    
    def __init__(self, examples: List[TrainingExample], tokenizer, max_length: int = 512):
        self.examples = examples
        self.tokenizer = tokenizer
        self.max_length = max_length
        self.category_to_id = self._build_category_mapping()
        self.id_to_category = {v: k for k, v in self.category_to_id.items()}
    
    def _build_category_mapping(self) -> Dict[str, int]:
        """Construir mapeo de categorías a IDs"""
        categories = set()
        for example in self.examples:
            category_path = f"{example.category}>{example.subcategory}"
            categories.add(category_path)
        
        return {cat: idx for idx, cat in enumerate(sorted(categories))}
    
    def __len__(self):
        return len(self.examples)
    
    def __getitem__(self, idx):
        example = self.examples[idx]
        
        # Preparar texto combinando descripción y características
        text = self._prepare_text(example)
        
        # Tokenizar
        encoding = self.tokenizer(
            text,
            truncation=True,
            padding='max_length',
            max_length=self.max_length,
            return_tensors='pt'
        )
        
        # Obtener ID de categoría
        category_path = f"{example.category}>{example.subcategory}"
        label_id = self.category_to_id[category_path]
        
        return {
            'input_ids': encoding['input_ids'].flatten(),
            'attention_mask': encoding['attention_mask'].flatten(),
            'labels': torch.tensor(label_id, dtype=torch.long),
            'text': example.text,
            'category': example.category,
            'subcategory': example.subcategory
        }
    
    def _prepare_text(self, example: TrainingExample) -> str:
        """Preparar texto para tokenización"""
        # Construir texto enriquecido con características
        parts = [example.text]
        
        # Agregar características si existen
        if example.features:
            features_text = []
            for key, value in example.features.items():
                if isinstance(value, list):
                    features_text.extend([f"{key}:{v}" for v in value])
                else:
                    features_text.append(f"{key}:{value}")
            
            if features_text:
                parts.append(" | ".join(features_text))
        
        # Agregar metadatos relevantes
        if example.metadata:
            metadata_parts = []
            if 'material' in example.metadata:
                metadata_parts.append(f"material:{example.metadata['material']}")
            if 'standards' in example.metadata:
                metadata_parts.append(f"standards:{','.join(example.metadata['standards'])}")
            
            if metadata_parts:
                parts.append(" | ".join(metadata_parts))
        
        return " ".join(parts)

class IndustrialClassifier(nn.Module):
    """Clasificador industrial basado en transformers"""
    
    def __init__(self, model_name: str, num_categories: int, dropout_rate: float = 0.3):
        super().__init__()
        
        # Cargar configuración del modelo base
        self.config = AutoConfig.from_pretrained(model_name)
        
        # Cargar modelo base
        self.transformer = AutoModel.from_pretrained(model_name, config=self.config)
        
        # Configurar dropout adicional
        self.dropout = nn.Dropout(dropout_rate)
        
        # Capa de clasificación
        hidden_size = self.config.hidden_size
        self.classifier = nn.Sequential(
            nn.Linear(hidden_size, hidden_size // 2),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(hidden_size // 2, hidden_size // 4),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(hidden_size // 4, num_categories)
        )
        
        # Inicializar pesos
        self._init_weights()
    
    def _init_weights(self):
        """Inicializar pesos de las capas"""
        for module in self.classifier.modules():
            if isinstance(module, nn.Linear):
                torch.nn.init.xavier_uniform_(module.weight)
                if module.bias is not None:
                    torch.nn.init.zeros_(module.bias)
    
    def forward(self, input_ids, attention_mask, labels=None):
        # Obtener embeddings del transformer
        outputs = self.transformer(input_ids=input_ids, attention_mask=attention_mask)
        
        # Usar [CLS] token
        pooled_output = outputs.pooler_output
        pooled_output = self.dropout(pooled_output)
        
        # Clasificar
        logits = self.classifier(pooled_output)
        
        loss = None
        if labels is not None:
            loss_fn = nn.CrossEntropyLoss()
            loss = loss_fn(logits, labels)
        
        return {
            'loss': loss,
            'logits': logits,
            'hidden_states': pooled_output
        }

class SemanticClassifier:
    """Clasificador semántico para productos industriales"""
    
    def __init__(self, model_name: str = "distilbert-base-uncased", cache_dir: str = None):
        self.model_name = model_name
        self.cache_dir = cache_dir
        
        # Componentes del modelo
        self.tokenizer = None
        self.model = None
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        
        # Metadatos de entrenamiento
        self.category_mapping = {}
        self.id_to_category = {}
        self.training_history = []
        
        # Configuración de clasificación
        self.confidence_threshold = 0.6
        self.max_sequence_length = 512
        
        # Inicializar tokenizer
        self._initialize_tokenizer()
    
    def _initialize_tokenizer(self):
        """Inicializar tokenizer"""
        self.tokenizer = AutoTokenizer.from_pretrained(
            self.model_name,
            cache_dir=self.cache_dir
        )
        
        # Agregar tokens especiales para el dominio industrial
        special_tokens = [
            "[MATERIAL]", "[PRESSURE]", "[TEMPERATURE]", "[DIMENSION]",
            "[VOLTAGE]", "[STANDARD]", "[PRODUCT_TYPE]"
        ]
        
        self.tokenizer.add_tokens(special_tokens)
    
    def prepare_training_data(self, raw_data: List[Dict[str, Any]]) -> List[TrainingExample]:
        """Preparar datos para entrenamiento"""
        training_examples = []
        
        for item in raw_data:
            try:
                example = TrainingExample(
                    text=item.get('description', ''),
                    category=item.get('category', 'general'),
                    subcategory=item.get('subcategory', 'otro'),
                    features=item.get('features', {}),
                    metadata=item.get('metadata', {})
                )
                training_examples.append(example)
            except Exception as e:
                print(f"Error procesando item: {e}")
                continue
        
        return training_examples
    
    def train(self, training_examples: List[TrainingExample], 
              validation_split: float = 0.2,
              output_dir: str = "./models/classifier",
              epochs: int = 10,
              batch_size: int = 16,
              learning_rate: float = 2e-5) -> Dict[str, Any]:
        """Entrenar el clasificador"""
        
        print(f"Iniciando entrenamiento con {len(training_examples)} ejemplos...")
        
        # Preparar datasets
        dataset = IndustrialDataset(training_examples, self.tokenizer, self.max_sequence_length)
        
        # Dividir en entrenamiento y validación
        train_size = int(len(dataset) * (1 - validation_split))
        val_size = len(dataset) - train_size
        
        train_dataset, val_dataset = torch.utils.data.random_split(
            dataset, [train_size, val_size]
        )
        
        # Construir modelo
        num_categories = len(dataset.category_to_id)
        self.category_mapping = dataset.category_to_id
        self.id_to_category = dataset.id_to_category
        
        self.model = IndustrialClassifier(
            self.model_name, 
            num_categories,
            dropout_rate=0.3
        )
        
        # Redimensionar embeddings para tokens especiales
        self.model.transformer.resize_token_embeddings(len(self.tokenizer))
        
        self.model.to(self.device)
        
        # Configurar argumentos de entrenamiento
        training_args = TrainingArguments(
            output_dir=output_dir,
            num_train_epochs=epochs,
            per_device_train_batch_size=batch_size,
            per_device_eval_batch_size=batch_size,
            warmup_steps=500,
            weight_decay=0.01,
            logging_dir=f"{output_dir}/logs",
            logging_steps=100,
            evaluation_strategy="epoch",
            save_strategy="epoch",
            load_best_model_at_end=True,
            metric_for_best_model="eval_loss",
            greater_is_better=False,
            save_total_limit=3,
            learning_rate=learning_rate,
            gradient_accumulation_steps=2,
            fp16=torch.cuda.is_available(),
            report_to=None  # Deshabilitar wandb
        )
        
        # Data collator
        data_collator = DataCollatorWithPadding(tokenizer=self.tokenizer)
        
        # Función de métrica personalizada
        def compute_metrics(eval_pred):
            predictions, labels = eval_pred
            predictions = np.argmax(predictions, axis=1)
            
            from sklearn.metrics import accuracy_score, precision_recall_fscore_support
            
            accuracy = accuracy_score(labels, predictions)
            precision, recall, f1, _ = precision_recall_fscore_support(
                labels, predictions, average='weighted'
            )
            
            return {
                'accuracy': accuracy,
                'precision': precision,
                'recall': recall,
                'f1': f1
            }
        
        # Crear trainer
        trainer = Trainer(
            model=self.model,
            args=training_args,
            train_dataset=train_dataset,
            eval_dataset=val_dataset,
            tokenizer=self.tokenizer,
            data_collator=data_collator,
            compute_metrics=compute_metrics,
            callbacks=[EarlyStoppingCallback(early_stopping_patience=3)]
        )
        
        # Entrenar
        print("Iniciando entrenamiento...")
        training_result = trainer.train()
        
        # Evaluar
        print("Evaluando modelo...")
        eval_result = trainer.evaluate()
        
        # Guardar modelo
        trainer.save_model(output_dir)
        self.tokenizer.save_pretrained(output_dir)
        
        # Guardar metadatos
        metadata = {
            'model_name': self.model_name,
            'num_categories': num_categories,
            'category_mapping': self.category_mapping,
            'training_args': training_args.to_dict(),
            'eval_results': eval_result,
            'training_history': training_result.history if hasattr(training_result, 'history') else []
        }
        
        with open(f"{output_dir}/metadata.json", 'w') as f:
            json.dump(metadata, f, indent=2, default=str)
        
        self.training_history.append({
            'timestamp': str(pd.Timestamp.now()),
            'num_examples': len(training_examples),
            'epochs': epochs,
            'eval_results': eval_result,
            'model_path': output_dir
        })
        
        print(f"Entrenamiento completado. Resultados: {eval_result}")
        
        return eval_result
    
    def classify(self, text: str, features: Dict[str, Any] = None, 
                 metadata: Dict[str, Any] = None) -> ClassificationResult:
        """Clasificar un producto"""
        import time
        start_time = time.time()
        
        if not self.model:
            raise ValueError("Modelo no entrenado. Ejecute train() primero.")
        
        # Preparar texto
        processed_text = self._prepare_classification_text(text, features, metadata)
        
        # Tokenizar
        encoding = self.tokenizer(
            processed_text,
            truncation=True,
            padding='max_length',
            max_length=self.max_sequence_length,
            return_tensors='pt'
        )
        
        # Mover a dispositivo
        input_ids = encoding['input_ids'].to(self.device)
        attention_mask = encoding['attention_mask'].to(self.device)
        
        # Predicción
        with torch.no_grad():
            outputs = self.model(input_ids, attention_mask)
            logits = outputs['logits']
            probabilities = torch.softmax(logits, dim=-1)
            predicted_id = torch.argmax(probabilities, dim=-1).item()
            confidence = probabilities[0][predicted_id].item()
        
        # Obtener categoría predicha
        predicted_category = self.id_to_category.get(predicted_id, "unknown")
        category_parts = predicted_category.split('>')
        
        processing_time = time.time() - start_time
        
        # Construir resultado
        all_probs = {
            self.id_to_category.get(i, f"category_{i}"): prob.item()
            for i, prob in enumerate(probabilities[0])
        }
        
        return ClassificationResult(
            predicted_category=predicted_category,
            confidence=confidence,
            all_probabilities=all_probs,
            hierarchical_path=category_parts,
            features_used=list(features.keys()) if features else [],
            processing_time=processing_time
        )
    
    def _prepare_classification_text(self, text: str, features: Dict[str, Any] = None, 
                                   metadata: Dict[str, Any] = None) -> str:
        """Preparar texto para clasificación"""
        # Limpiar texto base
        clean_text = text.strip()
        
        # Agregar tokens especiales para características
        feature_tokens = []
        
        if features:
            for key, value in features.items():
                if isinstance(value, list):
                    for v in value:
                        feature_tokens.append(f"[{key.upper()}] {v}")
                else:
                    feature_tokens.append(f"[{key.upper()}] {value}")
        
        if metadata:
            for key, value in metadata.items():
                if isinstance(value, list):
                    feature_tokens.extend([f"[{key.upper()}] {v}" for v in value])
                else:
                    feature_tokens.append(f"[{key.upper()}] {value}")
        
        # Combinar todo
        combined_text = clean_text
        if feature_tokens:
            combined_text += " " + " ".join(feature_tokens)
        
        return combined_text
    
    def classify_batch(self, texts: List[str], 
                      features_list: List[Dict[str, Any]] = None,
                      metadata_list: List[Dict[str, Any]] = None) -> List[ClassificationResult]:
        """Clasificar lote de productos"""
        results = []
        
        for i, text in enumerate(texts):
            features = features_list[i] if features_list and i < len(features_list) else None
            metadata = metadata_list[i] if metadata_list and i < len(metadata_list) else None
            
            result = self.classify(text, features, metadata)
            results.append(result)
        
        return results
    
    def load_model(self, model_path: str):
        """Cargar modelo entrenado"""
        try:
            # Cargar metadatos
            with open(f"{model_path}/metadata.json", 'r') as f:
                metadata = json.load(f)
            
            self.category_mapping = metadata['category_mapping']
            self.id_to_category = {v: k for k, v in self.category_mapping.items()}
            
            # Cargar tokenizer y modelo
            self.tokenizer = AutoTokenizer.from_pretrained(model_path)
            
            num_categories = metadata['num_categories']
            self.model = IndustrialClassifier(
                metadata['model_name'],
                num_categories
            )
            
            # Cargar pesos del modelo
            self.model.load_state_dict(torch.load(f"{model_path}/pytorch_model.bin", map_location=self.device))
            self.model.to(self.device)
            self.model.eval()
            
            print(f"Modelo cargado desde {model_path}")
            
        except Exception as e:
            raise Exception(f"Error cargando modelo: {e}")
    
    def save_model(self, model_path: str):
        """Guardar modelo entrenado"""
        if not self.model:
            raise ValueError("No hay modelo para guardar")
        
        # Crear directorio
        Path(model_path).mkdir(parents=True, exist_ok=True)
        
        # Guardar modelo y tokenizer
        self.model.save_pretrained(model_path)
        self.tokenizer.save_pretrained(model_path)
        
        # Guardar metadatos adicionales
        metadata = {
            'model_name': self.model_name,
            'num_categories': len(self.category_mapping),
            'category_mapping': self.category_mapping,
            'training_history': self.training_history
        }
        
        with open(f"{model_path}/additional_metadata.json", 'w') as f:
            json.dump(metadata, f, indent=2, default=str)
        
        print(f"Modelo guardado en {model_path}")
    
    def evaluate_model(self, test_examples: List[TrainingExample]) -> Dict[str, float]:
        """Evaluar modelo en conjunto de prueba"""
        if not self.model:
            raise ValueError("Modelo no entrenado")
        
        correct = 0
        total = len(test_examples)
        all_predictions = []
        all_labels = []
        
        for example in test_examples:
            result = self.classify(
                example.text, 
                example.features, 
                example.metadata
            )
            
            # Obtener categoría real
            real_category = f"{example.category}>{example.subcategory}"
            
            predicted = result.predicted_category
            all_predictions.append(predicted)
            all_labels.append(real_category)
            
            if predicted == real_category:
                correct += 1
        
        accuracy = correct / total
        
        # Métricas adicionales
        from sklearn.metrics import precision_recall_fscore_support
        
        precision, recall, f1, _ = precision_recall_fscore_support(
            all_labels, all_predictions, average='weighted'
        )
        
        return {
            'accuracy': accuracy,
            'precision': precision,
            'recall': recall,
            'f1': f1,
            'total_samples': total,
            'correct_predictions': correct
        }

# Import pandas para las métricas de tiempo
import pandas as pd

# Exportar clases principales
__all__ = [
    'SemanticClassifier',
    'ClassificationResult',
    'TrainingExample',
    'IndustrialClassifier'
]