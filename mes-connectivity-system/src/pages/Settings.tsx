import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Settings, 
  User,
  Database,
  Bell,
  Shield,
  Palette,
  Save,
  RefreshCw
} from 'lucide-react'

export function Settings() {
  const handleSaveSettings = () => {
    console.log('Guardando configuración...')
    // Aquí se implementaría la lógica de guardado
  }

  const handleTestConnection = () => {
    console.log('Probando conexiones...')
    // Aquí se implementaría la lógica de prueba
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Configuración</h1>
          <p className="text-gray-600 mt-1">
            Configuración del sistema MES y preferencias del usuario
          </p>
        </div>
        
        <div className="flex space-x-3">
          <Button variant="outline" onClick={handleTestConnection}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Probar Conexiones
          </Button>
          <Button className="bg-primary hover:bg-primary/90" onClick={handleSaveSettings}>
            <Save className="h-4 w-4 mr-2" />
            Guardar Cambios
          </Button>
        </div>
      </div>

      {/* Configuración de usuario */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-3">
            <User className="h-5 w-5 text-primary" />
            <CardTitle>Perfil de Usuario</CardTitle>
          </div>
          <CardDescription>
            Información personal y preferencias del usuario
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre Completo
              </label>
              <Input defaultValue="Usuario Administrador" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <Input type="email" defaultValue="admin@company.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rol
              </label>
              <select className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent">
                <option>Administrador</option>
                <option>Supervisor</option>
                <option>Operador</option>
                <option>Visualizador</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Idioma
              </label>
              <select className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent">
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="fr">Français</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuración de base de datos */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-3">
            <Database className="h-5 w-5 text-primary" />
            <CardTitle>Configuración de Base de Datos</CardTitle>
          </div>
          <CardDescription>
            Conexiones y configuración de la base de datos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                URL de Supabase
              </label>
              <Input defaultValue="https://your-project.supabase.co" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Clave Anónima
              </label>
              <Input type="password" defaultValue="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Host Base de Datos
              </label>
              <Input defaultValue="localhost" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Puerto
              </label>
              <Input defaultValue="54321" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuración de notificaciones */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-3">
            <Bell className="h-5 w-5 text-primary" />
            <CardTitle>Notificaciones</CardTitle>
          </div>
          <CardDescription>
            Configuración de alertas y notificaciones del sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Alertas de Producción</div>
                <div className="text-sm text-gray-500">Notificar cuando una línea se detenga</div>
              </div>
              <input type="checkbox" defaultChecked className="rounded" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Stock Bajo</div>
                <div className="text-sm text-gray-500">Alertas cuando el inventario esté bajo</div>
              </div>
              <input type="checkbox" defaultChecked className="rounded" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Fallas de Calidad</div>
                <div className="text-sm text-gray-500">Notificar controles de calidad fallidos</div>
              </div>
              <input type="checkbox" defaultChecked className="rounded" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Errores del Sistema</div>
                <div className="text-sm text-gray-500">Alertas críticas del sistema MES</div>
              </div>
              <input type="checkbox" defaultChecked className="rounded" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuración de seguridad */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-3">
            <Shield className="h-5 w-5 text-primary" />
            <CardTitle>Seguridad</CardTitle>
          </div>
          <CardDescription>
            Configuración de seguridad y autenticación
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Timeout de Sesión (minutos)
              </label>
              <Input defaultValue="60" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reintentos de Login
              </label>
              <Input defaultValue="3" />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Autenticación de Dos Factores</div>
              <div className="text-sm text-gray-500">Requerir 2FA para acceso</div>
            </div>
            <input type="checkbox" className="rounded" />
          </div>
        </CardContent>
      </Card>

      {/* Configuración de interfaz */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-3">
            <Palette className="h-5 w-5 text-primary" />
            <CardTitle>Interfaz de Usuario</CardTitle>
          </div>
          <CardDescription>
            Personalización de la interfaz del sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tema
              </label>
              <select className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent">
                <option value="light">Claro</option>
                <option value="dark">Oscuro</option>
                <option value="auto">Automático</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Zona Horaria
              </label>
              <select className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent">
                <option value="Europe/Madrid">Madrid (CET)</option>
                <option value="America/Mexico_City">México (CST)</option>
                <option value="America/New_York">Nueva York (EST)</option>
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Actualización Automática</div>
              <div className="text-sm text-gray-500">Refrescar datos cada 30 segundos</div>
            </div>
            <input type="checkbox" defaultChecked className="rounded" />
          </div>
        </CardContent>
      </Card>

      {/* Información del sistema */}
      <Card>
        <CardHeader>
          <CardTitle>Información del Sistema</CardTitle>
          <CardDescription>
            Versión y estado del sistema MES
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="font-medium text-gray-900">Versión del Sistema</div>
              <div className="text-gray-600">v1.0.0</div>
            </div>
            <div>
              <div className="font-medium text-gray-900">Última Actualización</div>
              <div className="text-gray-600">15 de Enero, 2025</div>
            </div>
            <div>
              <div className="font-medium text-gray-900">Base de Datos</div>
              <div className="text-green-600">Conectada</div>
            </div>
            <div>
              <div className="font-medium text-gray-900">Integraciones Activas</div>
              <div className="text-gray-600">3 de 4 sistemas</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}