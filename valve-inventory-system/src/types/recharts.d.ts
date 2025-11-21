// Declaraciones de tipos para resolver problemas de compatibilidad con recharts
declare module 'recharts' {
  import { ComponentType, SVGProps } from 'react';

  export const ResponsiveContainer: ComponentType<any>;
  export const LineChart: ComponentType<any>;
  export const Line: ComponentType<any>;
  export const XAxis: ComponentType<any>;
  export const YAxis: ComponentType<any>;
  export const CartesianGrid: ComponentType<any>;
  export const Tooltip: ComponentType<any>;
  export const BarChart: ComponentType<any>;
  export const Bar: ComponentType<any>;
  export const PieChart: ComponentType<any>;
  export const Cell: ComponentType<any>;
  export const Pie: ComponentType<any>;
  export const AreaChart: ComponentType<any>;
  export const Area: ComponentType<any>;
  export const ScatterChart: ComponentType<any>;
  export const Scatter: ComponentType<any>;
  export const RadarChart: ComponentType<any>;
  export const PolarGrid: ComponentType<any>;
  export const PolarAngleAxis: ComponentType<any>;
  export const PolarRadiusAxis: ComponentType<any>;
  export const Radar: ComponentType<any>;
  export const FunnelChart: ComponentType<any>;
  export const Funnel: ComponentType<any>;
  export const LabelList: ComponentType<any>;
}