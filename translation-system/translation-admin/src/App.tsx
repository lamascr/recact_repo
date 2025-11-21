import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings, BarChart3, Edit3, Globe, AlertTriangle } from 'lucide-react';
import PendingCorrections from './components/PendingCorrections';
import QualityMetrics from './components/QualityMetrics';
import ProviderConfig from './components/ProviderConfig';
import UsageStatistics from './components/UsageStatistics';
import CacheAnalytics from './components/CacheAnalytics';
import BatchTranslation from './components/BatchTranslation';

function App() {
  const [activeTab, setActiveTab] = useState('corrections');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <Globe className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Sistema de Traducciones Automáticas
                </h1>
                <p className="text-sm text-gray-500">
                  Panel de administración y control de calidad
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Configuración
              </Button>
              <Button variant="outline" size="sm">
                <BarChart3 className="h-4 w-4 mr-2" />
                Reportes
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="corrections" className="flex items-center space-x-2">
              <Edit3 className="h-4 w-4" />
              <span>Correcciones</span>
            </TabsTrigger>
            <TabsTrigger value="metrics" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Métricas</span>
            </TabsTrigger>
            <TabsTrigger value="statistics" className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4" />
              <span>Estadísticas</span>
            </TabsTrigger>
            <TabsTrigger value="providers" className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>Proveedores</span>
            </TabsTrigger>
            <TabsTrigger value="cache" className="flex items-center space-x-2">
              <Globe className="h-4 w-4" />
              <span>Cache</span>
            </TabsTrigger>
            <TabsTrigger value="batch" className="flex items-center space-x-2">
              <Globe className="h-4 w-4" />
              <span>Traducción Lote</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="corrections" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Correcciones Pendientes</CardTitle>
                <CardDescription>
                  Gestiona las traducciones que requieren corrección manual
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PendingCorrections />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="metrics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Métricas de Calidad</CardTitle>
                  <CardDescription>
                    Análisis detallado de la calidad de traducciones
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <QualityMetrics />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="statistics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Estadísticas de Uso</CardTitle>
                  <CardDescription>
                    Datos de uso de APIs de traducción
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <UsageStatistics />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="providers" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Configuración de Proveedores</CardTitle>
                <CardDescription>
                  Gestiona APIs de Google Translate y DeepL
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProviderConfig />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="cache" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Análisis de Cache</CardTitle>
                <CardDescription>
                  Estadísticas y análisis del cache de traducciones
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CacheAnalytics />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="batch" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Traducción en Lote</CardTitle>
                <CardDescription>
                  Traduce múltiples textos de forma simultánea
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BatchTranslation />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default App;
