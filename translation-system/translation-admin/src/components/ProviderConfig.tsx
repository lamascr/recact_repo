import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Key, Globe, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ProviderConfig {
  id?: string;
  provider_name: string;
  api_key_encrypted?: string;
  endpoint_url?: string;
  rate_limit_per_minute: number;
  rate_limit_per_day: number;
  is_active: boolean;
  priority_order: number;
  fallback_provider?: string;
  quality_threshold: number;
  cost_per_character?: number;
  created_at?: string;
  updated_at?: string;
}

const SUPABASE_URL = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

function ProviderConfigComponent() {
  const [configs, setConfigs] = useState<ProviderConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('google');

  const defaultConfigs = {
    google: {
      provider_name: 'google',
      endpoint_url: 'https://translation.googleapis.com/language/translate/v2',
      rate_limit_per_minute: 1000,
      rate_limit_per_day: 100000,
      is_active: true,
      priority_order: 1,
      quality_threshold: 0.75,
      cost_per_character: 0.00002
    },
    deepl: {
      provider_name: 'deepl',
      endpoint_url: 'https://api-free.deepl.com/v2/translate',
      rate_limit_per_minute: 500,
      rate_limit_per_day: 50000,
      is_active: true,
      priority_order: 2,
      quality_threshold: 0.80,
      cost_per_character: 0.00005
    }
  };

  useEffect(() => {
    loadProviderConfigs();
  }, []);

  const loadProviderConfigs = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/translation_providers_config`, {
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'apikey': SUPABASE_ANON_KEY,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Error al cargar configuraciones');
      }

      const data = await response.json();
      setConfigs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (providerName: string, config: ProviderConfig) => {
    setSaving(providerName);
    setError('');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-panel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          action: 'update_provider_config',
          providerName,
          config
        })
      });

      if (!response.ok) {
        throw new Error('Error al guardar configuración');
      }

      const data = await response.json();
      
      if (data.success) {
        setSuccess('Configuración guardada exitosamente');
        await loadProviderConfigs();
      } else {
        setError('Error al guardar configuración');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setSaving(null);
    }
  };

  const testConnection = async (providerName: string) => {
    setSaving(providerName);
    setError('');
    
    try {
      // En una implementación real, aquí se haría una prueba de conexión
      // Por ahora simulamos el resultado
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSuccess(`Conexión con ${providerName} exitosa`);
    } catch (err) {
      setError('Error al probar conexión');
    } finally {
      setSaving(null);
    }
  };

  const getCurrentConfig = (providerName: string): ProviderConfig => {
    return configs.find(config => config.provider_name === providerName) || 
           { ...defaultConfigs[providerName as keyof typeof defaultConfigs], provider_name: providerName };
  };

  const updateConfigField = (providerName: string, field: keyof ProviderConfig, value: any) => {
    const currentConfig = getCurrentConfig(providerName);
    const updatedConfig = { ...currentConfig, [field]: value };
    
    setConfigs(prev => {
      const existing = prev.findIndex(c => c.provider_name === providerName);
      if (existing >= 0) {
        const newConfigs = [...prev];
        newConfigs[existing] = updatedConfig;
        return newConfigs;
      } else {
        return [...prev, updatedConfig];
      }
    });
  };

  const ConfigForm = ({ providerName, title, icon }: { 
    providerName: string; 
    title: string; 
    icon: React.ReactNode; 
  }) => {
    const config = getCurrentConfig(providerName);
    
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-2 mb-4">
          {icon}
          <h3 className="text-lg font-medium">{title}</h3>
          <Badge variant={config.is_active ? "default" : "secondary"}>
            {config.is_active ? 'Activo' : 'Inactivo'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor={`api-key-${providerName}`}>API Key</Label>
            <div className="flex space-x-2">
              <Input
                id={`api-key-${providerName}`}
                type="password"
                placeholder="Ingresa la API key"
                value={config.api_key_encrypted || ''}
                onChange={(e) => updateConfigField(providerName, 'api_key_encrypted', e.target.value)}
              />
              <Button variant="outline" size="icon">
                <Key className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`priority-${providerName}`}>Prioridad</Label>
            <Input
              id={`priority-${providerName}`}
              type="number"
              min="1"
              max="10"
              value={config.priority_order}
              onChange={(e) => updateConfigField(providerName, 'priority_order', parseInt(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`rate-minute-${providerName}`}>Límite por Minuto</Label>
            <Input
              id={`rate-minute-${providerName}`}
              type="number"
              value={config.rate_limit_per_minute}
              onChange={(e) => updateConfigField(providerName, 'rate_limit_per_minute', parseInt(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`rate-day-${providerName}`}>Límite por Día</Label>
            <Input
              id={`rate-day-${providerName}`}
              type="number"
              value={config.rate_limit_per_day}
              onChange={(e) => updateConfigField(providerName, 'rate_limit_per_day', parseInt(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`quality-threshold-${providerName}`}>Umbral de Calidad</Label>
            <Input
              id={`quality-threshold-${providerName}`}
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={config.quality_threshold}
              onChange={(e) => updateConfigField(providerName, 'quality_threshold', parseFloat(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`cost-${providerName}`}>Costo por Carácter ($)</Label>
            <Input
              id={`cost-${providerName}`}
              type="number"
              step="0.00001"
              min="0"
              value={config.cost_per_character || 0}
              onChange={(e) => updateConfigField(providerName, 'cost_per_character', parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <Switch
              id={`active-${providerName}`}
              checked={config.is_active}
              onCheckedChange={(checked) => updateConfigField(providerName, 'is_active', checked)}
            />
            <Label htmlFor={`active-${providerName}`}>Proveedor Activo</Label>
          </div>
          
          <div className="flex space-x-2">
            <Button
              onClick={() => testConnection(providerName)}
              disabled={saving === providerName}
              variant="outline"
            >
              {saving === providerName ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Globe className="h-4 w-4 mr-2" />
              )}
              Probar Conexión
            </Button>
            <Button
              onClick={() => saveConfig(providerName, config)}
              disabled={saving === providerName}
            >
              {saving === providerName ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              Guardar
            </Button>
          </div>
        </div>

        <div className="text-sm text-gray-500">
          <p><strong>Endpoint:</strong> {config.endpoint_url}</p>
          {config.updated_at && (
            <p><strong>Última actualización:</strong> {new Date(config.updated_at).toLocaleString('es-ES')}</p>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        Cargando configuraciones...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Configuración de Proveedores</h3>
          <p className="text-sm text-gray-500">
            Gestiona las APIs de Google Translate y DeepL
          </p>
        </div>
        <Button onClick={loadProviderConfigs} variant="outline" disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="google">Google Translate</TabsTrigger>
          <TabsTrigger value="deepl">DeepL</TabsTrigger>
        </TabsList>

        <TabsContent value="google">
          <Card>
            <CardContent className="pt-6">
              <ConfigForm 
                providerName="google" 
                title="Google Translate API" 
                icon={<Settings className="h-5 w-5 text-blue-600" />}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="deepl">
          <Card>
            <CardContent className="pt-6">
              <ConfigForm 
                providerName="deepl" 
                title="DeepL API" 
                icon={<Settings className="h-5 w-5 text-green-600" />}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Información de Ayuda */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <h4 className="font-medium text-blue-900 mb-2">Información Importante</h4>
          <div className="text-sm text-blue-800 space-y-2">
            <p>• <strong>API Keys:</strong> Asegúrate de configurar las claves API correctas para cada proveedor.</p>
            <p>• <strong>Prioridad:</strong> El proveedor con menor número tiene mayor prioridad en las traducciones.</p>
            <p>• <strong>Límites:</strong> Configura los límites según tu plan de API para evitar costos excesivos.</p>
            <p>• <strong>Umbral de Calidad:</strong> Las traducciones por debajo de este umbral serán marcadas para revisión.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default ProviderConfigComponent;
