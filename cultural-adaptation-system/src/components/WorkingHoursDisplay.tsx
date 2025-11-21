import React, { useState, useEffect } from 'react';
import { useRegionalWorkingHours, useCulturalSystem } from '../hooks/useCulturalSystem';

interface WorkingHoursDisplayProps {
  showStatus?: boolean;
  showBusinessDays?: boolean;
  showExtendedHours?: boolean;
  showOvertimeRules?: boolean;
  className?: string;
}

const WorkingHoursDisplay: React.FC<WorkingHoursDisplayProps> = ({
  showStatus = true,
  showBusinessDays = true,
  showExtendedHours = true,
  showOvertimeRules = true,
  className = ''
}) => {
  const workingHours = useRegionalWorkingHours();
  const { config } = useCulturalSystem();
  const [currentStatus, setCurrentStatus] = useState<any>(null);

  useEffect(() => {
    if (workingHours?.getWorkingStatus) {
      setCurrentStatus(workingHours.getWorkingStatus());
      
      // Actualizar cada minuto
      const interval = setInterval(() => {
        setCurrentStatus(workingHours.getWorkingStatus());
      }, 60000);

      return () => clearInterval(interval);
    }
  }, [workingHours]);

  if (!config || !workingHours) {
    return (
      <div className={`working-hours-loading ${className}`}>
        <div className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
      </div>
    );
  }

  const getBusinessDaysText = () => {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return config.businessConfig.businessDays.map(day => days[day]).join(', ');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'working': return 'text-green-600 bg-green-50';
      case 'break': return 'text-yellow-600 bg-yellow-50';
      case 'off-work': return 'text-gray-600 bg-gray-50';
      case 'weekend': return 'text-blue-600 bg-blue-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'working': return '✓';
      case 'break': return '☕';
      case 'off-work': return '🌙';
      case 'weekend': return '🎉';
      default: return '⏰';
    }
  };

  return (
    <div className={`working-hours-display ${className}`}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Horarios Laborales - {config.name}
        </h3>
        <div className="text-sm text-gray-600">
          Zona horaria: {config.timezone}
        </div>
      </div>

      {/* Estado actual */}
      {showStatus && currentStatus && (
        <div className="mb-6">
          <div className={`inline-flex items-center px-3 py-2 rounded-lg ${getStatusColor(currentStatus.status)}`}>
            <span className="text-lg mr-2">{getStatusIcon(currentStatus.status)}</span>
            <span className="font-medium">{currentStatus.message}</span>
            <span className="ml-2 text-sm opacity-75">
              ({new Date().toLocaleTimeString(config.locale, {
                hour: '2-digit',
                minute: '2-digit',
                hour12: config.timeFormat === '12h'
              })})
            </span>
          </div>
        </div>
      )}

      {/* Horarios estándar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h4 className="font-semibold text-gray-800 mb-3">Horario Estándar</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Inicio:</span>
              <span className="font-medium">{workingHours.standard.start}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Fin:</span>
              <span className="font-medium">{workingHours.standard.end}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Descanso:</span>
              <span className="font-medium">
                {workingHours.breakTime.start} - {workingHours.breakTime.end}
              </span>
            </div>
          </div>
        </div>

        {/* Horarios extendidos */}
        {showExtendedHours && workingHours.extended && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h4 className="font-semibold text-gray-800 mb-3">Horario Extendido</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Inicio:</span>
                <span className="font-medium">{workingHours.extended.start}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Fin:</span>
                <span className="font-medium">{workingHours.extended.end}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Días laborables */}
      {showBusinessDays && (
        <div className="mb-6">
          <h4 className="font-semibold text-gray-800 mb-3">Días Laborables</h4>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex flex-wrap gap-2">
              {['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].map((day, index) => {
                const isWorkDay = config.businessConfig.businessDays.includes(index);
                return (
                  <span
                    key={day}
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      isWorkDay 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Reglas de horas extras */}
      {showOvertimeRules && workingHours.overtime && (
        <div className="mb-6">
          <h4 className="font-semibold text-gray-800 mb-3">Reglas de Horas Extras</h4>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {workingHours.overtime.maxHours}h
                </div>
                <div className="text-sm text-gray-600">Máximo semanal</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {workingHours.overtime.maxConsecutiveDays}
                </div>
                <div className="text-sm text-gray-600">Días consecutivos</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {workingHours.overtime.requiredBreaks}min
                </div>
                <div className="text-sm text-gray-600">Descansos mínimos</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Formato de fecha y hora */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-gray-800 mb-2">
          Formato de Fecha y Hora
        </h4>
        <div className="text-sm text-gray-600 space-y-1">
          <div>Formato de fecha: {config.dateFormat}</div>
          <div>Formato de hora: {config.timeFormat}</div>
          <div>Primer día de semana: {config.firstDayOfWeek === 1 ? 'Lunes' : 'Domingo'}</div>
          <div>Locale: {config.locale}</div>
        </div>
      </div>

      {/* Información cultural */}
      <div className="mt-4 bg-blue-50 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-blue-800 mb-2">
          Información Cultural
        </h4>
        <div className="text-sm text-blue-700 space-y-1">
          <div>Estilo de negocio: {config.businessConfig.businessStyle}</div>
          <div>Estilo de comunicación: {config.businessConfig.communicationStyle}</div>
          <div>Inicio de año fiscal: Mes {config.businessConfig.fiscalYearStart}</div>
        </div>
      </div>
    </div>
  );
};

export default WorkingHoursDisplay;