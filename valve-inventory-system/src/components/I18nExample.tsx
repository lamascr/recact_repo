import React from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSelector, useLocalizedFormatting } from '../i18n';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import { Calendar, Download, Upload, Settings, User, LogOut } from 'lucide-react';

// Ejemplo de componente que usa el sistema i18n
export const I18nExample: React.FC = () => {
  const { t, language } = useTranslation(['common', 'navigation', 'forms']);
  const { formatNumber, formatDate, formatCurrency } = useLocalizedFormatting();
  
  // Ejemplo de uso de traducciones
  const currentDate = new Date();
  const sampleNumber = 12345.67;
  const sampleCurrency = 999.99;
  
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header con selector de idioma */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">{t('navigation:dashboard')}</h1>
        <LanguageSelector />
      </div>
      
      <Separator />
      
      {/* Ejemplos básicos */}
      <Card>
        <CardHeader>
          <CardTitle>{t('common:basic')}</CardTitle>
          <CardDescription>
            {t('common:description')} - {t('common:language')}: {language.toUpperCase()}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              {t('common:add')}
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              {t('common:settings')}
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              {t('common:export')}
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              {t('common:import')}
            </Button>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{t('common:status')}</Badge>
            <Badge variant="outline">{t('common:active')}</Badge>
            <Badge variant="destructive">{t('common:error')}</Badge>
          </div>
        </CardContent>
      </Card>
      
      {/* Formateo localizado */}
      <Card>
        <CardHeader>
          <CardTitle>{t('common:advanced')} {t('common:general')}</CardTitle>
          <CardDescription>
            {t('common:date')} y {t('common:time')} localizada
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">{t('common:date')}</h4>
              <p className="text-sm text-muted-foreground">
                {formatDate(currentDate, { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">{t('common:number')}</h4>
              <p className="text-sm text-muted-foreground">
                {formatNumber(sampleNumber, { 
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2 
                })}
              </p>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">{t('common:currency')}</h4>
              <p className="text-sm text-muted-foreground">
                {formatCurrency(sampleCurrency, 'USD')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Mensajes de estado */}
      <Card>
        <CardHeader>
          <CardTitle>{t('common:messages')}</CardTitle>
          <CardDescription>
            {t('common:status')} y {t('common:validationError')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-green-600">✓ {t('common:success')}</p>
            <p className="text-red-600">✗ {t('common:error')}</p>
            <p className="text-blue-600">ℹ {t('common:loadingData')}</p>
            <p className="text-orange-600">⚠ {t('common:connectionError')}</p>
          </div>
          
          <Separator />
          
          <div className="space-y-2">
            <h4 className="font-medium">{t('common:authenticationFailed')}</h4>
            <p className="text-sm text-muted-foreground">
              {t('common:invalidCredentials')}
            </p>
            <Button size="sm" variant="outline">
              {t('common:forgotPassword')}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Navegación de ejemplo */}
      <Card>
        <CardHeader>
          <CardTitle>{t('navigation:navigation')}</CardTitle>
          <CardDescription>
            {t('navigation:menu')} y {t('navigation:breadcrumbs')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <nav className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm">
              {t('navigation:dashboard')}
            </Button>
            <Button variant="ghost" size="sm">
              {t('navigation:inventory')}
            </Button>
            <Button variant="ghost" size="sm">
              {t('navigation:valves')}
            </Button>
            <Button variant="ghost" size="sm">
              {t('navigation:analytics')}
            </Button>
            <Button variant="ghost" size="sm">
              {t('navigation:reports')}
            </Button>
            <Button variant="ghost" size="sm">
              {t('navigation:users')}
            </Button>
            <Button variant="ghost" size="sm">
              {t('navigation:system')}
            </Button>
            <Button variant="ghost" size="sm">
              {t('navigation:help')}
            </Button>
          </nav>
        </CardContent>
      </Card>
      
      {/* Autenticación de ejemplo */}
      <Card>
        <CardHeader>
          <CardTitle>{t('common:profile')}</CardTitle>
          <CardDescription>
            {t('common:welcome')} - {t('common:signIn')}/{t('common:signUp')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <User className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-medium">{t('common:welcomeBack')}</p>
              <p className="text-sm text-muted-foreground">{t('common:hello')}</p>
            </div>
            <Button variant="outline" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              {t('common:logout')}
            </Button>
          </div>
          
          <Separator />
          
          <div className="flex gap-2">
            <Button size="sm">
              {t('common:signIn')}
            </Button>
            <Button variant="outline" size="sm">
              {t('common:createAccount')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Componente para probar lazy loading de namespaces
export const LazyNamespaceExample: React.FC = () => {
  const { t } = useTranslation(['common']);
  
  // Solo cargar el namespace de forms cuando sea necesario
  const loadFormsNamespace = async () => {
    try {
      // En una implementación real, esto cargaría el namespace 'forms'
      console.log('Loading forms namespace...');
    } catch (error) {
      console.error('Failed to load forms namespace:', error);
    }
  };
  
  return (
    <div className="p-4 border rounded-lg space-y-4">
      <h3 className="text-lg font-semibold">
        {t('common:workInProgress')} - {t('common:advanced')} {t('common:feature')}
      </h3>
      <p className="text-sm text-muted-foreground">
        {t('common:comingSoon')}
      </p>
      <Button onClick={loadFormsNamespace} variant="outline" size="sm">
        {t('common:loadMore')} {t('navigation:forms')}
      </Button>
    </div>
  );
};

export default I18nExample;