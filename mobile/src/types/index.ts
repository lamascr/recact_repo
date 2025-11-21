// User and Authentication Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatar?: string;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 'admin' | 'manager' | 'operator' | 'viewer';

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// Valve Types
export interface Valve {
  id: string;
  code: string;
  name: string;
  type: ValveType;
  manufacturer: string;
  model: string;
  specifications: ValveSpecifications;
  location: ValveLocation;
  status: ValveStatus;
  installationDate: Date;
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type ValveType = 
  | 'ball'
  | 'gate'
  | 'globe'
  | 'butterfly'
  | 'check'
  | 'plug'
  | 'diaphragm'
  | 'needle';

export type ValveStatus = 
  | 'active'
  | 'inactive'
  | 'maintenance'
  | 'warning'
  | 'critical';

export interface ValveSpecifications {
  // Dimensiones y tamaño
  size?: string; // e.g., "2 inches", "DN50"
  diameter?: number; // en mm
  length?: number; // en mm
  weight?: number; // en kg
  
  // Especificaciones técnicas
  pressureRating: string; // e.g., "150 PSI", "PN16"
  pressure_rating?: number; // en bar
  temperatureRange: string; // e.g., "-20°C to 200°C"
  temperature_range?: string;
  material: string;
  connectionType: string;
  connection_type?: string;
  flowCoefficient?: number; // Cv value
  flow_coefficient?: number;
  
  // Identificación
  brand?: string;
  model?: string;
  serialNumber?: string;
  serial_number?: string;
  
  // Materiales específicos
  bodyMaterial?: string;
  seatMaterial?: string;
  stemMaterial?: string;
  boltingMaterial?: string;
  
  // Características de funcionamiento
  operationType?: 'manual' | 'automatic' | 'pneumatic' | 'hydraulic' | 'electric';
  operation_type?: string;
  cycleTime?: number; // segundos
  leakageClass?: string; // ISO 5208
  
  // Certificaciones
  certifications?: string[];
  approvals?: string[];
  
  // Configuración específica
  numberOfPorts?: number;
  number_of_ports?: number;
  cvValue?: number;
  kvsValue?: number;
  
  // Datos de operación
  maxOperatingTemp?: number;
  minOperatingTemp?: number;
  max_operating_temp?: number;
  min_operating_temp?: number;
}

// Propiedades visuales para detección AR
export interface ValveVisualProperties {
  // Forma y geometría
  shape: string[]; // ['sphere', 'cylinder', 'disc', 'plate']
  hasHandle?: boolean;
  hasActuator?: boolean;
  hasBonnet?: boolean;
  
  // Dimensiones aparentes
  approximateSize?: number; // tamaño relativo en metros
  aspectRatio?: number;
  
  // Color y textura
  color: string;
  texture?: 'smooth' | 'rough' | 'metallic' | 'matte';
  finish?: 'polished' | 'brushed' | 'painted' | 'coated';
  
  // Componentes visibles
  components?: {
    hasFlanges?: boolean;
    hasThreadedConnections?: boolean;
    hasWeldingEnds?: boolean;
    numberOfBolts?: number;
    hasNameplate?: boolean;
  };
  
  // Condiciones de operación
  operatingConditions?: {
    temperature?: number; // estimado
    pressure?: number; // estimado
    vibrationLevel?: 'low' | 'medium' | 'high';
  };
  
  // Detalles de identificación
  identificationFeatures?: {
    hasSerialNumber?: boolean;
    hasModelNumber?: boolean;
    hasManufacturerLogo?: boolean;
    hasQRCode?: boolean;
    hasBarcode?: boolean;
  };
  
