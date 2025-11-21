"""
Setup script para el Sistema NLP de Clasificación de Productos Industriales
"""

from setuptools import setup, find_packages
import os
from pathlib import Path

# Leer README para long description
README_PATH = Path(__file__).parent / "README_DOCS.md"
long_description = ""
if README_PATH.exists():
    with open(README_PATH, 'r', encoding='utf-8') as f:
        long_description = f.read()

# Leer requirements
REQUIREMENTS_PATH = Path(__file__).parent / "requirements.txt"
requirements = []
if REQUIREMENTS_PATH.exists():
    with open(REQUIREMENTS_PATH, 'r', encoding='utf-8') as f:
        requirements = [line.strip() for line in f if line.strip() and not line.startswith('#')]

setup(
    name="nlp-product-classification",
    version="1.0.0",
    author="Sistema NLP Team",
    author_email="nlp-team@example.com",
    description="Sistema NLP para clasificación automática de productos industriales",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/company/nlp-product-classification",
    packages=find_packages(),
    classifiers=[
        "Development Status :: 5 - Production/Stable",
        "Intended Audience :: Manufacturing",
        "Intended Audience :: Science/Research",
        "Topic :: Scientific/Engineering :: Artificial Intelligence",
        "Topic :: Software Development :: Libraries :: Python Modules",
        "License :: OSI Approved :: MIT License",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.8",
        "Programming Language :: Python :: 3.9",
        "Programming Language :: Python :: 3.10",
        "Programming Language :: Python :: 3.11",
        "Operating System :: OS Independent",
    ],
    python_requires=">=3.8",
    install_requires=requirements,
    extras_require={
        "dev": [
            "pytest>=7.4.0",
            "black>=23.0.0",
            "flake8>=6.0.0",
            "mypy>=1.4.0",
            "pre-commit>=3.0.0",
            "jupyter>=1.0.0",
            "notebook>=6.5.0",
            "ipywidgets>=8.0.0"
        ],
        "gpu": [
            "torch[cuda]>=2.0.0",
            "torch-audio[cuda]",
            "torch-vision[cuda]",
            "torchaudio[cuda]"
        ],
        "all": [
            "torch[cuda]>=2.0.0",
            "torch-audio[cuda]",
            "torch-vision[cuda]", 
            "torchaudio[cuda]",
            "pytest>=7.4.0",
            "black>=23.0.0",
            "flake8>=6.0.0",
            "mypy>=1.4.0",
            "jupyter>=1.0.0"
        ]
    },
    entry_points={
        "console_scripts": [
            "nlp-train=scripts.train:main",
            "nlp-classify=scripts.classify:main", 
            "nlp-evaluate=scripts.evaluate:main",
            "nlp-demo=demo:main",
            "nlp-system=nlp_classification.cli:main"
        ]
    },
    package_data={
        "nlp_product_classification": [
            "config/*.json",
            "data/*.json",
            "data/*.txt",
            "models/*.json",
            "logs/*.log"
        ]
    },
    include_package_data=True,
    zip_safe=False,
    keywords=[
        "nlp", "machine-learning", "classification", "text-processing",
        "industrial", "products", "semantic-analysis", "transformers",
        "feature-extraction", "similarity-matching", "metadata-generation"
    ],
    project_urls={
        "Bug Reports": "https://github.com/company/nlp-product-classification/issues",
        "Source": "https://github.com/company/nlp-product-classification",
        "Documentation": "https://nlp-product-classification.readthedocs.io/",
    },
)