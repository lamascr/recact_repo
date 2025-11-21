import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { 
  MapPin, 
  Package, 
  Search, 
  Filter, 
  Edit3, 
  Plus, 
  Trash2, 
  Copy, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Save,
  Grid,
  MousePointer,
  Move,
  Maximize,
  Layers,
  Settings,
  Eye,
  EyeOff,
  Download,
  Upload,
  Ruler,
  Target,
  Undo,
  Redo,
  FileText,
  Square,
  Circle,
  Triangle,
  Hexagon
} from 'lucide-react';

interface EditableWarehouseZone {
  id: string;
  zone_code: string;
  zone_name: string;
  description?: string;
  warehouse_type: string;
  capacity: number;
  x_position: number;
  y_position: number;
  width: number;
  height: number;
  color: string;
  is_active: boolean;
  temperature_controlled?: boolean;
  security_level?: string;
  created_at?: string;
  updated_at?: string;
}

interface ProductLocation {
  id: string;
  sku: string;
  name: string;
  stock_current: number;
  stock_minimum: number;
  location_id: string;
  locations: {
    name: string;
    zone_code: string;
  };
}

interface HistoryState {
  zones: EditableWarehouseZone[];
  timestamp: number;
}

interface ZoneTemplate {
  name: string;
  description: string;
  zones: Partial<EditableWarehouseZone>[];
  icon: React.ComponentType<any>;
}

