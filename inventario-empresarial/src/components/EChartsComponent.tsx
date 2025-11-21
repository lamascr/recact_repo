import { useEffect, useRef, useState, useCallback } from 'react';
import * as echarts from 'echarts';
import { Loader2 } from 'lucide-react';

interface EChartsProps {
  option: any;
  style?: React.CSSProperties;
  loading?: boolean;
  error?: string;
  theme?: 'corporate' | 'dark' | 'light';
  interactive?: boolean;
  onChartReady?: (chart: echarts.ECharts) => void;
  onEvents?: { [eventName: string]: (params: any) => void };
}

// Tema corporativo moderno para ECharts
const getCorporateTheme = (isDark: boolean) => ({
  color: [
    '#4f46e5', // Primary blue
    '#10b981', // Success green
    '#f59e0b', // Warning orange
    '#ef4444', // Error red
    '#8b5cf6', // Purple
    '#06b6d4', // Cyan
    '#84cc16', // Lime
    '#f97316', // Orange
    '#6366f1', // Indigo
    '#ec4899', // Pink
  ],
  backgroundColor: 'transparent',
  textStyle: {
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: 12,
    color: isDark ? '#f1f5f9' : '#1e293b',
  },
  title: {
    textStyle: {
      color: isDark ? '#f1f5f9' : '#1e293b',
      fontSize: 16,
      fontWeight: 600,
    },
    subtextStyle: {
      color: isDark ? '#94a3b8' : '#64748b',
      fontSize: 12,
    },
  },
  legend: {
    textStyle: {
      color: isDark ? '#cbd5e1' : '#475569',
      fontSize: 13,
    },
  },
  tooltip: {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderColor: isDark ? '#334155' : '#e2e8f0',
    borderWidth: 1,
    textStyle: {
      color: isDark ? '#f1f5f9' : '#1e293b',
      fontSize: 13,
    },
    shadowBlur: 8,
    shadowColor: 'rgba(0, 0, 0, 0.1)',
  },
  grid: {
    borderColor: isDark ? '#334155' : '#e2e8f0',
  },
  categoryAxis: {
    axisLine: {
      lineStyle: {
        color: isDark ? '#475569' : '#94a3b8',
      },
    },
    axisTick: {
      lineStyle: {
        color: isDark ? '#475569' : '#94a3b8',
      },
    },
    axisLabel: {
      color: isDark ? '#94a3b8' : '#64748b',
      fontSize: 12,
    },
    splitLine: {
      lineStyle: {
        color: isDark ? '#1e293b' : '#f1f5f9',
      },
    },
    splitArea: {
      areaStyle: {
        color: isDark ? ['rgba(255,255,255,0.02)', 'rgba(255,255,255,0.05)'] : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.05)'],
      },
    },
  },
  valueAxis: {
    axisLine: {
      lineStyle: {
        color: isDark ? '#475569' : '#94a3b8',
      },
    },
    axisTick: {
      lineStyle: {
        color: isDark ? '#475569' : '#94a3b8',
      },
    },
    axisLabel: {
      color: isDark ? '#94a3b8' : '#64748b',
      fontSize: 12,
    },
    splitLine: {
      lineStyle: {
        color: isDark ? '#1e293b' : '#f1f5f9',
      },
    },
    splitArea: {
      areaStyle: {
        color: isDark ? ['rgba(255,255,255,0.02)', 'rgba(255,255,255,0.05)'] : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.05)'],
      },
    },
  },
});

