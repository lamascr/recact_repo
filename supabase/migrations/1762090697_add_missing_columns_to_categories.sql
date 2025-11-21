-- Migration: add_missing_columns_to_categories
-- Created at: 1762090697

-- Agregar columnas faltantes a la tabla categories
ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS depth INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS path TEXT,
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1;

-- Crear índices para las nuevas columnas
CREATE INDEX IF NOT EXISTS idx_categories_depth ON categories(depth);
CREATE INDEX IF NOT EXISTS idx_categories_path ON categories(path);;