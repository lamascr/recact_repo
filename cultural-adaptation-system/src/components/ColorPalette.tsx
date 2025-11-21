import React from 'react';
import { useCulturalColors, useCulturalSystem } from '../hooks/useCulturalSystem';

interface ColorPaletteProps {
  showColors?: boolean[];
  showCulturalColors?: boolean;
  showNeutralColors?: boolean;
  className?: string;
}

const ColorPalette: React.FC<ColorPaletteProps> = ({
  showColors = [true, true, true, true, true, true],
  showCulturalColors = true,
  showNeutralColors = true,
  className = ''
}) => {
  const colors = useCulturalColors();
  const { config } = useCulturalSystem();

  if (!config || !colors) {
    return (
      <div className={`color-palette-loading ${className}`}>
        <div className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
      </div>
    );
  }

  const colorDefinitions = [
    { name: 'Primario', value: colors.primary, key: 'primary' },
    { name: 'Secundario', value: colors.secondary, key: 'secondary' },
    { name: 'Acento', value: colors.accent, key: 'accent' },
    { name: 'Éxito', value: colors.success, key: 'success' },
    { name: 'Advertencia', value: colors.warning, key: 'warning' },
    { name: 'Error', value: colors.error, key: 'error' }
  ];

  const displayColors = colorDefinitions.filter((_, index) => showColors[index]);

  const copyToClipboard = (color: string) => {
    navigator.clipboard.writeText(color);
    // Mostrar feedback visual
  };

  return (
    <div className={`color-palette ${className}`}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Paleta de Colores - {config.name}
        </h3>
        <div className="text-sm text-gray-600">
          Esquema de colores adaptado culturalmente
        </div>
      </div>

      {/* Colores principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {displayColors.map((colorDef) => (
          <div
            key={colorDef.key}
            className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
          >
            <div
              className="h-20 w-full cursor-pointer"
              style={{ backgroundColor: colorDef.value }}
              onClick={() => copyToClipboard(colorDef.value)}
              title={`Click para copiar ${colorDef.value}`}
            />
            <div className="p-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-900">{colorDef.name}</span>
                <button
                  onClick={() => copyToClipboard(colorDef.value)}
                  className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100"
                  title="Copiar color"
                >
                  {colorDef.value}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Colores culturales */}
      {showCulturalColors && colors.cultural && (
        <div className="mb-6">
          <h4 className="text-md font-semibold text-gray-800 mb-3">
            Colores Culturales
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <div
                className="h-8 w-full rounded mb-2 cursor-pointer"
                style={{ backgroundColor: colors.cultural.lucky }}
                onClick={() => copyToClipboard(colors.cultural.lucky)}
                title="Color de la suerte"
              />
              <div className="text-sm font-medium text-gray-900">Suerte</div>
              <div className="text-xs text-gray-500">{colors.cultural.lucky}</div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <div
                className="h-8 w-full rounded mb-2 cursor-pointer"
                style={{ backgroundColor: colors.cultural.celebration }}
                onClick={() => copyToClipboard(colors.cultural.celebration)}
                title="Color de celebración"
              />
              <div className="text-sm font-medium text-gray-900">Celebración</div>
              <div className="text-xs text-gray-500">{colors.cultural.celebration}</div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <div
                className="h-8 w-full rounded mb-2 cursor-pointer"
                style={{ backgroundColor: colors.cultural.unlucky }}
                onClick={() => copyToClipboard(colors.cultural.unlucky)}
                title="Color desafortunado"
              />
              <div className="text-sm font-medium text-gray-900">Desafortunado</div>
              <div className="text-xs text-gray-500">{colors.cultural.unlucky}</div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <div
                className="h-8 w-full rounded mb-2 cursor-pointer"
                style={{ backgroundColor: colors.cultural.mourning }}
                onClick={() => copyToClipboard(colors.cultural.mourning)}
                title="Color de duelo"
              />
              <div className="text-sm font-medium text-gray-900">Duelo</div>
              <div className="text-xs text-gray-500">{colors.cultural.mourning}</div>
            </div>
          </div>
        </div>
      )}

      {/* Colores neutrales */}
      {showNeutralColors && colors.neutral && (
        <div className="mb-6">
          <h4 className="text-md font-semibold text-gray-800 mb-3">
            Colores Neutrales
          </h4>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {Object.entries(colors.neutral).map(([key, value]) => (
              <div
                key={key}
                className="bg-white rounded border border-gray-200 overflow-hidden cursor-pointer hover:shadow-sm transition-shadow"
                onClick={() => copyToClipboard(value)}
                title={`${key}: ${value}`}
              >
                <div
                  className="h-8 w-full"
                  style={{ backgroundColor: value }}
                />
                <div className="p-1 text-center">
                  <div className="text-xs font-medium text-gray-600">{key}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Información adicional */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-gray-800 mb-2">
          Información de Accesibilidad
        </h4>
        <div className="text-sm text-gray-600 space-y-1">
          <div>Contraste: {config.colorScheme.accessibility.contrast}</div>
          <div>Modo oscuro: {config.colorScheme.accessibility.darkMode ? 'Disponible' : 'No disponible'}</div>
        </div>
      </div>
    </div>
  );
};

export default ColorPalette;