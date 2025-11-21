import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import {
  Plus, Edit2, Trash2, Save, X, FolderOpen, Tag, Search,
  Upload, Download, Filter, MoreVertical, Copy, Move, Merge,
  Eye, TrendingUp, Users, Package, DollarSign, BarChart3,
  TreePine, Network, Sun, Target, Brain, Zap, Clock,
  ChevronDown, ChevronRight, CheckSquare, Square, AlertCircle,
  FileText, Settings, Palette, Layers, NetworkIcon, GitBranch, Grid
} from 'lucide-react';

interface Category {
  id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string | null;
  parent_id: string | null;
  depth: number;
  path: string;
  display_order: number;
  is_active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
  product_count?: number;
  children?: Category[];
  expanded?: boolean;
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

interface SearchFilters {
  searchTerm: string;
  selectedTags: string[];
  depth: number | null;
  isActive: boolean | null;
  hasProducts: boolean | null;
  createdAfter: string;
  createdBefore: string;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [showAdvancedModal, setShowAdvancedModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [currentView, setCurrentView] = useState<'tree' | 'grid' | 'network' | 'analytics'>('tree');
  const [filters, setFilters] = useState<SearchFilters>({
    searchTerm: '',
    selectedTags: [],
    depth: null,
    isActive: null,
    hasProducts: null,
    createdAfter: '',
    createdBefore: ''
  });
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);
  const [categoryAnalytics, setCategoryAnalytics] = useState<any>(null);
  const [importData, setImportData] = useState<any>(null);
  const [bulkOperationType, setBulkOperationType] = useState<string>('');
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
    icon: 'Tag',
    parent_id: null as string | null,
    display_order: 0,
    is_active: true,
    tags: [] as string[],
    metadata: {} as any,
    template_id: null as string | null
  });

  // Colores, iconos y templates predefinidos
  const colorPresets = [
    { name: 'Azul', value: '#3B82F6' },
    { name: 'Verde', value: '#10B981' },
    { name: 'Rojo', value: '#EF4444' },
    { name: 'Amarillo', value: '#F59E0B' },
    { name: 'Púrpura', value: '#8B5CF6' },
    { name: 'Rosa', value: '#EC4899' },
    { name: 'Índigo', value: '#6366F1' },
    { name: 'Cyan', value: '#06B6D4' },
    { name: 'Lime', value: '#84CC16' },
    { name: 'Orange', value: '#F97316' }
  ];

  const iconPresets = ['Tag', 'FolderOpen', 'Package', 'Box', 'Layers', 'Grid', 'Archive', 'Database', 'Settings', 'Cpu', 'HardDrive', 'Monitor'];

  const tagTemplates = [
    { name: 'Industrial', type: 'application', color: '#3B82F6' },
    { name: 'Automático', type: 'control', color: '#10B981' },
    { name: 'Manual', type: 'control', color: '#F59E0B' },
    { name: 'Alta Presión', type: 'specification', color: '#EF4444' },
    { name: 'Gas', type: 'medium', color: '#06B6D4' },
    { name: 'Agua', type: 'medium', color: '#06B6D4' }
  ];

  const categoryTemplates = [
    {
      id: 'valve-template',
      name: 'Plantilla de Válvula',
      description: 'Estructura estándar para categorías de válvulas',
      data: {
        tags: ['Industrial', 'Válvula'],
        metadata: { pressure_rating: '', temperature_range: '' },
        icon: 'Settings',
        color: '#3B82F6'
      }
    },
    {
      id: 'component-template',
      name: 'Plantilla de Componente',
      description: 'Estructura para componentes genéricos',
      data: {
        tags: ['Componente'],
        metadata: { material: '', standard: '' },
        icon: 'Package',
        color: '#10B981'
      }
    }
  ];

  useEffect(() => {
    fetchCategories();
    fetchCategoryAnalytics();
  }, []);

  // Obtener categorías con jerarquía
  const fetchCategories = async () => {
    try {
      setLoading(true);
      
      // Obtener categorías principales
      const { data: mainCategories, error: mainError } = await supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true });

      if (mainError) throw mainError;

      // Obtener conteos de productos
      const { data: productCounts } = await supabase
        .from('product_category_mapping')
        .select('category_id')
        .eq('is_primary', true);

      // Crear mapa de conteos
      const countMap = new Map<string, number>();
      if (productCounts) {
        productCounts.forEach(mapping => {
          countMap.set(mapping.category_id, (countMap.get(mapping.category_id) || 0) + 1);
        });
      }

      // Construir estructura jerárquica
      const categoryMap = new Map<string, Category>();
      const rootCategories: Category[] = [];

      mainCategories?.forEach(cat => {
        const category: Category = {
          ...cat,
          product_count: countMap.get(cat.id) || 0,
          children: [],
          expanded: true
        };
        categoryMap.set(cat.id, category);
      });

      // Construir jerarquía
      mainCategories?.forEach(cat => {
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
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  // Obtener analytics de categorías
  const fetchCategoryAnalytics = async () => {
    try {
      const { data } = await supabase.functions.invoke('category-analytics', {
        body: {
          action: 'get_dashboard_data',
          filters: {}
        }
      });

      if (data?.data) {
        setCategoryAnalytics(data.data);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  // Crear nueva categoría
  const handleCreate = (templateId?: string) => {
    setEditingCategory(null);
    const template = templateId ? categoryTemplates.find(t => t.id === templateId) : null;
    
    setFormData({
      name: '',
      description: '',
      color: template?.data.color || '#3B82F6',
      icon: template?.data.icon || 'Tag',
      parent_id: null,
      display_order: getMaxDisplayOrder() + 1,
      is_active: true,
      tags: template?.data.tags || [],
      metadata: template?.data.metadata || {},
      template_id: templateId
    });
    setShowModal(true);
  };

  // Editar categoría existente
  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      color: category.color,
      icon: category.icon || 'Tag',
      parent_id: category.parent_id,
      display_order: category.display_order,
      is_active: category.is_active,
      tags: [],
      metadata: {},
      template_id: null
    });
    setShowModal(true);
  };

  // Obtener el máximo display_order
  const getMaxDisplayOrder = (): number => {
    const allCategories = getAllCategories(categories);
    return Math.max(...allCategories.map(c => c.display_order), 0);
  };

  // Obtener todas las categorías ( flatten )
  const getAllCategories = (cats: Category[]): Category[] => {
    let result: Category[] = [];
    for (const cat of cats) {
      result.push(cat);
      if (cat.children && cat.children.length > 0) {
        result = result.concat(getAllCategories(cat.children));
      }
    }
    return result;
  };

  // Guardar categoría
  const handleSave = async () => {
    try {
      if (!formData.name.trim()) {
        alert('El nombre de la categoría es requerido');
        return;
      }

      // Validar jerarquía
      if (formData.parent_id === editingCategory?.id) {
        alert('Una categoría no puede ser padre de sí misma');
        return;
      }

      if (editingCategory) {
        // Actualizar categoría existente
        const { error } = await supabase
          .from('categories')
          .update({
            name: formData.name,
            description: formData.description || null,
            color: formData.color,
            icon: formData.icon,
            parent_id: formData.parent_id,
            display_order: formData.display_order,
            is_active: formData.is_active,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingCategory.id);

        if (error) throw error;

        // Log de operación
        await logOperation('update', editingCategory.id, editingCategory, formData);
      } else {
        // Crear nueva categoría
        const { data, error } = await supabase
          .from('categories')
          .insert([{
            name: formData.name,
            description: formData.description || null,
            color: formData.color,
            icon: formData.icon,
            parent_id: formData.parent_id,
            display_order: formData.display_order,
            is_active: formData.is_active,
            version: 1
          }])
          .select()
          .single();

        if (error) throw error;

        // Log de operación
        await logOperation('create', data.id, null, data);

        // Aplicar template si existe
        if (formData.template_id && data) {
          await applyCategoryTemplate(data.id, formData.template_id);
        }
      }

      setShowModal(false);
      fetchCategories();
    } catch (error) {
      console.error('Error saving category:', error);
      alert('Error al guardar la categoría');
    }
  };

  // Log de operaciones
  const logOperation = async (operation: string, categoryId: string, previousData: any, newData: any) => {
    try {
      await supabase
        .from('category_operations_log')
        .insert([{
          operation_type: operation,
          category_id: categoryId,
          previous_data: previousData,
          new_data: newData,
          operation_data: { user_id: 'current-user' },
          created_at: new Date().toISOString()
        }]);
    } catch (error) {
      console.error('Error logging operation:', error);
    }
  };

  // Aplicar template a categoría
  const applyCategoryTemplate = async (categoryId: string, templateId: string) => {
    try {
      const template = categoryTemplates.find(t => t.id === templateId);
      if (!template) return;

      // Agregar tags del template
      if (template.data.tags && template.data.tags.length > 0) {
        const tags = template.data.tags.map((tagName: string) => ({
          category_id: categoryId,
          tag_name: tagName,
          tag_type: 'template',
          tag_color: '#6B7280',
          priority: 0,
          is_system_tag: false,
          usage_count: 0
        }));

        await supabase
          .from('category_tags')
          .insert(tags);
      }

      // Agregar metadata del template
      if (template.data.metadata && Object.keys(template.data.metadata).length > 0) {
        const metadataEntries = Object.entries(template.data.metadata).map(([field, value]) => ({
          category_id: categoryId,
          field_name: field,
          field_type: 'text',
          field_value: value as string,
          is_required: false,
          validation_rules: null
        }));

        await supabase
          .from('category_metadata')
          .insert(metadataEntries);
      }
    } catch (error) {
      console.error('Error applying template:', error);
    }
  };

  // Eliminar categoría
  const handleDelete = async (id: string) => {
    const category = getAllCategories(categories).find(c => c.id === id);
    if (!category) return;

    // Verificar si tiene productos
    if (category.product_count && category.product_count > 0) {
      if (!confirm(`Esta categoría tiene ${category.product_count} productos asociados. ¿Continuar de todas formas?`)) {
        return;
      }
    }

    // Verificar si tiene subcategorías
    if (category.children && category.children.length > 0) {
      if (!confirm('Esta categoría tiene subcategorías. Se eliminarán todas. ¿Continuar?')) {
        return;
      }
    }

    try {
      // Obtener todos los descendientes
      const descendants = await getCategoryDescendants(id);
      
      // Eliminar mapeos de productos
      await supabase
        .from('product_category_mapping')
        .delete()
        .in('category_id', [id, ...descendants.map(d => d.id)]);

      // Eliminar relaciones
      await supabase
        .from('category_relations')
        .delete()
        .or(`source_category_id.eq.${id},target_category_id.eq.${id}`);

      // Eliminar tags
      await supabase
        .from('category_tags')
        .delete()
        .in('category_id', [id, ...descendants.map(d => d.id)]);

      // Eliminar metadata
      await supabase
        .from('category_metadata')
        .delete()
        .in('category_id', [id, ...descendants.map(d => d.id)]);

      // Eliminar categorías (cascade delete eliminará descendientes)
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Log de operación
      await logOperation('delete', id, category, null);

      fetchCategories();
    } catch (error) {
      console.error('Error deleting category:', error);
      alert('Error al eliminar la categoría');
    }
  };

  // Obtener descendientes de una categoría
  const getCategoryDescendants = async (categoryId: string): Promise<Category[]> => {
    // Simulación - en implementación real consultaría la base de datos
    return [];
  };

  // Expandir/colapsar categoría
  const toggleCategoryExpansion = (categoryId: string) => {
    const updateCategories = (cats: Category[]): Category[] => {
      return cats.map(cat => {
        if (cat.id === categoryId) {
          return { ...cat, expanded: !cat.expanded };
        }
        if (cat.children && cat.children.length > 0) {
          return { ...cat, children: updateCategories(cat.children) };
        }
        return cat;
      });
    };

    setCategories(updateCategories(categories));
  };

  // Manejar selección de categorías
  const handleCategorySelection = (categoryId: string, selected: boolean) => {
    const newSelection = new Set(selectedCategories);
    if (selected) {
      newSelection.add(categoryId);
    } else {
      newSelection.delete(categoryId);
    }
    setSelectedCategories(newSelection);
  };

  // Selección múltiple
  const handleBulkSelection = (selected: boolean) => {
    if (selected) {
      const allIds = new Set(getAllCategories(categories).map(c => c.id));
      setSelectedCategories(allIds);
    } else {
      setSelectedCategories(new Set());
    }
  };

  // Operaciones en masa
  const handleBulkOperation = async (operation: string) => {
    if (selectedCategories.size === 0) {
      alert('Seleccione al menos una categoría');
      return;
    }

    const categoryIds = Array.from(selectedCategories);

    try {
      const { data } = await supabase.functions.invoke('bulk-category-operations', {
        body: {
          action: `bulk_${operation}`,
          categoryIds,
          operationData: getOperationData(operation)
        }
      });

      if (data?.data) {
        alert(`Operación ${operation} completada: ${data.data.summary || 'Éxito'}`);
        fetchCategories();
        setSelectedCategories(new Set());
      }
    } catch (error) {
      console.error('Error in bulk operation:', error);
      alert(`Error en operación ${operation}`);
    }
  };

  // Obtener datos de operación específicos
  const getOperationData = (operation: string) => {
    switch (operation) {
      case 'move':
        return { targetParentId: null };
      case 'tag':
        return { tags: [], action: 'add' };
      case 'activate':
        return { is_active: true };
      case 'delete':
        return { cascade: true, confirm: true };
      case 'merge':
        return { targetCategoryId: null, mergeStrategy: 'combine' };
      case 'duplicate':
        return { suffix: ' (Copia)', includeSubcategories: true };
      default:
        return {};
    }
  };

  // Generar sugerencias de IA
  const generateAISuggestions = async (productData?: any) => {
    try {
      const { data } = await supabase.functions.invoke('ai-category-suggestions', {
        body: {
          action: 'suggest_categories',
          productData,
          textData: productData?.name || formData.name
        }
      });

      if (data?.data) {
        setAiSuggestions(data.data.suggestions || []);
        setShowAdvancedModal(true);
      }
    } catch (error) {
      console.error('Error generating AI suggestions:', error);
    }
  };

  // Importar categorías
  const handleImport = async (importType: string, file: File) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const { data } = await supabase.functions.invoke('category-import-processor', {
        body: {
          action: 'preview_import',
          importType,
          importData: [], // Se procesaría el archivo
          options: {}
        }
      });

      if (data?.data) {
        setImportData(data.data);
        setShowImportModal(true);
      }
    } catch (error) {
      console.error('Error importing categories:', error);
    }
  };

  // Exportar categorías
  const handleExport = async (format: string) => {
    try {
      const { data } = await supabase.functions.invoke('category-import-processor', {
        body: {
          action: 'export_categories',
          options: { format, includeSubcategories: true }
        }
      });

      if (data?.data) {
        // Descargar archivo
        const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `categories_export.${format}`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting categories:', error);
    }
  };

  // Filtrar categorías
  const filteredCategories = useMemo(() => {
    const filterCategories = (cats: Category[]): Category[] => {
      return cats
        .filter(cat => {
          // Filtro de texto
          if (filters.searchTerm) {
            const searchLower = filters.searchTerm.toLowerCase();
            const matchesSearch = 
              cat.name.toLowerCase().includes(searchLower) ||
              (cat.description && cat.description.toLowerCase().includes(searchLower));
            if (!matchesSearch) return false;
          }

          // Filtro de profundidad
          if (filters.depth !== null && cat.depth !== filters.depth) return false;

          // Filtro de estado activo
          if (filters.isActive !== null && cat.is_active !== filters.isActive) return false;

          // Filtro de productos
          if (filters.hasProducts !== null) {
            const hasProducts = (cat.product_count || 0) > 0;
            if (filters.hasProducts !== hasProducts) return false;
          }

          // Filtro de fecha de creación
          if (filters.createdAfter) {
            const createdDate = new Date(cat.created_at);
            const afterDate = new Date(filters.createdAfter);
            if (createdDate < afterDate) return false;
          }

          if (filters.createdBefore) {
            const createdDate = new Date(cat.created_at);
            const beforeDate = new Date(filters.createdBefore);
            if (createdDate > beforeDate) return false;
          }

          return true;
        })
        .map(cat => ({
          ...cat,
          children: cat.children ? filterCategories(cat.children) : []
        }))
        .filter(cat => {
          // Incluir categoría si pasa filtros o si tiene descendientes que pasen filtros
          return true || (cat.children && cat.children.length > 0);
        });
    };

    return filterCategories(categories);
  }, [categories, filters]);

  // Renderizar vista de árbol
  const renderTreeView = () => {
    const renderCategoryNode = (category: Category, level: number = 0): JSX.Element => {
      const indent = level * 24;
      const isSelected = selectedCategories.has(category.id);
      
      return (
        <div key={category.id} className="select-none">
          <div
            className={`
              flex items-center gap-2 py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors
              ${isSelected ? 'bg-blue-50 border-l-4 border-blue-500' : 'border-l-4 border-transparent'}
              ${!category.is_active ? 'opacity-60' : ''}
            `}
            style={{ marginLeft: indent }}
          >
            {/* Checkbox de selección */}
            <button
              onClick={() => handleCategorySelection(category.id, !isSelected)}
              className="text-gray-400 hover:text-gray-600"
            >
              {isSelected ? (
                <CheckSquare className="h-4 w-4 text-blue-600" />
              ) : (
                <Square className="h-4 w-4" />
              )}
            </button>

            {/* Expansión */}
            <button
              onClick={() => toggleCategoryExpansion(category.id)}
              className="text-gray-400 hover:text-gray-600"
            >
              {category.children && category.children.length > 0 ? (
                category.expanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )
              ) : (
                <div className="h-4 w-4" />
              )}
            </button>

            {/* Icono de categoría */}
            <div
              className="p-1.5 rounded-md"
              style={{ backgroundColor: category.color + '20' }}
            >
              <FolderOpen
                className="h-4 w-4"
                style={{ color: category.color }}
              />
            </div>

            {/* Información de categoría */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-medium text-gray-900 truncate">
                  {category.name}
                </h3>
                {category.product_count !== undefined && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    <Package className="h-3 w-3 mr-1" />
                    {category.product_count}
                  </span>
                )}
                {!category.is_active && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    Inactiva
                  </span>
                )}
              </div>
              {category.description && (
                <p className="text-xs text-gray-500 truncate">
                  {category.description}
                </p>
              )}
            </div>

            {/* Acciones */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleEdit(category)}
                className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                title="Editar"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => handleDelete(category.id)}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                title="Eliminar"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => generateAISuggestions({ name: category.name, description: category.description })}
                className="p-1 text-gray-400 hover:text-purple-600 transition-colors"
                title="Sugerencias de IA"
              >
                <Brain className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Subcategorías */}
          {category.children && category.children.length > 0 && category.expanded && (
            <div>
              {category.children.map(child => renderCategoryNode(child, level + 1))}
            </div>
          )}
        </div>
      );
    };

    return (
      <div className="space-y-1">
        {filteredCategories.map(category => renderCategoryNode(category))}
      </div>
    );
  };

  // Renderizar vista de grid
  const renderGridView = () => {
    const flatCategories = getAllCategories(filteredCategories);
    
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {flatCategories.map((category) => {
          const isSelected = selectedCategories.has(category.id);
          
          return (
            <div
              key={category.id}
              className={`
                bg-white rounded-xl p-6 border-2 shadow-sm hover:shadow-md transition-all cursor-pointer
                ${isSelected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200 hover:border-gray-300'}
                ${!category.is_active ? 'opacity-60' : ''}
              `}
              style={{ borderLeftColor: category.color, borderLeftWidth: '6px' }}
              onClick={() => handleCategorySelection(category.id, !isSelected)}
            >
              <div className="flex items-start justify-between mb-4">
                <div
                  className="p-3 rounded-lg"
                  style={{ backgroundColor: category.color + '20' }}
                >
                  <FolderOpen
                    className="h-8 w-8"
                    style={{ color: category.color }}
                  />
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(category);
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      generateAISuggestions({ name: category.name, description: category.description });
                    }}
                    className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                  >
                    <Brain className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {category.name}
              </h3>
              
              {category.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {category.description}
                </p>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">
                    Nivel {category.depth + 1}
                  </span>
                  {category.product_count !== undefined && (
                    <span className="text-sm text-gray-500">
                      {category.product_count} productos
                    </span>
                  )}
                </div>
                <button
                  className={`
                    px-3 py-1 text-xs font-semibold rounded-full
                    ${category.is_active
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'}
                  `}
                >
                  {category.is_active ? 'Activa' : 'Inactiva'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Renderizar vista de red
  const renderNetworkView = () => {
    return (
      <div className="bg-gray-50 rounded-xl p-8 min-h-96 flex items-center justify-center">
        <div className="text-center">
          <Network className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Vista de Red
          </h3>
          <p className="text-gray-600">
            Visualización de relaciones entre categorías en desarrollo
          </p>
        </div>
      </div>
    );
  };

  // Renderizar modal principal
  const renderModal = () => {
    if (!showModal) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">
              {editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}
            </h2>
            <button
              onClick={() => setShowModal(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="p-6 space-y-8">
            {/* Información básica */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Información Básica</h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre de la Categoría *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ej: Válvulas de Compuerta"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Descripción
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Descripción de la categoría"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Categoría Padre
                  </label>
                  <select
                    value={formData.parent_id || ''}
                    onChange={(e) => setFormData({ ...formData, parent_id: e.target.value || null })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={editingCategory?.id === formData.parent_id}
                  >
                    <option value="">Sin categoría padre</option>
                    {getAllCategories(categories)
                      .filter(c => c.id !== editingCategory?.id && !isDescendant(c.id, editingCategory?.id))
                      .map(c => (
                        <option key={c.id} value={c.id}>
                          {'  '.repeat(c.depth)}{c.name}
                        </option>
                      ))
                    }
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                    Categoría activa
                  </label>
                </div>
              </div>

              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Apariencia</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Color
                  </label>
                  <div className="grid grid-cols-5 gap-3">
                    {colorPresets.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setFormData({ ...formData, color: color.value })}
                        className={`
                          p-3 rounded-lg border-2 flex items-center justify-center transition-all relative
                          ${formData.color === color.value
                            ? 'border-gray-900 ring-2 ring-offset-2 ring-gray-900'
                            : 'border-gray-200 hover:border-gray-400'}
                        `}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      >
                        {formData.color === color.value && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Icono
                  </label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {iconPresets.map(icon => (
                      <option key={icon} value={icon}>{icon}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Orden de Visualización
                  </label>
                  <input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="0"
                  />
                </div>
              </div>
            </div>

            {/* Templates */}
            {!editingCategory && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Usar Plantilla (Opcional)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categoryTemplates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => {
                        setFormData({
                          ...formData,
                          template_id: template.id,
                          tags: template.data.tags,
                          color: template.data.color,
                          icon: template.data.icon
                        });
                      }}
                      className={`
                        p-4 border-2 rounded-lg text-left transition-all
                        ${formData.template_id === template.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'}
                      `}
                    >
                      <h4 className="font-semibold text-gray-900">{template.name}</h4>
                      <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {template.data.tags.map((tag: string) => (
                          <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tags dinámicos */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Tags y Etiquetas</h3>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                    >
                      {tag}
                      <button
                        onClick={() => {
                          const newTags = formData.tags.filter((_, i) => i !== index);
                          setFormData({ ...formData, tags: newTags });
                        }}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Agregar tag..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        const target = e.target as HTMLInputElement;
                        const tag = target.value.trim();
                        if (tag && !formData.tags.includes(tag)) {
                          setFormData({ ...formData, tags: [...formData.tags, tag] });
                          target.value = '';
                        }
                      }
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {tagTemplates.map(template => (
                    <button
                      key={template.name}
                      onClick={() => {
                        if (!formData.tags.includes(template.name)) {
                          setFormData({ ...formData, tags: [...formData.tags, template.name] });
                        }
                      }}
                      className="px-3 py-2 text-left border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                    >
                      <span className="text-sm font-medium text-gray-900">{template.name}</span>
                      <div className="text-xs text-gray-500">{template.type}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
            <button
              onClick={() => setShowModal(false)}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Save className="h-5 w-5" />
              {editingCategory ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Funciones auxiliares
  const isDescendant = (categoryId: string, parentId: string | null): boolean => {
    if (!parentId) return false;
    const category = getAllCategories(categories).find(c => c.id === categoryId);
    return category?.path?.includes(parentId) || false;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestión Avanzada de Categorías</h1>
          <p className="text-gray-600 mt-1">
            Administra categorías con IA, jerarquía avanzada, tags dinámicos y analytics
          </p>
        </div>
        <div className="flex gap-3">
          {/* Analytics rápido */}
          <button
            onClick={() => setShowAnalyticsModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <BarChart3 className="h-5 w-5" />
            Analytics
          </button>
          
          {/* Import/Export */}
          <div className="relative">
            <button className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors">
              <Download className="h-5 w-5" />
              Importar/Exportar
            </button>
          </div>

          {/* Nueva categoría */}
          <button
            onClick={() => handleCreate()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Nueva Categoría
          </button>
        </div>
      </div>

      {/* Métricas rápidas */}
      {categoryAnalytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FolderOpen className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Total Categorías</p>
                <p className="text-2xl font-bold text-gray-900">{categoryAnalytics.key_metrics.total_categories}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Package className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Total Productos</p>
                <p className="text-2xl font-bold text-gray-900">{categoryAnalytics.key_metrics.total_products.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <DollarSign className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Revenue Mensual</p>
                <p className="text-2xl font-bold text-gray-900">${categoryAnalytics.key_metrics.monthly_revenue.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Crecimiento</p>
                <p className="text-2xl font-bold text-gray-900">{(categoryAnalytics.key_metrics.growth_rate * 100).toFixed(1)}%</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <Target className="h-6 w-6 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Precisión IA</p>
                <p className="text-2xl font-bold text-gray-900">{(categoryAnalytics.key_metrics.categorization_accuracy * 100).toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filtros y controles */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          {/* Búsqueda */}
          <div className="flex-1 min-w-96">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar categorías..."
                value={filters.searchTerm}
                onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Filtros rápidos */}
          <div className="flex gap-2">
            <select
              value={filters.depth ?? ''}
              onChange={(e) => setFilters({ ...filters, depth: e.target.value ? parseInt(e.target.value) : null })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Todos los niveles</option>
              <option value="0">Nivel 1</option>
              <option value="1">Nivel 2</option>
              <option value="2">Nivel 3</option>
              <option value="3">Nivel 4</option>
              <option value="4">Nivel 5</option>
            </select>

            <select
              value={filters.isActive === null ? '' : filters.isActive.toString()}
              onChange={(e) => setFilters({ ...filters, isActive: e.target.value === '' ? null : e.target.value === 'true' })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Todos los estados</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </select>
          </div>

          {/* Selector de vista */}
          <div className="flex border border-gray-300 rounded-lg">
            <button
              onClick={() => setCurrentView('tree')}
              className={`px-3 py-2 ${currentView === 'tree' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-800'}`}
              title="Vista de Árbol"
            >
              <TreePine className="h-5 w-5" />
            </button>
            <button
              onClick={() => setCurrentView('grid')}
              className={`px-3 py-2 ${currentView === 'grid' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-800'}`}
              title="Vista de Grid"
            >
              <Grid className="h-5 w-5" />
            </button>
            <button
              onClick={() => setCurrentView('network')}
              className={`px-3 py-2 ${currentView === 'network' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-800'}`}
              title="Vista de Red"
            >
              <Network className="h-5 w-5" />
            </button>
            <button
              onClick={() => setCurrentView('analytics')}
              className={`px-3 py-2 ${currentView === 'analytics' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-800'}`}
              title="Vista Analytics"
            >
              <BarChart3 className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Operaciones en masa */}
        {selectedCategories.size > 0 && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-blue-900">
                {selectedCategories.size} categorías seleccionadas
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulkOperation('activate')}
                  className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                >
                  Activar
                </button>
                <button
                  onClick={() => handleBulkOperation('move')}
                  className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                >
                  Mover
                </button>
                <button
                  onClick={() => handleBulkOperation('duplicate')}
                  className="px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700"
                >
                  Duplicar
                </button>
                <button
                  onClick={() => handleBulkOperation('merge')}
                  className="px-3 py-1 bg-orange-600 text-white rounded text-sm hover:bg-orange-700"
                >
                  Fusionar
                </button>
                <button
                  onClick={() => handleBulkOperation('delete')}
                  className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                >
                  Eliminar
                </button>
                <button
                  onClick={() => setSelectedCategories(new Set())}
                  className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
                >
                  Deseleccionar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controles de selección global */}
      {filteredCategories.length > 0 && (
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <button
              onClick={() => handleBulkSelection(selectedCategories.size === getAllCategories(filteredCategories).length)}
              className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800"
            >
              {selectedCategories.size === getAllCategories(filteredCategories).length ? (
                <CheckSquare className="h-4 w-4" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              {selectedCategories.size === getAllCategories(filteredCategories).length
                ? 'Deseleccionar todo'
                : 'Seleccionar todo'
              }
            </button>
            
            <div className="text-sm text-gray-500">
              {getAllCategories(filteredCategories).length} categorías encontradas
            </div>
          </div>
        </div>
      )}

      {/* Contenido principal */}
      <div className="bg-white rounded-xl border border-gray-200">
        {currentView === 'tree' && renderTreeView()}
        {currentView === 'grid' && renderGridView()}
        {currentView === 'network' && renderNetworkView()}
        {currentView === 'analytics' && (
          <div className="p-8 text-center">
            <BarChart3 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Vista de Analytics</h3>
            <p className="text-gray-600">Dashboards avanzados de analytics próximamente</p>
          </div>
        )}
      </div>

      {/* Estado vacío */}
      {filteredCategories.length === 0 && categories.length === 0 && (
        <div className="text-center py-12">
          <FolderOpen className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <p className="text-gray-500 text-lg mb-4">No hay categorías creadas</p>
          <button
            onClick={() => handleCreate()}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            Crear la primera categoría
          </button>
        </div>
      )}

      {filteredCategories.length === 0 && categories.length > 0 && (
        <div className="text-center py-12">
          <Search className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <p className="text-gray-500 text-lg mb-4">No se encontraron categorías con los filtros aplicados</p>
          <button
            onClick={() => setFilters({
              searchTerm: '',
              selectedTags: [],
              depth: null,
              isActive: null,
              hasProducts: null,
              createdAfter: '',
              createdBefore: ''
            })}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Modal principal */}
      {renderModal()}

      {/* Modal de sugerencias de IA */}
      {showAdvancedModal && aiSuggestions.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Brain className="h-6 w-6 text-purple-600" />
                <h2 className="text-2xl font-bold text-gray-900">Sugerencias de IA</h2>
              </div>
              <button
                onClick={() => setShowAdvancedModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {aiSuggestions.map((suggestion, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{suggestion.category}</h3>
                      <span className="text-sm font-medium text-green-600">
                        {Math.round(suggestion.confidence * 100)}%
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{suggestion.matchReason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de analytics */}
      {showAnalyticsModal && categoryAnalytics && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BarChart3 className="h-6 w-6 text-green-600" />
                <h2 className="text-2xl font-bold text-gray-900">Analytics de Categorías</h2>
              </div>
              <button
                onClick={() => setShowAnalyticsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              {/* Gráficos y métricas aquí */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {categoryAnalytics.charts && Object.entries(categoryAnalytics.charts).map(([key, chart]: [string, any]) => (
                  <div key={key} className="p-4 border border-gray-200 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-2 capitalize">
                      {key.replace('_', ' ')}
                    </h3>
                    <div className="h-48 bg-gray-50 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">Gráfico: {chart.type}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}