  // Contexto ambiental
  environment?: {
    indoor?: boolean;
    outdoor?: boolean;
    industrial?: boolean;
    corrosive?: boolean;
    highTemp?: boolean;
  };
}

export interface ValveLocation {
  facility: string;
  building: string;
  floor?: string;
  room?: string;
  section?: string;
  coordinates?: {
    x: number;
    y: number;
    z?: number;
  };
}

// Inventory Types
export interface InventoryItem {
  id: string;
  valveId: string;
  quantity: number;
  unit: string;
  condition: ItemCondition;
  location: string;
  lastInspectionDate?: Date;
  expirationDate?: Date;
  barcode?: string;
  qrCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ItemCondition = 
  | 'new'
  | 'good'
  | 'fair'
  | 'poor'
  | 'damaged'
  | 'out_of_service';

// Maintenance Types
export interface MaintenanceRecord {
  id: string;
  valveId: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  description: string;
  performedBy: string;
  scheduledDate: Date;
  completedDate?: Date;
  cost?: number;
  notes?: string;
  attachments?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type MaintenanceType = 
  | 'routine'
  | 'predictive'
  | 'emergency'
  | 'overhaul'
  | 'inspection'
  | 'repair';

export type MaintenanceStatus = 
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'delayed';

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  createdAt: Date;
}

export type NotificationType = 
  | 'maintenance_due'
  | 'valve_status_change'
  | 'system_alert'
  | 'inventory_low'
  | 'sync_complete'
  | 'error';

// Report Types
export interface Report {
  id: string;
  name: string;
  type: ReportType;
  filters: ReportFilters;
  data: any[];
  generatedBy: string;
  generatedAt: Date;
  fileUrl?: string;
}

export type ReportType = 
  | 'inventory_summary'
  | 'maintenance_schedule'
  | 'valve_status'
  | 'cost_analysis'
  | 'compliance';

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// Form Types
export interface LoginForm {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface ValveForm {
  code: string;
  name: string;
  type: ValveType;
  manufacturer: string;
  model: string;
  specifications: Partial<ValveSpecifications>;
  location: Partial<ValveLocation>;
  installationDate: Date;
}

export interface MaintenanceForm {
  valveId: string;
  type: MaintenanceType;
  description: string;
  scheduledDate: Date;
  estimatedCost?: number;
}

// Navigation Types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  ValveDetails: { valve: Valve; valveId?: string };
  MaintenanceDetails: { maintenanceId: string };
  AddValve: undefined;
  EditValve: { valveId: string; valve?: Valve };
  ScanCode: undefined;
  ARIdentification: undefined;
  ARScanner: undefined;
  ARValveDetails: { valve: Valve; position?: ARPosition };
  ARSettings: undefined;
  ARInstructions: undefined;
  ARHistory: undefined;
  Reports: undefined;
  Settings: undefined;
  
  // IoT Routes
  IoTMonitoring: undefined;
  DeviceScan: undefined;
  AlarmConfig: undefined;
};

export type TabParamList = {
  Inventory: undefined;
  Maintenance: undefined;
  Reports: undefined;
  Profile: undefined;
};

// State Types
export interface AppState {
  auth: AuthState;
  valves: ValvesState;
  inventory: InventoryState;
  maintenance: MaintenanceState;
  notifications: NotificationsState;
  settings: SettingsState;
}

export interface ValvesState {
  valves: Valve[];
  selectedValve: Valve | null;
  isLoading: boolean;
  error: string | null;
  filters: ValveFilters;
}

export interface InventoryState {
  items: InventoryItem[];
  isLoading: boolean;
  error: string | null;
  lastSync?: Date;
}

export interface MaintenanceState {
  records: MaintenanceRecord[];
  upcomingMaintenance: MaintenanceRecord[];
  isLoading: boolean;
  error: string | null;
}

export interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
}

export interface SettingsState {
  theme: 'light' | 'dark' | 'system';
  notifications: {
    enabled: boolean;
    maintenanceReminders: boolean;
    systemAlerts: boolean;
  };
  offline: {
    enabled: boolean;
    maxRecords: number;
  };
}

// Filter Types
export interface ValveFilters {
  status?: ValveStatus[];
  type?: ValveType[];
  location?: string[];
  search?: string;
}

export interface ReportFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  facilities?: string[];
  valveTypes?: ValveType[];
  status?: ValveStatus[];
}

// AR (Realidad Aumentada) Types
export interface ARDetectionResult {
  valve: Valve;
  confidence: number;
  detectionMethod: 'qr' | 'barcode' | 'visual' | 'mixed';
  visualProperties?: ValveVisualProperties;
  position?: ARPosition;
  timestamp: Date;
}

export interface ARPosition {
  x: number;
  y: number;
  z: number;
  rotation?: {
    x: number;
    y: number;
    z: number;
  };
  scale?: number;
}

export interface ARTrackingData {
  isTracking: boolean;
  trackingState: 'not_tracking' | 'tracking' | 'limited' | 'not_available';
  planeDetected?: boolean;
  anchors?: ARAnchor[];
}

export interface ARAnchor {
  id: string;
  position: ARPosition;
  type: 'valve' | 'plane' | 'marker';
  content?: any;
}

export interface ARSessionConfig {
  detectionImages?: string[];
  planeDetection?: ('horizontal' | 'vertical')[];
  lightingEstimation?: boolean;
  worldTracking?: boolean;
  showStatistics?: boolean;
}

export interface ARUserInterface {
  isVisible: boolean;
  showValveInfo: boolean;
  showInstructions: boolean;
  showTrackingStatus: boolean;
  overlayStyle?: 'minimal' | 'detailed' | 'technical';
}

