// Declaraciones de tipos personalizadas para Recharts
// Esto soluciona los problemas de compatibilidad entre Recharts y TypeScript estricto

declare module 'recharts' {
  import { ComponentType, ReactNode, SVGProps } from 'react';

  export interface ChartProps {
    data?: any[];
    width?: number;
    height?: number;
    children?: ReactNode;
    [key: string]: any;
  }

  export interface AxisProps {
    dataKey?: string;
    domain?: any[];
    type?: 'number' | 'category';
    allowDataOverflow?: boolean;
    allowDuplicatedCategory?: boolean;
    allowDecimals?: boolean;
    allowEvents?: boolean;
    allowMargin?: boolean;
    axisLine?: boolean | SVGProps<SVGLineElement>;
    tick?: boolean | ReactNode | ComponentType<any> | { fontSize?: number; [key: string]: any };
    tickFormatter?: (value: any, index: number) => string;
    tickLine?: boolean | SVGProps<SVGLineElement>;
    tickMargin?: number;
    tickSize?: number;
    interval?: number | 'preserveStart' | 'preserveEnd' | 'preserveStartEnd';
    angle?: number;
    textAnchor?: string;
    height?: number;
    fontSize?: number;
    hide?: boolean;
    [key: string]: any;
  }

  export interface TooltipProps {
    active?: boolean;
    coordinate?: { x: number; y: number };
    cursor?: boolean | SVGProps<SVGLineElement>;
    formatter?: (value: any, name: any, props: any) => [ReactNode, string];
    itemFormatter?: (value: any, name: any, props: any) => ReactNode;
    labelFormatter?: (label: any, payload: any[]) => ReactNode;
    payload?: any[];
    separator?: string;
    viewBox?: { x?: number; y?: number; width?: number; height?: number };
    content?: ComponentType<any>;
    itemStyle?: any;
    labelStyle?: any;
    cursorStyle?: any;
    [key: string]: any;
  }

  export interface CellProps {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    [key: string]: any;
  }

  export interface LegendProps {
    content?: ComponentType<any>;
    wrapperStyle?: any;
    chartWidth?: number;
    chartHeight?: number;
    iconSize?: number;
    iconType?: 'line' | 'plainline' | 'square' | 'rect' | 'circle' | 'cross' | 'diamond' | 'star' | 'triangle' | 'wye';
    layout?: 'horizontal' | 'vertical';
    align?: 'left' | 'center' | 'right';
    verticalAlign?: 'top' | 'middle' | 'bottom';
    payload?: any[];
    formatter?: (value: any, entry: any, index: number) => ReactNode;
    [key: string]: any;
  }

  export interface ResponsiveContainerProps {
    aspect?: number;
    width?: string | number;
    height?: string | number;
    minHeight?: number;
    maxHeight?: number;
    minWidth?: number;
    maxWidth?: number;
    children?: ReactNode;
    debounce?: number;
    [key: string]: any;
  }

  // Componentes de gráficos
  export const ResponsiveContainer: ComponentType<ResponsiveContainerProps>;
  export const LineChart: ComponentType<ChartProps>;
  export const AreaChart: ComponentType<ChartProps>;
  export const BarChart: ComponentType<ChartProps>;
  export const PieChart: ComponentType<ChartProps>;
  export const ComposedChart: ComponentType<ChartProps>;
  export const RadarChart: ComponentType<ChartProps>;
  export const ScatterChart: ComponentType<ChartProps>;
  export const FunnelChart: ComponentType<ChartProps>;
  export const Treemap: ComponentType<ChartProps>;

  // Componentes de ejes
  export const XAxis: ComponentType<AxisProps>;
  export const YAxis: ComponentType<AxisProps>;
  export const ZAxis: ComponentType<AxisProps>;

  // Componentes de elementos de gráficos
  export const Line: ComponentType<any>;
  export const Area: ComponentType<any>;
  export const Bar: ComponentType<any>;
  export const Pie: ComponentType<any>;
  export const Cell: ComponentType<CellProps>;
  export const Scatter: ComponentType<any>;
  export const Funnel: ComponentType<any>;
  export const FunnelCell: ComponentType<CellProps>;
  export const Radar: ComponentType<any>;
  export const RadarGrid: ComponentType<any>;
  export const TreeMap: ComponentType<any>;
  export const Brush: ComponentType<any>;

  // Componentes auxiliares
  export const CartesianGrid: ComponentType<any>;
  export const Legend: ComponentType<LegendProps>;
  export const Tooltip: ComponentType<TooltipProps>;
  export const ReferenceLine: ComponentType<any>;
  export const ReferenceArea: ComponentType<any>;
  export const ReferenceDot: ComponentType<any>;

  // Utilidades
  export const Label: ComponentType<any>;
  export const LabelList: ComponentType<any>;
  export const Customized: ComponentType<any>;
}