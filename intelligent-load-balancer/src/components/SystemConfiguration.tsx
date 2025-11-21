import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Settings, 
  Database, 
  Globe, 
  Shield, 
  Clock, 
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Save,
  RotateCcw
} from 'lucide-react';

interface SystemConfig {
  algorithms: {
    [key: string]: {
      enabled: boolean;
      weight: number;
      description: string;
    };
  };
  healthChecks: {
    enabled: boolean;
    interval: number; // seconds
    timeout: number; // seconds
    threshold: number; // failure threshold
  };
  circuitBreaker: {
    enabled: boolean;
    failureThreshold: number;
    recoveryTimeout: number;
    halfOpenMaxCalls: number;
  };
  rateLimiting: {
    enabled: boolean;
    defaultLimit: number;
    defaultWindow: number; // minutes
    perRegion: {
      [regionName: string]: {
        limit: number;
        window: number;
      };
    };
  };
  sessionAffinity: {
    enabled: boolean;
    ttl: number; // minutes
    cookieName: string;
    algorithm: string;
  };
  failover: {
    enabled: boolean;
    autoRecovery: boolean;
    maxRetries: number;
    cooldownPeriod: number; // seconds
  };
}

const defaultConfig: SystemConfig = {
  algorithms: {
    round_robin: { enabled: true, weight: 1, description: 'Distribución secuencial simple' },
    weighted_round_robin: { enabled: true, weight: 2, description: 'Distribución ponderada equitativa' },
    least_connections: { enabled: true, weight: 2, description: 'Menor número de conexiones activas' },
    least_response_time: { enabled: true, weight: 2, description: 'Menor tiempo de respuesta promedio' },
    geo_based: { enabled: true, weight: 3, description: 'Enrutamiento basado en ubicación geográfica' },
    ip_hash: { enabled: true, weight: 2, description: 'Hash consistente de IP del cliente' },
  },
  healthChecks: {
    enabled: true,
    interval: 30,
    timeout: 5,
    threshold: 3,
  },
  circuitBreaker: {
    enabled: true,
    failureThreshold: 5,
    recoveryTimeout: 60,
    halfOpenMaxCalls: 3,
  },
  rateLimiting: {
    enabled: true,
    defaultLimit: 1000,
    defaultWindow: 1,
    perRegion: {
      us_east: { limit: 2000, window: 1 },
      us_west: { limit: 1500, window: 1 },
      europe: { limit: 1800, window: 1 },
      asia_pacific: { limit: 1200, window: 1 },
    },
  },
  sessionAffinity: {
    enabled: true,
    ttl: 60,
    cookieName: 'lb_session',
    algorithm: 'hash',
  },
  failover: {
    enabled: true,
    autoRecovery: true,
    maxRetries: 3,
    cooldownPeriod: 300,
  },
};