// Tipo para identificación de válvulas con AR
export interface ValveIdentificationRequest {
  visualProperties?: ValveVisualProperties;
  qrCode?: string;
  barcode?: string;
  position?: ARPosition;
  context?: {
    location?: string;
    environment?: any;
    userNotes?: string;
  };
}

export interface ValveIdentificationResult {
  valve: Valve | null;
  confidence: number;
  alternatives?: ValveMatch[];
  suggestions?: string[];
  needsManualReview: boolean;
}

// Tipo para el historial de detecciones AR
export interface ARDetectionRecord {
  id: string;
  userId: string;
  valveId?: string;
  detectionType: 'qr' | 'barcode' | 'visual' | 'mixed';
  confidence: number;
  visualProperties?: ValveVisualProperties;
  position?: ARPosition;
  context?: any;
  createdAt: Date;
}

// Estadísticas de uso AR
export interface ARUsageStats {
  totalDetections: number;
  successfulIdentifications: number;
  avgConfidence: number;
  detectionMethodBreakdown: {
    qr: number;
    barcode: number;
    visual: number;
    mixed: number;
  };
  mostCommonValveTypes: Array<{
    type: ValveType;
    count: number;
  }>;
  recentActivity: Array<{
    date: Date;
    detections: number;
  }>;
}

// Configuración del sistema AR
export interface ARSystemConfig {
  enabled: boolean;
  cameraConfig: {
    resolution: 'low' | 'medium' | 'high';
    fps: number;
    enableTorch: boolean;
  };
  detectionConfig: {
    autoDetect: boolean;
    qrScanEnabled: boolean;
    barcodeScanEnabled: boolean;
    visualDetectionEnabled: boolean;
    confidenceThreshold: number; // 0.0 - 1.0
  };
  uiConfig: {
    showOverlay: boolean;
    autoHideOverlay: boolean;
    overlayTimeout: number; // segundos
    hapticFeedback: boolean;
  };
  learningConfig: {
    improveAccuracy: boolean;
    collectTrainingData: boolean;
    shareAnonymousData: boolean;
  };
}

// Evento de detección AR
export interface ARDetectionEvent {
  type: 'valve_detected' | 'tracking_lost' | 'plane_detected' | 'recognition_failed';
  data: any;
  timestamp: Date;
  sessionId?: string;
}

// Resultado de análisis de imagen para válvulas
export interface ValveImageAnalysis {
  detectedObjects: ValveVisualObject[];
  estimatedValveType?: ValveType;
  confidence: number;
  processingTime: number;
}

export interface ValveVisualObject {
  type: string;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  confidence: number;
  attributes?: Record<string, any>;
}

// Navegación extendida para incluir pantallas AR
export interface ARStackParamList {
  ARScanner: undefined;
  ARValveDetails: { valve: Valve; position?: ARPosition };
  ARSettings: undefined;
  ARInstructions: undefined;
  ARHistory: undefined;
}

// Estado específico para AR
export interface ARState {
  isActive: boolean;
  isSupported: boolean;
  currentConfig: ARSystemConfig;
  detectedValve: Valve | null;
  trackingData: ARTrackingData;
  detectionHistory: ARDetectionRecord[];
  usageStats: ARUsageStats;
  isProcessing: boolean;
  error: string | null;
}

// Utilidad para crear datos de prueba AR
export const createMockARDetection = (): ARDetectionResult => ({
  valve: {
    id: '1',
    code: 'VAL-001',
    name: 'Válvula de Bola 2"',
    type: 'ball',
    manufacturer: 'Acme Valves',
    model: 'BV-200',
    specifications: {
      size: '2 inches',
      diameter: 50,
      pressureRating: '150 PSI',
      pressure_rating: 10,
      material: 'Stainless Steel',
      connectionType: 'Threaded',
      flowCoefficient: 85,
    },
    location: {
      facility: 'Planta Principal',
      building: 'Edificio A',
      floor: 'Primer Piso',
      room: 'Sala de Máquinas',
    },
    status: 'active',
    installationDate: new Date('2023-01-15'),
    lastMaintenanceDate: new Date('2024-01-15'),
    nextMaintenanceDate: new Date('2025-01-15'),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  confidence: 0.92,
  detectionMethod: 'visual',
  visualProperties: {
    shape: ['sphere', 'cylinder'],
    hasHandle: true,
    approximateSize: 0.1,
    color: 'silver',
    texture: 'metallic',
    finish: 'polished',
    components: {
      hasFlanges: true,
      numberOfBolts: 4,
      hasNameplate: true,
    },
    operatingConditions: {
      temperature: 20,
      pressure: 5,
      vibrationLevel: 'low',
    },
  },
  position: { x: 0, y: 0, z: -0.5 },
  timestamp: new Date(),
});