// Configuraciones predefinidas para diferentes tipos de gráficos
const getDefaultOptions = (type: string, data: any, theme: any) => {
  const baseAnimation = {
    animationDuration: 1000,
    animationEasing: 'cubicOut',
  };

  switch (type) {
    case 'inventory-trends':
      return {
        ...baseAnimation,
        title: {
          text: 'Tendencias de Inventario',
          left: 'center',
          top: 20,
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross',
            label: {
              backgroundColor: '#6a7985',
            },
          },
        },
        legend: {
          data: ['Entradas', 'Salidas', 'Stock Actual'],
          top: 60,
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: 100,
          containLabel: true,
        },
        xAxis: [
          {
            type: 'category',
            boundaryGap: false,
            data: data?.dates || ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
            axisLabel: {
              rotate: 0,
            },
          },
        ],
        yAxis: [
          {
            type: 'value',
            name: 'Cantidad',
            axisLabel: {
              formatter: '{value}',
            },
          },
        ],
        series: [
          {
            name: 'Entradas',
            type: 'line',
            stack: 'Total',
            smooth: true,
            lineStyle: {
              width: 3,
            },
            showSymbol: false,
            areaStyle: {
              opacity: 0.3,
            },
            emphasis: {
              focus: 'series',
            },
            data: data?.entries || [150, 230, 224, 218],
          },
          {
            name: 'Salidas',
            type: 'line',
            stack: 'Total',
            smooth: true,
            lineStyle: {
              width: 3,
            },
            showSymbol: false,
            areaStyle: {
              opacity: 0.3,
            },
            emphasis: {
              focus: 'series',
            },
            data: data?.exits || [120, 182, 191, 234],
          },
          {
            name: 'Stock Actual',
            type: 'line',
            smooth: true,
            lineStyle: {
              width: 3,
            },
            showSymbol: true,
            symbolSize: 8,
            emphasis: {
              focus: 'series',
            },
            data: data?.current || [300, 350, 280, 320],
          },
        ],
      };

    case 'product-categories':
      return {
        ...baseAnimation,
        title: {
          text: 'Distribución por Categorías',
          left: 'center',
          top: 20,
        },
        tooltip: {
          trigger: 'item',
          formatter: '{a} <br/>{b}: {c} ({d}%)',
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          top: 'middle',
        },
        series: [
          {
            name: 'Productos',
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 10,
              borderColor: '#fff',
              borderWidth: 2,
            },
            label: {
              show: false,
              position: 'center',
            },
            emphasis: {
              label: {
                show: true,
                fontSize: '18',
                fontWeight: 'bold',
              },
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)',
              },
            },
            labelLine: {
              show: false,
            },
            data: data?.categories || [
              { value: 1048, name: 'Válvulas Hidráulicas' },
              { value: 735, name: 'Componentes' },
              { value: 580, name: 'Accesorios' },
              { value: 484, name: 'Herramientas' },
              { value: 300, name: 'Otros' },
            ],
          },
        ],
      };

    case 'stock-levels':
      return {
        ...baseAnimation,
        title: {
          text: 'Niveles de Stock por Producto',
          left: 'center',
          top: 20,
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow',
          },
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: 100,
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: data?.products || ['Válvula A', 'Válvula B', 'Válvula C', 'Componente X', 'Componente Y'],
          axisLabel: {
            rotate: 45,
          },
        },
        yAxis: {
          type: 'value',
          name: 'Cantidad',
        },
        series: [
          {
            name: 'Stock Actual',
            type: 'bar',
            data: data?.current || [120, 200, 150, 80, 70],
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: '#4f46e5' },
                  { offset: 1, color: '#6366f1' },
                ],
              },
              borderRadius: [4, 4, 0, 0],
            },
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowColor: 'rgba(79, 70, 229, 0.3)',
              },
            },
          },
          {
            name: 'Stock Mínimo',
            type: 'bar',
            data: data?.minimum || [50, 100, 80, 40, 30],
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: '#ef4444' },
                  { offset: 1, color: '#f87171' },
                ],
              },
              borderRadius: [4, 4, 0, 0],
            },
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowColor: 'rgba(239, 68, 68, 0.3)',
              },
            },
          },
        ],
      };

    case 'performance-metrics':
      return {
        ...baseAnimation,
        title: {
          text: 'Métricas de Rendimiento',
          left: 'center',
          top: 20,
        },
        tooltip: {
          trigger: 'item',
        },
        radar: {
          indicator: data?.indicators || [
            { name: 'Ventas', max: 100 },
            { name: 'Calidad', max: 100 },
            { name: 'Eficiencia', max: 100 },
            { name: 'Satisfacción', max: 100 },
            { name: 'Innovación', max: 100 },
          ],
          center: ['50%', '60%'],
          radius: '70%',
        },
        series: [
          {
            name: 'Métricas',
            type: 'radar',
            data: [
              {
                value: data?.values || [80, 90, 85, 95, 88],
                name: 'Actual',
                areaStyle: {
                  opacity: 0.3,
                },
                lineStyle: {
                  width: 3,
                },
              },
            ],
          },
        ],
      };

    default:
      return {
        ...baseAnimation,
        ...data,
      };
  }
};