export default function WarehouseMapPage() {
  // Estados principales
  const [zones, setZones] = useState<EditableWarehouseZone[]>([]);
  const [products, setProducts] = useState<ProductLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedZone, setSelectedZone] = useState<EditableWarehouseZone | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('all');

  // Estados del modo edición
  const [editMode, setEditMode] = useState(false);
  const [selectedZones, setSelectedZones] = useState<string[]>([]);
  const [draggedZone, setDraggedZone] = useState<string | null>(null);
  const [resizedZone, setResizedZone] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [showGrid, setShowGrid] = useState(true);
  const [showRulers, setShowRulers] = useState(false);
  const [tool, setTool] = useState<'select' | 'move' | 'resize' | 'draw'>('select');
  const [alignmentSnap, setAlignmentSnap] = useState(true);
  const [gridSize, setGridSize] = useState(50);

  // Estados de UI
  const [showNewZoneModal, setShowNewZoneModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showPropertiesPanel, setShowPropertiesPanel] = useState(false);
  const [editingZone, setEditingZone] = useState<EditableWarehouseZone | null>(null);
  const [newZoneData, setNewZoneData] = useState<Partial<EditableWarehouseZone>>({});

  // Estados de persistencia
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Estados de herramientas
  const [showMinimap, setShowMinimap] = useState(false);
  const [measurementMode, setMeasurementMode] = useState(false);
  const [measureStart, setMeasureStart] = useState<{x: number, y: number} | null>(null);
  const [measureEnd, setMeasureEnd] = useState<{x: number, y: number} | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Templates predefinidos
  const zoneTemplates: ZoneTemplate[] = [
    {
      name: 'Layout Simple',
      description: '4 zonas rectangulares básicas',
      icon: Square,
      zones: [
        { zone_code: 'A1', zone_name: 'Zona A1', x_position: 50, y_position: 50, width: 200, height: 150, color: '#3B82F6', warehouse_type: 'principal', capacity: 100 },
        { zone_code: 'A2', zone_name: 'Zona A2', x_position: 300, y_position: 50, width: 200, height: 150, color: '#10B981', warehouse_type: 'principal', capacity: 100 },
        { zone_code: 'B1', zone_name: 'Zona B1', x_position: 50, y_position: 250, width: 200, height: 150, color: '#F59E0B', warehouse_type: 'secundario', capacity: 80 },
        { zone_code: 'B2', zone_name: 'Zona B2', x_position: 300, y_position: 250, width: 200, height: 150, color: '#EF4444', warehouse_type: 'showroom', capacity: 60 }
      ]
    },
    {
      name: 'Layout Completo',
      description: '7 zonas con distribución optimizada',
      icon: Hexagon,
      zones: [
        { zone_code: 'A1', zone_name: 'Zona Principal A1', x_position: 30, y_position: 30, width: 180, height: 120, color: '#3B82F6', warehouse_type: 'principal', capacity: 150 },
        { zone_code: 'A2', zone_name: 'Zona Principal A2', x_position: 250, y_position: 30, width: 160, height: 120, color: '#3B82F6', warehouse_type: 'principal', capacity: 150 },
        { zone_code: 'B1', zone_name: 'Zona Secundaria B1', x_position: 450, y_position: 30, width: 120, height: 120, color: '#10B981', warehouse_type: 'secundario', capacity: 100 },
        { zone_code: 'B2', zone_name: 'Zona Secundaria B2', x_position: 30, y_position: 190, width: 200, height: 140, color: '#10B981', warehouse_type: 'secundario', capacity: 120 },
        { zone_code: 'C1', zone_name: 'Zona Showroom C1', x_position: 270, y_position: 190, width: 150, height: 140, color: '#F59E0B', warehouse_type: 'showroom', capacity: 80 },
        { zone_code: 'C2', zone_name: 'Zona Técnica C2', x_position: 450, y_position: 190, width: 120, height: 140, color: '#8B5CF6', warehouse_type: 'secundario', capacity: 90 },
        { zone_code: 'D1', zone_name: 'Zona Especial D1', x_position: 30, y_position: 370, width: 540, height: 80, color: '#EC4899', warehouse_type: 'principal', capacity: 200 }
      ]
    },
    {
      name: 'Layout Showroom',
      description: 'Zonas amplias para exhibición',
      icon: Circle,
      zones: [
        { zone_code: 'S1', zone_name: 'Showroom Principal', x_position: 50, y_position: 50, width: 300, height: 200, color: '#F59E0B', warehouse_type: 'showroom', capacity: 200 },
        { zone_code: 'S2', zone_name: 'Showroom Secundario', x_position: 400, y_position: 50, width: 200, height: 200, color: '#F59E0B', warehouse_type: 'showroom', capacity: 150 },
        { zone_code: 'A1', zone_name: 'Almacén Principal', x_position: 50, y_position: 300, width: 250, height: 150, color: '#3B82F6', warehouse_type: 'principal', capacity: 180 },
        { zone_code: 'A2', zone_name: 'Almacén Secundario', x_position: 350, y_position: 300, width: 250, height: 150, color: '#3B82F6', warehouse_type: 'principal', capacity: 180 }
      ]
    },
    {
      name: 'Layout Industrial',
      description: 'Áreas especializadas industriales',
      icon: Triangle,
      zones: [
        { zone_code: 'I1', zone_name: 'Recepción', x_position: 30, y_position: 30, width: 150, height: 100, color: '#10B981', warehouse_type: 'principal', capacity: 80 },
        { zone_code: 'I2', zone_name: 'Procesamiento', x_position: 220, y_position: 30, width: 200, height: 100, color: '#3B82F6', warehouse_type: 'secundario', capacity: 120 },
        { zone_code: 'I3', zone_name: 'Control Calidad', x_position: 460, y_position: 30, width: 150, height: 100, color: '#8B5CF6', warehouse_type: 'secundario', capacity: 60 },
        { zone_code: 'I4', zone_name: 'Empaque', x_position: 30, y_position: 170, width: 180, height: 120, color: '#F59E0B', warehouse_type: 'principal', capacity: 100 },
        { zone_code: 'I5', zone_name: 'Expedición', x_position: 250, y_position: 170, width: 180, height: 120, color: '#EF4444', warehouse_type: 'principal', capacity: 100 },
        { zone_code: 'I6', zone_name: 'Almacén Vertical', x_position: 460, y_position: 170, width: 150, height: 120, color: '#06B6D4', warehouse_type: 'secundario', capacity: 150 }
      ]
    }
  ];

  useEffect(() => {
    fetchWarehouseData();
    loadSavedLayout();
    
    // Auto-save cada 30 segundos
    const autoSaveInterval = setInterval(() => {
      if (hasUnsavedChanges) {
        saveLayout();
      }
    }, 30000);

    return () => clearInterval(autoSaveInterval);
  }, []);

  useEffect(() => {
    if (zones.length > 0 && historyIndex === -1) {
      addToHistory(zones);
    }
  }, [zones]);

  const fetchWarehouseData = async () => {
    try {
      const { data: zonesData, error: zonesError } = await supabase
        .from('warehouse_zones')
        .select('*')
        .eq('is_active', true);

      if (zonesError) throw zonesError;
      setZones(zonesData || []);

      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select(`
          id,
          sku,
          name,
          stock_current,
          stock_minimum,
          location_id,
          locations:locations(name)
        `)
        .not('location_id', 'is', null);

      if (productsError) throw productsError;
      setProducts(productsData as any || []);
    } catch (error) {
      console.error('Error fetching warehouse data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSavedLayout = async () => {
    try {
      const saved = localStorage.getItem('warehouse_layout');
      if (saved) {
        const layoutData = JSON.parse(saved);
        setLastSaved(new Date(layoutData.timestamp));
      }
    } catch (error) {
      console.error('Error loading saved layout:', error);
    }
  };

  const saveLayout = async () => {
    try {
      const layoutData = {
        zones,
        timestamp: new Date().toISOString(),
        version: '1.0'
      };
      
      localStorage.setItem('warehouse_layout', JSON.stringify(layoutData));
      setLastSaved(new Date());
      setHasUnsavedChanges(false);
      
      // Guardar también en Supabase
      for (const zone of zones) {
        await supabase
          .from('warehouse_zones')
          .upsert(zone);
      }
    } catch (error) {
      console.error('Error saving layout:', error);
    }
  };

  const addToHistory = (newZones: EditableWarehouseZone[]) => {
    const newHistoryState: HistoryState = {
      zones: [...newZones],
      timestamp: Date.now()
    };
    
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newHistoryState);
    
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    
    if (newHistory.length > 50) {
      setHistory(newHistory.slice(-50));
      setHistoryIndex(49);
    }
  };

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setZones(history[historyIndex - 1].zones);
      setHasUnsavedChanges(true);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setZones(history[historyIndex + 1].zones);
      setHasUnsavedChanges(true);
    }
  };

  const getProductsInZone = (zoneName: string) => {
    return products.filter(p => p.locations?.name?.includes(zoneName));
  };

  const getZoneStatus = (zone: EditableWarehouseZone) => {
    const productsInZone = getProductsInZone(zone.zone_name);
    const criticalProducts = productsInZone.filter(p => p.stock_current <= p.stock_minimum);
    
    if (criticalProducts.length > 0) return 'critical';
    if (productsInZone.length > zone.capacity * 0.8) return 'warning';
    return 'normal';
  };

  const generateZoneCode = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '123456789';
    
    for (let i = 0; i < letters.length; i++) {
      for (let j = 0; j < numbers.length; j++) {
        const code = `${letters[i]}${numbers[j]}`;
        if (!zones.find(z => z.zone_code === code)) {
          return code;
        }
      }
    }
    return `Z${Date.now()}`;
  };

  const createNewZone = () => {
    const newZone: EditableWarehouseZone = {
      id: `zone_${Date.now()}`,
      zone_code: generateZoneCode(),
      zone_name: `Nueva Zona ${zones.length + 1}`,
      description: '',
      warehouse_type: 'principal',
      capacity: 100,
      x_position: 100,
      y_position: 100,
      width: 150,
      height: 100,
      color: '#3B82F6',
      is_active: true,
      temperature_controlled: false,
      security_level: 'standard',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const updatedZones = [...zones, newZone];
    setZones(updatedZones);
    addToHistory(updatedZones);
    setHasUnsavedChanges(true);
    setSelectedZone(newZone);
  };

  const duplicateZone = (zoneToDuplicate: EditableWarehouseZone) => {
    const newZone: EditableWarehouseZone = {
      ...zoneToDuplicate,
      id: `zone_${Date.now()}`,
      zone_code: generateZoneCode(),
      zone_name: `${zoneToDuplicate.zone_name} (Copia)`,
      x_position: zoneToDuplicate.x_position + 20,
      y_position: zoneToDuplicate.y_position + 20,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const updatedZones = [...zones, newZone];
    setZones(updatedZones);
    addToHistory(updatedZones);
    setHasUnsavedChanges(true);
  };

  const deleteZone = (zoneId: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta zona?')) {
      const updatedZones = zones.filter(z => z.id !== zoneId);
      setZones(updatedZones);
      addToHistory(updatedZones);
      setHasUnsavedChanges(true);
      
      if (selectedZone?.id === zoneId) {
        setSelectedZone(null);
      }
    }
  };

  const applyTemplate = (template: ZoneTemplate) => {
    const templateZones = template.zones.map((zone, index) => ({
      ...zone,
      id: `zone_${Date.now()}_${index}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })) as EditableWarehouseZone[];

    setZones(templateZones);
    addToHistory(templateZones);
    setHasUnsavedChanges(true);
    setShowTemplatesModal(false);
  };

  const validateZoneOverlap = (newZone: Partial<EditableWarehouseZone>, excludeId?: string) => {
    return !zones.some(zone => {
      if (excludeId && zone.id === excludeId) return false;
      
      return !(
        newZone.x_position! + newZone.width! <= zone.x_position ||
        newZone.x_position! >= zone.x_position + zone.width ||
        newZone.y_position! + newZone.height! <= zone.y_position ||
        newZone.y_position! >= zone.y_position + zone.height
      );
    });
  };

  const snapToGrid = (value: number) => {
    if (!alignmentSnap) return value;
    return Math.round(value / gridSize) * gridSize;
  };

  const handleZoneDrag = (zoneId: string, deltaX: number, deltaY: number) => {
    const zoneIndex = zones.findIndex(z => z.id === zoneId);
    if (zoneIndex === -1) return;

    const zone = zones[zoneIndex];
    const newX = snapToGrid(zone.x_position + deltaX);
    const newY = snapToGrid(zone.y_position + deltaY);
    
    const updatedZone = { ...zone, x_position: newX, y_position: newY };
    
    if (validateZoneOverlap(updatedZone, zoneId)) {
      const updatedZones = [...zones];
      updatedZones[zoneIndex] = updatedZone;
      setZones(updatedZones);
    }
  };

  const handleZoneResize = (zoneId: string, width: number, height: number) => {
    const zoneIndex = zones.findIndex(z => z.id === zoneId);
    if (zoneIndex === -1) return;

    const zone = zones[zoneIndex];
    const newWidth = Math.max(50, snapToGrid(width));
    const newHeight = Math.max(50, snapToGrid(height));
    
    const updatedZone = { ...zone, width: newWidth, height: newHeight };
    
    if (validateZoneOverlap(updatedZone, zoneId)) {
      const updatedZones = [...zones];
      updatedZones[zoneIndex] = updatedZone;
      setZones(updatedZones);
    }
  };

  const exportLayout = () => {
    const layoutData = {
      zones,
      exportDate: new Date().toISOString(),
      version: '1.0'
    };
    
    const dataStr = JSON.stringify(layoutData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `warehouse_layout_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const importLayout = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const layoutData = JSON.parse(e.target?.result as string);
        if (layoutData.zones && Array.isArray(layoutData.zones)) {
          setZones(layoutData.zones);
          addToHistory(layoutData.zones);
          setHasUnsavedChanges(true);
        }
      } catch (error) {
        console.error('Error importing layout:', error);
        alert('Error al importar el layout. Verifica que el archivo sea válido.');
      }
    };
    reader.readAsText(file);
  };

  const handleMouseDown = (event: React.MouseEvent, zoneId?: string) => {
    if (!editMode) return;

    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = (event.clientX - rect.left) * (600 / rect.width);
    const y = (event.clientY - rect.top) * (400 / rect.height);

    if (measurementMode) {
      if (!measureStart) {
        setMeasureStart({ x, y });
        setMeasureEnd({ x, y });
      } else {
        setMeasureEnd({ x, y });
        setMeasurementMode(false);
        setMeasureStart(null);
      }
      return;
    }

    if (tool === 'select' && zoneId) {
      setSelectedZones(prev => 
        prev.includes(zoneId) 
          ? prev.filter(id => id !== zoneId)
          : [...prev, zoneId]
      );
      setDraggedZone(zoneId);
    } else if (tool === 'draw') {
      createNewZone();
    }
  };

  const handleMouseMove = (event: React.MouseEvent) => {
    if (!editMode || !draggedZone) return;

    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;

    const deltaX = (event.movementX / zoomLevel) * 100;
    const deltaY = (event.movementY / zoomLevel) * 100;

    handleZoneDrag(draggedZone, deltaX, deltaY);
  };

  const handleMouseUp = () => {
    setDraggedZone(null);
    setResizedZone(null);
  };

  const filteredZones = zones.filter(zone => {
    const matchesSearch = zone.zone_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         zone.zone_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesWarehouse = warehouseFilter === 'all' || zone.warehouse_type === warehouseFilter;
    return matchesSearch && matchesWarehouse;
  });

  const selectedZonesData = zones.filter(z => selectedZones.includes(z.id));
  const measurementDistance = measureStart && measureEnd 
    ? Math.sqrt(Math.pow(measureEnd.x - measureStart.x, 2) + Math.pow(measureEnd.y - measureStart.y, 2))
    : 0;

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mapa de Almacén</h1>
          <p className="text-gray-600 mt-1">
            {editMode ? 'Modo Edición Activo - Editor Visual de Zonas' : 'Visualización interactiva de zonas y ubicación de productos'}
          </p>
        </div>
        
        {/* Botón Modo Edición */}
        <div className="flex items-center gap-3">
          {hasUnsavedChanges && (
            <span className="text-sm text-orange-600 flex items-center gap-1">
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
              Cambios sin guardar
            </span>
          )}
          
          <button
            onClick={() => setEditMode(!editMode)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              editMode
                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {editMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {editMode ? 'Salir del Modo Edición' : 'Modo Edición'}
          </button>

          {editMode && (
            <div className="flex items-center gap-2">
              <button
                onClick={undo}
                disabled={historyIndex <= 0}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Deshacer"
              >
                <Undo className="w-4 h-4" />
              </button>
              <button
                onClick={redo}
                disabled={historyIndex >= history.length - 1}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Rehacer"
              >
                <Redo className="w-4 h-4" />
              </button>
              <button
                onClick={saveLayout}
                className="p-2 rounded-lg bg-green-100 hover:bg-green-200 text-green-700"
                title="Guardar"
              >
                <Save className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Toolbar de Edición */}
      {editMode && (
        <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Herramientas de Edición</h3>
            <div className="flex items-center gap-2">
              {lastSaved && (
                <span className="text-xs text-gray-500">
                  Último guardado: {lastSaved.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {/* Herramientas básicas */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">Herramientas</h4>
              <div className="flex gap-1">
                <button
                  onClick={() => setTool('select')}
                  className={`p-2 rounded ${tool === 'select' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                  title="Seleccionar"
                >
                  <MousePointer className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTool('move')}
                  className={`p-2 rounded ${tool === 'move' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                  title="Mover"
                >
                  <Move className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTool('draw')}
                  className={`p-2 rounded ${tool === 'draw' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                  title="Nueva Zona"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Zoom */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">Zoom</h4>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setZoomLevel(Math.max(50, zoomLevel - 25))}
                  className="p-2 rounded hover:bg-gray-100"
                  title="Alejar"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-sm font-mono px-2">{zoomLevel}%</span>
                <button
                  onClick={() => setZoomLevel(Math.min(200, zoomLevel + 25))}
                  className="p-2 rounded hover:bg-gray-100"
                  title="Acercar"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Grid y reglas */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">Vista</h4>
              <div className="flex gap-1">
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className={`p-2 rounded ${showGrid ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                  title="Mostrar/Ocultar Grid"
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowRulers(!showRulers)}
                  className={`p-2 rounded ${showRulers ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                  title="Mostrar/Ocultar Reglas"
                >
                  <Ruler className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Acciones */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">Acciones</h4>
              <div className="flex gap-1">
                <button
                  onClick={() => setShowNewZoneModal(true)}
                  className="p-2 rounded hover:bg-gray-100"
                  title="Nueva Zona"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowTemplatesModal(true)}
                  className="p-2 rounded hover:bg-gray-100"
                  title="Plantillas"
                >
                  <FileText className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Import/Export */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">Datos</h4>
              <div className="flex gap-1">
                <button
                  onClick={exportLayout}
                  className="p-2 rounded hover:bg-gray-100"
                  title="Exportar Layout"
                >
                  <Download className="w-4 h-4" />
                </button>
                <label className="p-2 rounded hover:bg-gray-100 cursor-pointer" title="Importar Layout">
                  <Upload className="w-4 h-4" />
                  <input
                    type="file"
                    accept=".json"
                    onChange={importLayout}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Utilidades */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">Utilidades</h4>
              <div className="flex gap-1">
                <button
                  onClick={() => setMeasurementMode(!measurementMode)}
                  className={`p-2 rounded ${measurementMode ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                  title="Medir Distancia"
                >
                  <Target className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowMinimap(!showMinimap)}
                  className={`p-2 rounded ${showMinimap ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                  title="Minimapa"
                >
                  <Layers className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar zona..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none"
            >
              <option value="all">Todos los almacenes</option>
              <option value="principal">Principal</option>
              <option value="secundario">Secundario</option>
              <option value="showroom">Showroom</option>
            </select>
          </div>

          <div className="flex gap-2">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500"></div>
              <span className="text-sm text-gray-600">Normal</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-500"></div>
              <span className="text-sm text-gray-600">Advertencia</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-500"></div>
              <span className="text-sm text-gray-600">Crítico</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Mapa Visual */}
        <div className="lg:col-span-3 bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">
              {editMode ? 'Editor Visual del Almacén' : 'Distribución del Almacén'}
            </h2>
            {editMode && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>Herramienta: {tool}</span>
                {measurementMode && (
                  <span className="text-blue-600">
                    Distancia: {measurementDistance.toFixed(0)}px
                  </span>
                )}
              </div>
            )}
          </div>
          
          <div 
            ref={canvasRef}
            className="relative bg-gray-100 rounded-lg overflow-hidden"
            style={{ minHeight: '500px' }}
          >
            <svg 
              ref={svgRef}
              width="100%" 
              height="500" 
              viewBox="0 0 600 400" 
              className="bg-white rounded cursor-crosshair"
              style={{ transform: `scale(${zoomLevel / 100})` }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              {/* Grid de fondo */}
              {showGrid && (
                <defs>
                  <pattern 
                    id="grid" 
                    width={gridSize} 
                    height={gridSize} 
                    patternUnits="userSpaceOnUse"
                  >
                    <path 
                      d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`} 
                      fill="none" 
                      stroke="#E5E7EB" 
                      strokeWidth="0.5"
                      opacity="0.5"
                    />
                  </pattern>
                </defs>
              )}
              
              {showGrid && <rect width="600" height="400" fill="url(#grid)" />}

              {/* Reglas */}
              {showRulers && (
                <>
                  {/* Regla horizontal */}
                  <g>
                    <rect x="0" y="0" width="600" height="20" fill="#F3F4F6" />
                    {Array.from({ length: 13 }, (_, i) => i * 50).map(x => (
                      <g key={x}>
                        <line x1={x} y1="15" x2={x} y2="20" stroke="#6B7280" strokeWidth="1" />
                        <text x={x} y="12" fontSize="8" fill="#6B7280" textAnchor="middle">{x}</text>
                      </g>
                    ))}
                  </g>
                  
                  {/* Regla vertical */}
                  <g>
                    <rect x="0" y="0" width="20" height="400" fill="#F3F4F6" />
                    {Array.from({ length: 9 }, (_, i) => i * 50).map(y => (
                      <g key={y}>
                        <line x1="15" y1={y} x2="20" y2={y} stroke="#6B7280" strokeWidth="1" />
                        <text x="12" y={y + 4} fontSize="8" fill="#6B7280" textAnchor="middle">{y}</text>
                      </g>
                    ))}
                  </g>
                </>
              )}

              {/* Línea de medición */}
              {measureStart && measureEnd && (
                <g>
                  <line
                    x1={measureStart.x}
                    y1={measureStart.y}
                    x2={measureEnd.x}
                    y2={measureEnd.y}
                    stroke="#EF4444"
                    strokeWidth="2"
                    strokeDasharray="5,5"
                  />
                  <circle cx={measureStart.x} cy={measureStart.y} r="4" fill="#EF4444" />
                  <circle cx={measureEnd.x} cy={measureEnd.y} r="4" fill="#EF4444" />
                  <text
                    x={(measureStart.x + measureEnd.x) / 2}
                    y={(measureStart.y + measureEnd.y) / 2 - 10}
                    textAnchor="middle"
                    className="text-xs font-bold"
                    fill="#EF4444"
                  >
                    {measurementDistance.toFixed(0)}px
                  </text>
                </g>
              )}

              {/* Zonas del almacén */}
              {filteredZones.map((zone) => {
                const status = getZoneStatus(zone);
                const statusColors = {
                  normal: '#10B981',
                  warning: '#F59E0B',
                  critical: '#EF4444'
                };
                const productsCount = getProductsInZone(zone.zone_name).length;
                const isSelected = selectedZones.includes(zone.id);
                const isBeingDragged = draggedZone === zone.id;

                return (
                  <g key={zone.id}>
                    {/* Rectángulo de zona */}
                    <rect
                      x={zone.x_position}
                      y={zone.y_position}
                      width={zone.width}
                      height={zone.height}
                      fill={zone.color}
                      fillOpacity={isSelected ? "0.4" : "0.2"}
                      stroke={isSelected ? "#3B82F6" : statusColors[status]}
                      strokeWidth={isSelected ? "4" : "3"}
                      rx="8"
                      className={`
                        ${editMode ? 'cursor-move' : 'cursor-pointer'} 
                        hover:fill-opacity-30 transition-all
                        ${isBeingDragged ? 'opacity-80' : ''}
                        ${editMode ? 'hover:stroke-blue-400' : ''}
                      `}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (editMode) {
                          handleMouseDown(e, zone.id);
                        } else {
                          setSelectedZone(zone);
                        }
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (editMode) {
                          setSelectedZone(zone);
                          setShowPropertiesPanel(true);
                        }
                      }}
                    />

                    {/* Controles de redimensionamiento en modo edición */}
                    {editMode && isSelected && (
                      <>
                        {/* Handles de esquina */}
                        <rect x={zone.x_position - 4} y={zone.y_position - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-nw-resize" />
                        <rect x={zone.x_position + zone.width - 4} y={zone.y_position - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-ne-resize" />
                        <rect x={zone.x_position - 4} y={zone.y_position + zone.height - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-sw-resize" />
                        <rect x={zone.x_position + zone.width - 4} y={zone.y_position + zone.height - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-se-resize" />
                        
                        {/* Handles de borde */}
                        <rect x={zone.x_position + zone.width/2 - 4} y={zone.y_position - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-n-resize" />
                        <rect x={zone.x_position + zone.width/2 - 4} y={zone.y_position + zone.height - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-s-resize" />
                        <rect x={zone.x_position - 4} y={zone.y_position + zone.height/2 - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-w-resize" />
                        <rect x={zone.x_position + zone.width - 4} y={zone.y_position + zone.height/2 - 4} width="8" height="8" 
                              fill="#3B82F6" className="cursor-e-resize" />
                      </>
                    )}
                    
                    {/* Texto de zona */}
                    <text
                      x={zone.x_position + zone.width / 2}
                      y={zone.y_position + 25}
                      textAnchor="middle"
                      className={`font-bold text-sm pointer-events-none ${isSelected ? 'fill-blue-600' : ''}`}
                      fill={isSelected ? "#1E40AF" : "#1F2937"}
                    >
                      {zone.zone_code}
                    </text>

                    {/* Indicadores de edición */}
                    {editMode && isSelected && (
                      <>
                        {/* Icono de editar */}
                        <circle
                          cx={zone.x_position + 15}
                          cy={zone.y_position + 15}
                          r="8"
                          fill="#3B82F6"
                          className="cursor-pointer hover:bg-blue-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingZone(zone);
                            setShowPropertiesPanel(true);
                          }}
                        />
                        <Edit3 x={zone.x_position + 11} y={zone.y_position + 11} className="w-3 h-3 text-white" />
                        
                        {/* Icono de duplicar */}
                        <circle
                          cx={zone.x_position + 35}
                          cy={zone.y_position + 15}
                          r="8"
                          fill="#10B981"
                          className="cursor-pointer hover:bg-green-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateZone(zone);
                          }}
                        />
                        <Copy x={zone.x_position + 31} y={zone.y_position + 11} className="w-3 h-3 text-white" />
                        
                        {/* Icono de eliminar */}
                        <circle
                          cx={zone.x_position + 55}
                          cy={zone.y_position + 15}
                          r="8"
                          fill="#EF4444"
                          className="cursor-pointer hover:bg-red-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteZone(zone.id);
                          }}
                        />
                        <Trash2 x={zone.x_position + 51} y={zone.y_position + 11} className="w-3 h-3 text-white" />
                      </>
                    )}
                    
                    {/* Contador de productos */}
                    <circle
                      cx={zone.x_position + zone.width - 20}
                      cy={zone.y_position + 20}
                      r="15"
                      fill={statusColors[status]}
                      className="pointer-events-none"
                    />
                    <text
                      x={zone.x_position + zone.width - 20}
                      y={zone.y_position + 25}
                      textAnchor="middle"
                      className="font-bold text-xs pointer-events-none"
                      fill="white"
                    >
                      {productsCount}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Minimapa */}
            {showMinimap && (
              <div className="absolute bottom-4 right-4 w-32 h-24 bg-white border border-gray-300 rounded shadow-lg p-2">
                <h4 className="text-xs font-semibold text-gray-700 mb-1">Minimapa</h4>
                <svg width="100%" height="60" viewBox="0 0 120 80">
                  <rect width="120" height="80" fill="#F3F4F6" rx="2" />
                  {filteredZones.map(zone => (
                    <rect
                      key={zone.id}
                      x={zone.x_position / 5}
                      y={zone.y_position / 5}
                      width={zone.width / 5}
                      height={zone.height / 5}
                      fill={zone.color}
                      fillOpacity="0.3"
                      stroke="#6B7280"
                      strokeWidth="0.5"
                      rx="1"
                    />
                  ))}
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* Panel de Propiedades de Zona */}
        {showPropertiesPanel && (selectedZone || editingZone) && (
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Propiedades de Zona
              </h3>
              <button
                onClick={() => {
                  setShowPropertiesPanel(false);
                  setEditingZone(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Código de Zona
                </label>
                <input
                  type="text"
                  value={editingZone?.zone_code || selectedZone?.zone_code || ''}
                  onChange={(e) => {
                    if (editingZone) {
                      setEditingZone({ ...editingZone, zone_code: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="A1, B2, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre de Zona
                </label>
                <input
                  type="text"
                  value={editingZone?.zone_name || selectedZone?.zone_name || ''}
                  onChange={(e) => {
                    if (editingZone) {
                      setEditingZone({ ...editingZone, zone_name: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descripción
                </label>
                <textarea
                  value={editingZone?.description || selectedZone?.description || ''}
                  onChange={(e) => {
                    if (editingZone) {
                      setEditingZone({ ...editingZone, description: e.target.value });
                    }
                  }}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Descripción de la zona..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Almacén
                </label>
                <select
                  value={editingZone?.warehouse_type || selectedZone?.warehouse_type || 'principal'}
                  onChange={(e) => {
                    if (editingZone) {
                      setEditingZone({ ...editingZone, warehouse_type: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="principal">Principal</option>
                  <option value="secundario">Secundario</option>
                  <option value="showroom">Showroom</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Capacidad
                  </label>
                  <input
                    type="number"
                    value={editingZone?.capacity || selectedZone?.capacity || 0}
                    onChange={(e) => {
                      if (editingZone) {
                        setEditingZone({ ...editingZone, capacity: parseInt(e.target.value) });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Color
                  </label>
                  <input
                    type="color"
                    value={editingZone?.color || selectedZone?.color || '#3B82F6'}
                    onChange={(e) => {
                      if (editingZone) {
                        setEditingZone({ ...editingZone, color: e.target.value });
                      }
                    }}
                    className="w-full h-10 border border-gray-300 rounded-lg cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Posición X
                  </label>
                  <input
                    type="number"
                    value={editingZone?.x_position || selectedZone?.x_position || 0}
                    onChange={(e) => {
                      if (editingZone) {
                        const newPos = snapToGrid(parseInt(e.target.value));
                        setEditingZone({ ...editingZone, x_position: newPos });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Posición Y
                  </label>
                  <input
                    type="number"
                    value={editingZone?.y_position || selectedZone?.y_position || 0}
                    onChange={(e) => {
                      if (editingZone) {
                        const newPos = snapToGrid(parseInt(e.target.value));
                        setEditingZone({ ...editingZone, y_position: newPos });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ancho
                  </label>
                  <input
                    type="number"
                    value={editingZone?.width || selectedZone?.width || 0}
                    onChange={(e) => {
                      if (editingZone) {
                        const newWidth = Math.max(50, snapToGrid(parseInt(e.target.value)));
                        setEditingZone({ ...editingZone, width: newWidth });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alto
                  </label>
                  <input
                    type="number"
                    value={editingZone?.height || selectedZone?.height || 0}
                    onChange={(e) => {
                      if (editingZone) {
                        const newHeight = Math.max(50, snapToGrid(parseInt(e.target.value)));
                        setEditingZone({ ...editingZone, height: newHeight });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nivel de Seguridad
                </label>
                <select
                  value={editingZone?.security_level || selectedZone?.security_level || 'standard'}
                  onChange={(e) => {
                    if (editingZone) {
                      setEditingZone({ ...editingZone, security_level: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="standard">Estándar</option>
                  <option value="high">Alto</option>
                  <option value="critical">Crítico</option>
                </select>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="temperature_controlled"
                  checked={editingZone?.temperature_controlled || selectedZone?.temperature_controlled || false}
                  onChange={(e) => {
                    if (editingZone) {
                      setEditingZone({ ...editingZone, temperature_controlled: e.target.checked });
                    }
                  }}
                  className="mr-2"
                />
                <label htmlFor="temperature_controlled" className="text-sm text-gray-700">
                  Control de temperatura/humedad
                </label>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  onClick={() => {
                    if (editingZone) {
                      const updatedZones = zones.map(z => 
                        z.id === editingZone.id 
                          ? { ...editingZone, updated_at: new Date().toISOString() }
                          : z
                      );
                      setZones(updatedZones);
                      addToHistory(updatedZones);
                      setHasUnsavedChanges(true);
                      setEditingZone(null);
                      setShowPropertiesPanel(false);
                    }
                  }}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Guardar Cambios
                </button>
                <button
                  onClick={() => {
                    setEditingZone(null);
                    setShowPropertiesPanel(false);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Panel Lateral Original */}
        <div className="space-y-6">
          {selectedZone && !showPropertiesPanel ? (
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">{selectedZone.zone_code}</h3>
                  <p className="text-sm text-gray-600 mt-1">{selectedZone.zone_name}</p>
                </div>
                <div
                  className="p-3 rounded-lg"
                  style={{ backgroundColor: selectedZone.color + '40' }}
                >
                  <MapPin className="h-6 w-6" style={{ color: selectedZone.color }} />
                </div>
              </div>

              {selectedZone.description && (
                <p className="text-sm text-gray-600 mb-4">{selectedZone.description}</p>
              )}

              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between py-2 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Tipo de Almacén</span>
                  <span className="text-sm font-medium text-gray-900 capitalize">
                    {selectedZone.warehouse_type}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Capacidad</span>
                  <span className="text-sm font-medium text-gray-900">
                    {selectedZone.capacity} productos
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Productos Actuales</span>
                  <span className="text-sm font-medium text-gray-900">
                    {getProductsInZone(selectedZone.zone_name).length}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-200">
                  <span className="text-sm text-gray-600">Ocupación</span>
                  <span className="text-sm font-medium text-gray-900">
                    {((getProductsInZone(selectedZone.zone_name).length / selectedZone.capacity) * 100).toFixed(1)}%
                  </span>
                </div>
                {selectedZone.temperature_controlled && (
                  <div className="flex items-center justify-between py-2 border-b border-gray-200">
                    <span className="text-sm text-gray-600">Control Climático</span>
                    <span className="text-sm font-medium text-green-600">Activado</span>
                  </div>
                )}
                {selectedZone.security_level && selectedZone.security_level !== 'standard' && (
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-gray-600">Nivel de Seguridad</span>
                    <span className="text-sm font-medium text-gray-900 capitalize">
                      {selectedZone.security_level}
                    </span>
                  </div>
                )}
              </div>

              {editMode && (
                <div className="flex gap-2 mb-6">
                  <button
                    onClick={() => {
                      setEditingZone(selectedZone);
                      setShowPropertiesPanel(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                    Editar
                  </button>
                  <button
                    onClick={() => duplicateZone(selectedZone)}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteZone(selectedZone.id)}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              <h4 className="font-semibold text-gray-900 mb-3">Productos en esta Zona</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {getProductsInZone(selectedZone.zone_name).map((product) => (
                  <div
                    key={product.id}
                    className={`
                      p-3 rounded-lg border
                      ${product.stock_current <= product.stock_minimum
                        ? 'bg-red-50 border-red-200'
                        : 'bg-gray-50 border-gray-200'}
                    `}
                  >
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-gray-400" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {product.sku} • Stock: {product.stock_current}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
                {getProductsInZone(selectedZone.zone_name).length === 0 && (
                  <p className="text-center text-gray-500 py-4 text-sm">
                    No hay productos en esta zona
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm text-center">
              <MapPin className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600">
                {editMode 
                  ? 'Selecciona una zona para editar sus propiedades' 
                  : 'Selecciona una zona del mapa para ver los detalles'
                }
              </p>
            </div>
          )}

          {/* Resumen General */}
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4">Resumen General</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Total Zonas</span>
                <span className="text-sm font-semibold text-gray-900">{zones.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Productos Ubicados</span>
                <span className="text-sm font-semibold text-gray-900">{products.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Almacén Principal</span>
                <span className="text-sm font-semibold text-gray-900">
                  {zones.filter(z => z.warehouse_type === 'principal').length} zonas
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Stock Crítico</span>
                <span className="text-sm font-semibold text-red-600">
                  {products.filter(p => p.stock_current <= p.stock_minimum).length}
                </span>
              </div>
              {editMode && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Zonas Seleccionadas</span>
                    <span className="text-sm font-semibold text-blue-600">
                      {selectedZones.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Nivel de Zoom</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {zoomLevel}%
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Nueva Zona */}
      {showNewZoneModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Nueva Zona</h3>
              <button
                onClick={() => setShowNewZoneModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Código de Zona
                </label>
                <input
                  type="text"
                  value={newZoneData.zone_code || generateZoneCode()}
                  onChange={(e) => setNewZoneData({...newZoneData, zone_code: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre de Zona
                </label>
                <input
                  type="text"
                  value={newZoneData.zone_name || ''}
                  onChange={(e) => setNewZoneData({...newZoneData, zone_name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Almacén
                </label>
                <select
                  value={newZoneData.warehouse_type || 'principal'}
                  onChange={(e) => setNewZoneData({...newZoneData, warehouse_type: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="principal">Principal</option>
                  <option value="secundario">Secundario</option>
                  <option value="showroom">Showroom</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Capacidad
                  </label>
                  <input
                    type="number"
                    value={newZoneData.capacity || 100}
                    onChange={(e) => setNewZoneData({...newZoneData, capacity: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Color
                  </label>
                  <input
                    type="color"
                    value={newZoneData.color || '#3B82F6'}
                    onChange={(e) => setNewZoneData({...newZoneData, color: e.target.value})}
                    className="w-full h-10 border border-gray-300 rounded-lg cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  onClick={() => {
                    const zone: EditableWarehouseZone = {
                      id: `zone_${Date.now()}`,
                      zone_code: newZoneData.zone_code || generateZoneCode(),
                      zone_name: newZoneData.zone_name || 'Nueva Zona',
                      warehouse_type: newZoneData.warehouse_type || 'principal',
                      capacity: newZoneData.capacity || 100,
                      x_position: 100,
                      y_position: 100,
                      width: 150,
                      height: 100,
                      color: newZoneData.color || '#3B82F6',
                      is_active: true,
                      temperature_controlled: false,
                      security_level: 'standard',
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString()
                    };

                    const updatedZones = [...zones, zone];
                    setZones(updatedZones);
                    addToHistory(updatedZones);
                    setHasUnsavedChanges(true);
                    setShowNewZoneModal(false);
                    setNewZoneData({});
                  }}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Crear Zona
                </button>
                <button
                  onClick={() => {
                    setShowNewZoneModal(false);
                    setNewZoneData({});
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Plantillas */}
      {showTemplatesModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Plantillas de Layout</h3>
              <button
                onClick={() => setShowTemplatesModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {zoneTemplates.map((template, index) => {
                const IconComponent = template.icon;
                return (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors cursor-pointer"
                    onClick={() => applyTemplate(template)}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <IconComponent className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">{template.name}</h4>
                        <p className="text-sm text-gray-600">{template.description}</p>
                      </div>
                    </div>
                    
                    {/* Preview del layout */}
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="grid grid-cols-3 gap-1 h-16">
                        {template.zones.slice(0, 6).map((zone, zoneIndex) => (
                          <div
                            key={zoneIndex}
                            className="rounded"
                            style={{
                              backgroundColor: zone.color || '#3B82F6',
                              opacity: 0.6,
                              aspectRatio: zone.width && zone.height ? zone.width / zone.height : 1
                            }}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {template.zones.length} zonas incluidas
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowTemplatesModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}