const SystemConfiguration: React.FC = () => {
  const [config, setConfig] = useState<SystemConfig>(defaultConfig);
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null);

  useEffect(() => {
    loadConfiguration();
  }, []);

  const loadConfiguration = async () => {
    try {
      // En una implementación real, cargaríamos desde Supabase
      // Por ahora usamos la configuración por defecto
      setConfig(defaultConfig);
      setHasChanges(false);
    } catch (error) {
      console.error('Error loading configuration:', error);
      setMessage({ type: 'error', text: 'Error cargando configuración' });
    }
  };

  const saveConfiguration = async () => {
    setLoading(true);
    try {
      // En una implementación real, guardaríamos en Supabase
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simular delay
      
      setMessage({ type: 'success', text: 'Configuración guardada exitosamente' });
      setHasChanges(false);
      
      // Auto-clear message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Error saving configuration:', error);
      setMessage({ type: 'error', text: 'Error guardando configuración' });
    } finally {
      setLoading(false);
    }
  };

  const resetConfiguration = () => {
    setConfig(defaultConfig);
    setHasChanges(true);
    setMessage({ type: 'info', text: 'Configuración restaurada a valores por defecto' });
  };

  const updateConfig = (section: keyof SystemConfig, key: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
    setHasChanges(true);
  };

  const updateNestedConfig = (section: keyof SystemConfig, sectionKey: string, key: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [sectionKey]: {
          ...(prev[section] as any)[sectionKey],
          [key]: value,
        },
      },
    }));
    setHasChanges(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Settings className="w-8 h-8" />
              Configuración del Sistema
            </h1>
            <p className="text-gray-600 mt-2">Configuración avanzada del sistema de load balancing</p>
          </div>
          <div className="flex items-center space-x-4">
            {hasChanges && (
              <Badge variant="destructive" className="animate-pulse">
                Cambios pendientes
              </Badge>
            )}
            <Button variant="outline" onClick={resetConfiguration} size="sm">
              <RotateCcw className="w-4 h-4 mr-2" />
              Restablecer
            </Button>
            <Button onClick={saveConfiguration} disabled={!hasChanges || loading} size="sm">
              {loading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Guardar
            </Button>
          </div>
        </div>

        {/* Messages */}
        {message && (
          <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Notificación</AlertTitle>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="algorithms" className="space-y-4">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="algorithms">Algoritmos</TabsTrigger>
            <TabsTrigger value="health">Health Checks</TabsTrigger>
            <TabsTrigger value="circuit">Circuit Breaker</TabsTrigger>
            <TabsTrigger value="rate-limit">Rate Limiting</TabsTrigger>
            <TabsTrigger value="sessions">Sesiones</TabsTrigger>
            <TabsTrigger value="failover">Failover</TabsTrigger>
          </TabsList>

          <TabsContent value="algorithms" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Algoritmos de Balanceamiento</CardTitle>
                <CardDescription>
                  Configurar algoritmos disponibles y sus pesos
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {Object.entries(config.algorithms).map(([key, alg]) => (
                    <div key={key} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <Switch
                            checked={alg.enabled}
                            onCheckedChange={(checked) => 
                              updateNestedConfig('algorithms', key, 'enabled', checked)
                            }
                          />
                          <div>
                            <h3 className="font-medium">
                              {key.replace('_', ' ').toUpperCase()}
                            </h3>
                            <p className="text-sm text-gray-600">{alg.description}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <Label htmlFor={`weight-${key}`}>Peso:</Label>
                        <div className="w-32">
                          <Slider
                            id={`weight-${key}`}
                            min={1}
                            max={5}
                            step={1}
                            value={[alg.weight]}
                            onValueChange={(value) => 
                              updateNestedConfig('algorithms', key, 'weight', value[0])
                            }
                            disabled={!alg.enabled}
                          />
                        </div>
                        <Badge variant="outline">{alg.weight}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="health" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Health Checks Automáticos</CardTitle>
                <CardDescription>
                  Configurar parámetros de verificación de salud
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-3">
                  <Switch
                    checked={config.healthChecks.enabled}
                    onCheckedChange={(checked) => 
                      updateConfig('healthChecks', 'enabled', checked)
                    }
                  />
                  <Label>Health Checks Habilitados</Label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="interval">Intervalo (segundos)</Label>
                    <Input
                      id="interval"
                      type="number"
                      min="10"
                      max="300"
                      value={config.healthChecks.interval}
                      onChange={(e) => 
                        updateConfig('healthChecks', 'interval', parseInt(e.target.value))
                      }
                      disabled={!config.healthChecks.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Frecuencia de verificación
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="timeout">Timeout (segundos)</Label>
                    <Input
                      id="timeout"
                      type="number"
                      min="1"
                      max="30"
                      value={config.healthChecks.timeout}
                      onChange={(e) => 
                        updateConfig('healthChecks', 'timeout', parseInt(e.target.value))
                      }
                      disabled={!config.healthChecks.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Tiempo máximo de respuesta
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="threshold">Threshold de Fallos</Label>
                    <Input
                      id="threshold"
                      type="number"
                      min="1"
                      max="10"
                      value={config.healthChecks.threshold}
                      onChange={(e) => 
                        updateConfig('healthChecks', 'threshold', parseInt(e.target.value))
                      }
                      disabled={!config.healthChecks.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Fallos consecutivos para marcar como no saludable
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="circuit" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Circuit Breaker Pattern</CardTitle>
                <CardDescription>
                  Protección contra cascadas de fallos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-3">
                  <Switch
                    checked={config.circuitBreaker.enabled}
                    onCheckedChange={(checked) => 
                      updateConfig('circuitBreaker', 'enabled', checked)
                    }
                  />
                  <Label>Circuit Breaker Habilitado</Label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="failure-threshold">Threshold de Fallos</Label>
                    <Input
                      id="failure-threshold"
                      type="number"
                      min="3"
                      max="10"
                      value={config.circuitBreaker.failureThreshold}
                      onChange={(e) => 
                        updateConfig('circuitBreaker', 'failureThreshold', parseInt(e.target.value))
                      }
                      disabled={!config.circuitBreaker.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Abrir circuito después de estos fallos
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="recovery-timeout">Timeout de Recuperación (segundos)</Label>
                    <Input
                      id="recovery-timeout"
                      type="number"
                      min="30"
                      max="300"
                      value={config.circuitBreaker.recoveryTimeout}
                      onChange={(e) => 
                        updateConfig('circuitBreaker', 'recoveryTimeout', parseInt(e.target.value))
                      }
                      disabled={!config.circuitBreaker.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Tiempo antes de intentar recuperación
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="half-open-calls">Máx. Llamadas Half-Open</Label>
                    <Input
                      id="half-open-calls"
                      type="number"
                      min="1"
                      max="10"
                      value={config.circuitBreaker.halfOpenMaxCalls}
                      onChange={(e) => 
                        updateConfig('circuitBreaker', 'halfOpenMaxCalls', parseInt(e.target.value))
                      }
                      disabled={!config.circuitBreaker.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Pruebas permitidas en estado half-open
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rate-limit" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Rate Limiting por Región</CardTitle>
                <CardDescription>
                  Control de tráfico y límites por región
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-3">
                  <Switch
                    checked={config.rateLimiting.enabled}
                    onCheckedChange={(checked) => 
                      updateConfig('rateLimiting', 'enabled', checked)
                    }
                  />
                  <Label>Rate Limiting Habilitado</Label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="default-limit">Límite por Defecto (requests/min)</Label>
                    <Input
                      id="default-limit"
                      type="number"
                      min="100"
                      max="10000"
                      value={config.rateLimiting.defaultLimit}
                      onChange={(e) => 
                        updateConfig('rateLimiting', 'defaultLimit', parseInt(e.target.value))
                      }
                      disabled={!config.rateLimiting.enabled}
                    />
                  </div>

                  <div>
                    <Label htmlFor="default-window">Ventana por Defecto (minutos)</Label>
                    <Input
                      id="default-window"
                      type="number"
                      min="1"
                      max="60"
                      value={config.rateLimiting.defaultWindow}
                      onChange={(e) => 
                        updateConfig('rateLimiting', 'defaultWindow', parseInt(e.target.value))
                      }
                      disabled={!config.rateLimiting.enabled}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">Límites por Región</h4>
                  {Object.entries(config.rateLimiting.perRegion).map(([region, settings]) => (
                    <div key={region} className="grid grid-cols-3 gap-4 p-4 border rounded-lg">
                      <div className="flex items-center">
                        <Globe className="w-4 h-4 mr-2" />
                        <Label>{region.replace('_', ' ').toUpperCase()}</Label>
                      </div>
                      <div>
                        <Label>Límite</Label>
                        <Input
                          type="number"
                          min="100"
                          max="10000"
                          value={settings.limit}
                          onChange={(e) => 
                            updateNestedConfig('rateLimiting', 'perRegion', region, {
                              ...settings,
                              limit: parseInt(e.target.value)
                            })
                          }
                          disabled={!config.rateLimiting.enabled}
                        />
                      </div>
                      <div>
                        <Label>Ventana (min)</Label>
                        <Input
                          type="number"
                          min="1"
                          max="60"
                          value={settings.window}
                          onChange={(e) => 
                            updateNestedConfig('rateLimiting', 'perRegion', region, {
                              ...settings,
                              window: parseInt(e.target.value)
                            })
                          }
                          disabled={!config.rateLimiting.enabled}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sessions" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Session Affinity</CardTitle>
                <CardDescription>
                  Configuración de sesiones pegajosas
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-3">
                  <Switch
                    checked={config.sessionAffinity.enabled}
                    onCheckedChange={(checked) => 
                      updateConfig('sessionAffinity', 'enabled', checked)
                    }
                  />
                  <Label>Session Affinity Habilitado</Label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="session-ttl">TTL (minutos)</Label>
                    <Input
                      id="session-ttl"
                      type="number"
                      min="5"
                      max="1440"
                      value={config.sessionAffinity.ttl}
                      onChange={(e) => 
                        updateConfig('sessionAffinity', 'ttl', parseInt(e.target.value))
                      }
                      disabled={!config.sessionAffinity.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Duración de vida de la sesión
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="cookie-name">Nombre de Cookie</Label>
                    <Input
                      id="cookie-name"
                      value={config.sessionAffinity.cookieName}
                      onChange={(e) => 
                        updateConfig('sessionAffinity', 'cookieName', e.target.value)
                      }
                      disabled={!config.sessionAffinity.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Nombre de la cookie de sesión
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="session-algorithm">Algoritmo</Label>
                    <Input
                      id="session-algorithm"
                      value={config.sessionAffinity.algorithm}
                      onChange={(e) => 
                        updateConfig('sessionAffinity', 'algorithm', e.target.value)
                      }
                      disabled={!config.sessionAffinity.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      hash, ip, o cookie-based
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="failover" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Failover Automático</CardTitle>
                <CardDescription>
                  Configuración del sistema de failover
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-3">
                  <Switch
                    checked={config.failover.enabled}
                    onCheckedChange={(checked) => 
                      updateConfig('failover', 'enabled', checked)
                    }
                  />
                  <Label>Failover Habilitado</Label>
                </div>

                <div className="flex items-center space-x-3">
                  <Switch
                    checked={config.failover.autoRecovery}
                    onCheckedChange={(checked) => 
                      updateConfig('failover', 'autoRecovery', checked)
                    }
                    disabled={!config.failover.enabled}
                  />
                  <Label>Auto Recovery Habilitado</Label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="max-retries">Máximo de Reintentos</Label>
                    <Input
                      id="max-retries"
                      type="number"
                      min="1"
                      max="10"
                      value={config.failover.maxRetries}
                      onChange={(e) => 
                        updateConfig('failover', 'maxRetries', parseInt(e.target.value))
                      }
                      disabled={!config.failover.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Reintentos antes de marcar como fallido
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="cooldown">Período de Enfriamiento (segundos)</Label>
                    <Input
                      id="cooldown"
                      type="number"
                      min="60"
                      max="3600"
                      value={config.failover.cooldownPeriod}
                      onChange={(e) => 
                        updateConfig('failover', 'cooldownPeriod', parseInt(e.target.value))
                      }
                      disabled={!config.failover.enabled}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Tiempo antes del siguiente intento
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SystemConfiguration;