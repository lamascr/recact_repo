import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

interface CategoryTreeNode {
  id: string;
  name: string;
  description?: string;
  color: string;
  icon?: string;
  parent_id?: string;
  depth: number;
  path: string;
  display_order: number;
  is_active: boolean;
  children?: CategoryTreeNode[];
  expanded?: boolean;
  product_count?: number;
}

interface CategoryTag {
  id: string;
  category_id: string;
  tag_name: string;
  tag_type: string;
  tag_color: string;
  priority: number;
  is_system_tag: boolean;
  usage_count: number;
}

interface CategoryRelation {
  id: string;
  source_category_id: string;
  target_category_id: string;
  relation_type: string;
  strength: number;
  auto_generated: boolean;
}

interface CategoryMetadata {
  id: string;
  category_id: string;
  field_name: string;
  field_type: string;
  field_value?: string;
  field_options?: any;
  is_required: boolean;
  validation_rules?: any;
}

export const useCategoryTree = () => {
  const [categories, setCategories] = useState<CategoryTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategoryTree = useCallback(async (parentId?: string) => {
    try {
      setLoading(true);
      setError(null);

      // Usar función de base de datos para obtener árbol
      const { data, error } = await supabase
        .rpc('get_category_tree', { root_parent_id: parentId });

      if (error) throw error;

      // Construir estructura jerárquica
      const categoryMap = new Map<string, CategoryTreeNode>();
      const rootCategories: CategoryTreeNode[] = [];

      data?.forEach((cat: any) => {
        const category: CategoryTreeNode = {
          ...cat,
          children: [],
          expanded: true
        };
        categoryMap.set(cat.id, category);
      });

      // Construir jerarquía
      data?.forEach((cat: any) => {
        const category = categoryMap.get(cat.id);
        if (category) {
          if (cat.parent_id && categoryMap.has(cat.parent_id)) {
            const parent = categoryMap.get(cat.parent_id);
            if (parent) {
              parent.children = parent.children || [];
              parent.children.push(category);
            }
          } else {
            rootCategories.push(category);
          }
        }
      });

      setCategories(rootCategories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching categories');
    } finally {
      setLoading(false);
    }
  }, []);

  const moveCategory = useCallback(async (categoryId: string, targetParentId: string | null) => {
    try {
      const { data, error } = await supabase.functions.invoke('category-tree-manager', {
        body: {
          action: 'move_category',
          categoryId,
          targetParentId
        }
      });

      if (error) throw error;

      // Refrescar árbol
      await fetchCategoryTree();
      
      return data?.data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error moving category');
      throw err;
    }
  }, [fetchCategoryTree]);

  const reorderCategories = useCallback(async (parentId: string | null, categoryOrder: { id: string; display_order: number }[]) => {
    try {
      const { data, error } = await supabase.functions.invoke('category-tree-manager', {
        body: {
          action: 'reorder_siblings',
          parentId,
          categoryData: categoryOrder
        }
      });

      if (error) throw error;

      // Refrescar árbol
      await fetchCategoryTree();
      
      return data?.data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error reordering categories');
      throw err;
    }
  }, [fetchCategoryTree]);

  return {
    categories,
    loading,
    error,
    fetchCategoryTree,
    moveCategory,
    reorderCategories
  };
};

export const useCategoryTags = () => {
  const [tags, setTags] = useState<CategoryTag[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTags = useCallback(async (categoryId?: string) => {
    try {
      setLoading(true);
      
      let query = supabase.from('category_tags').select('*');
      
      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }

      const { data, error } = await query.order('priority', { ascending: false });

      if (error) throw error;

      setTags(data || []);
    } catch (err) {
      console.error('Error fetching tags:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const addTag = useCallback(async (categoryId: string, tagName: string, tagType: string = 'custom', tagColor: string = '#6B7280') => {
    try {
      const { data, error } = await supabase
        .from('category_tags')
        .insert([{
          category_id: categoryId,
          tag_name: tagName,
          tag_type: tagType,
          tag_color: tagColor,
          priority: 0,
          is_system_tag: false,
          usage_count: 0
        }])
        .select()
        .single();

      if (error) throw error;

      setTags(prev => [...prev, data]);
      return data;
    } catch (err) {
      console.error('Error adding tag:', err);
      throw err;
    }
  }, []);

  const removeTag = useCallback(async (tagId: string) => {
    try {
      const { error } = await supabase
        .from('category_tags')
        .delete()
        .eq('id', tagId);

      if (error) throw error;

      setTags(prev => prev.filter(tag => tag.id !== tagId));
    } catch (err) {
      console.error('Error removing tag:', err);
      throw err;
    }
  }, []);

  const updateTag = useCallback(async (tagId: string, updates: Partial<CategoryTag>) => {
    try {
      const { data, error } = await supabase
        .from('category_tags')
        .update(updates)
        .eq('id', tagId)
        .select()
        .single();

      if (error) throw error;

      setTags(prev => prev.map(tag => tag.id === tagId ? data : tag));
      return data;
    } catch (err) {
      console.error('Error updating tag:', err);
      throw err;
    }
  }, []);

  return {
    tags,
    loading,
    fetchTags,
    addTag,
    removeTag,
    updateTag
  };
};

export const useCategoryRelations = () => {
  const [relations, setRelations] = useState<CategoryRelation[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRelations = useCallback(async (categoryId?: string) => {
    try {
      setLoading(true);
      
      let query = supabase.from('category_relations').select('*');
      
      if (categoryId) {
        query = query.or(`source_category_id.eq.${categoryId},target_category_id.eq.${categoryId}`);
      }

      const { data, error } = await query.order('strength', { ascending: false });

      if (error) throw error;

      setRelations(data || []);
    } catch (err) {
      console.error('Error fetching relations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createRelation = useCallback(async (sourceId: string, targetId: string, relationType: string, strength: number = 0.5) => {
    try {
      const { data, error } = await supabase
        .from('category_relations')
        .insert([{
          source_category_id: sourceId,
          target_category_id: targetId,
          relation_type: relationType,
          strength,
          auto_generated: true
        }])
        .select()
        .single();

      if (error) throw error;

      setRelations(prev => [...prev, data]);
      return data;
    } catch (err) {
      console.error('Error creating relation:', err);
      throw err;
    }
  }, []);

  const removeRelation = useCallback(async (relationId: string) => {
    try {
      const { error } = await supabase
        .from('category_relations')
        .delete()
        .eq('id', relationId);

      if (error) throw error;

      setRelations(prev => prev.filter(rel => rel.id !== relationId));
    } catch (err) {
      console.error('Error removing relation:', err);
      throw err;
    }
  }, []);

  const updateRelation = useCallback(async (relationId: string, updates: Partial<CategoryRelation>) => {
    try {
      const { data, error } = await supabase
        .from('category_relations')
        .update(updates)
        .eq('id', relationId)
        .select()
        .single();

      if (error) throw error;

      setRelations(prev => prev.map(rel => rel.id === relationId ? data : rel));
      return data;
    } catch (err) {
      console.error('Error updating relation:', err);
      throw err;
    }
  }, []);

  return {
    relations,
    loading,
    fetchRelations,
    createRelation,
    removeRelation,
    updateRelation
  };
};

export const useCategoryMetadata = () => {
  const [metadata, setMetadata] = useState<CategoryMetadata[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchMetadata = useCallback(async (categoryId?: string) => {
    try {
      setLoading(true);
      
      let query = supabase.from('category_metadata').select('*');
      
      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }

      const { data, error } = await query.order('field_name');

      if (error) throw error;

      setMetadata(data || []);
    } catch (err) {
      console.error('Error fetching metadata:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const addMetadataField = useCallback(async (categoryId: string, fieldName: string, fieldType: string = 'text', options?: any) => {
    try {
      const { data, error } = await supabase
        .from('category_metadata')
        .insert([{
          category_id: categoryId,
          field_name: fieldName,
          field_type: fieldType,
          field_options: options,
          is_required: false,
          validation_rules: null
        }])
        .select()
        .single();

      if (error) throw error;

      setMetadata(prev => [...prev, data]);
      return data;
    } catch (err) {
      console.error('Error adding metadata field:', err);
      throw err;
    }
  }, []);

  const updateMetadataField = useCallback(async (fieldId: string, updates: Partial<CategoryMetadata>) => {
    try {
      const { data, error } = await supabase
        .from('category_metadata')
        .update(updates)
        .eq('id', fieldId)
        .select()
        .single();

      if (error) throw error;

      setMetadata(prev => prev.map(field => field.id === fieldId ? data : field));
      return data;
    } catch (err) {
      console.error('Error updating metadata field:', err);
      throw err;
    }
  }, []);

  const removeMetadataField = useCallback(async (fieldId: string) => {
    try {
      const { error } = await supabase
        .from('category_metadata')
        .delete()
        .eq('id', fieldId);

      if (error) throw error;

      setMetadata(prev => prev.filter(field => field.id !== fieldId));
    } catch (err) {
      console.error('Error removing metadata field:', err);
      throw err;
    }
  }, []);

  return {
    metadata,
    loading,
    fetchMetadata,
    addMetadataField,
    updateMetadataField,
    removeMetadataField
  };
};

export const useCategoryAnalytics = () => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = useCallback(async (categoryId?: string, dateRange?: { start: string; end: string }) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('category-analytics', {
        body: {
          action: 'get_usage_metrics',
          categoryId,
          dateRange
        }
      });

      if (error) throw error;

      setAnalytics(data?.data);
      return data?.data;
    } catch (err) {
      console.error('Error fetching analytics:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getDistribution = useCallback(async (dateRange?: { start: string; end: string }) => {
    try {
      const { data, error } = await supabase.functions.invoke('category-analytics', {
        body: {
          action: 'get_product_distribution',
          dateRange
        }
      });

      if (error) throw error;

      return data?.data;
    } catch (err) {
      console.error('Error fetching distribution:', err);
      throw err;
    }
  }, []);

  const getProfitabilityAnalysis = useCallback(async (categoryId?: string, dateRange?: { start: string; end: string }) => {
    try {
      const { data, error } = await supabase.functions.invoke('category-analytics', {
        body: {
          action: 'get_profitability_analysis',
          categoryId,
          dateRange
        }
      });

      if (error) throw error;

      return data?.data;
    } catch (err) {
      console.error('Error fetching profitability analysis:', err);
      throw err;
    }
  }, []);

  return {
    analytics,
    loading,
    fetchAnalytics,
    getDistribution,
    getProfitabilityAnalysis
  };
};

export const useBulkCategoryOperations = () => {
  const [loading, setLoading] = useState(false);

  const bulkMove = useCallback(async (categoryIds: string[], targetParentId: string) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('bulk-category-operations', {
        body: {
          action: 'bulk_move',
          categoryIds,
          operationData: { targetParentId }
        }
      });

      if (error) throw error;

      return data?.data;
    } catch (err) {
      console.error('Error in bulk move:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const bulkDelete = useCallback(async (categoryIds: string[], options: { cascade?: boolean; confirm?: boolean } = {}) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('bulk-category-operations', {
        body: {
          action: 'bulk_delete',
          categoryIds,
          operationData: options
        }
      });

      if (error) throw error;

      return data?.data;
    } catch (err) {
      console.error('Error in bulk delete:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const bulkTag = useCallback(async (categoryIds: string[], tags: string[], action: 'add' | 'remove' | 'replace' = 'add') => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('bulk-category-operations', {
        body: {
          action: 'bulk_tag',
          categoryIds,
          operationData: { tags, action }
        }
      });

      if (error) throw error;

      return data?.data;
    } catch (err) {
      console.error('Error in bulk tag:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const bulkToggle = useCallback(async (categoryIds: string[], isActive: boolean) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('bulk-category-operations', {
        body: {
          action: 'bulk_activate',
          categoryIds,
          operationData: { is_active: isActive }
        }
      });

      if (error) throw error;

      return data?.data;
    } catch (err) {
      console.error('Error in bulk toggle:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    bulkMove,
    bulkDelete,
    bulkTag,
    bulkToggle
  };
};