export function EChartsComponent({ 
  option, 
  style, 
  loading = false, 
  error, 
  theme = 'corporate',
  interactive = true,
  onChartReady,
  onEvents = {}
}: EChartsProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Detectar tema oscuro
  useEffect(() => {
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(darkQuery.matches);

    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches);
    darkQuery.addEventListener('change', handler);

    return () => darkQuery.removeEventListener('change', handler);
  }, []);

  // Inicializar gráfico
  useEffect(() => {
    if (chartRef.current && !isInitialized) {
      chartInstance.current = echarts.init(chartRef.current, null, {
        renderer: 'canvas',
        useDirtyRect: true,
      });

      // Aplicar tema corporativo
      if (theme === 'corporate') {
        chartInstance.current.setTheme(getCorporateTheme(isDark));
      }

      // Configurar interactividad
      if (interactive) {
        chartInstance.current.setOption({
          animationDuration: 1000,
          animationEasing: 'cubicOut',
          animationDelay: (idx: number) => idx * 100,
        });
      }

      setIsInitialized(true);
      if (onChartReady) {
        onChartReady(chartInstance.current);
      }
    }

    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
        setIsInitialized(false);
      }
    };
  }, [isDark, theme, interactive, onChartReady, isInitialized]);

  // Actualizar opciones del gráfico
  useEffect(() => {
    if (chartInstance.current && option && !loading) {
      try {
        chartInstance.current.setOption(option, true);
      } catch (err) {
        console.error('Error updating chart options:', err);
      }
    }
  }, [option, loading]);

  // Manejar eventos del gráfico
  useEffect(() => {
    if (chartInstance.current && onEvents) {
      Object.entries(onEvents).forEach(([eventName, handler]) => {
        chartInstance.current!.on(eventName, handler);
      });

      return () => {
        Object.entries(onEvents).forEach(([eventName, handler]) => {
          chartInstance.current!.off(eventName, handler);
        });
      };
    }
  }, [onEvents]);

  // Manejar redimensionamiento
  useEffect(() => {
    const handleResize = useCallback(() => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    }, []);

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Estado de carga
  if (loading) {
    return (
      <div 
        className="flex items-center justify-center bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700"
        style={style}
      >
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto mb-2" />
          <p className="text-sm text-gray-600 dark:text-gray-400">Cargando gráfico...</p>
        </div>
      </div>
    );
  }

  // Estado de error
  if (error) {
    return (
      <div 
        className="flex items-center justify-center bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800"
        style={style}
      >
        <div className="text-center">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
            <span className="text-red-600 dark:text-red-400 text-xl">⚠</span>
          </div>
          <p className="text-sm text-red-600 dark:text-red-400 font-medium">Error al cargar el gráfico</p>
          <p className="text-xs text-red-500 dark:text-red-500 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div 
        ref={chartRef} 
        style={style} 
        className="rounded-xl overflow-hidden bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg"
      />
      
      {/* Controles de interacción */}
      {interactive && (
        <div className="absolute top-4 right-4 flex gap-2">
          <button
            onClick={() => chartInstance.current?.dispatchAction({ type: 'restore' })}
            className="px-3 py-1 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-800 transition-colors duration-200"
          >
            Reset
          </button>
          <button
            onClick={() => chartInstance.current?.dispatchAction({ type: 'dataZoom', start: 0, end: 100 })}
            className="px-3 py-1 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border border-gray-200 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-800 transition-colors duration-200"
          >
            Zoom
          </button>
        </div>
      )}
    </div>
  );
}

// Componente para crear gráficos predefinidos fácilmente
export function ModernChart({ 
  type, 
  data, 
  style,
  height = 400,
  ...props 
}: {
  type: 'inventory-trends' | 'product-categories' | 'stock-levels' | 'performance-metrics';
  data?: any;
  style?: React.CSSProperties;
  height?: number;
}) {
  const defaultOptions = getDefaultOptions(type, data, getCorporateTheme(false));
  
  return (
    <EChartsComponent
      option={defaultOptions}
      style={{ height, ...style }}
      theme="corporate"
      interactive={true}
      {...props}
    />
  );
}
