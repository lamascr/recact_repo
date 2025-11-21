"""
Dashboard Ejecutivo - Global Monitoring System
Panel principal con métricas en tiempo real, KPIs y alertas
"""

import React, { useState, useEffect, useCallback } from 'react';
import {
  Row,
  Col,
  Card,
  Statistic,
  Progress,
  Alert,
  Table,
  Timeline,
  Spin,
  Space,
  Tag,
  Typography,
  Divider,
  Badge,
  List,
  Avatar,
  Switch,
  Button,
  Drawer,
  Form,
  Select,
  DatePicker,
  Input,
  message
} from 'antd';
import {
  AreaChartOutlined,
  AlertOutlined,
  GlobalOutlined,
  ClockCircleOutlined,
  TeamOutlined,
  TrophyOutlined,
  ThunderboltOutlined,
  SafetyOutlined,
  RiseOutlined,
  FallOutlined
} from '@ant-design/icons';
import { AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const { Title, Text, Paragraph } = Typography;
const { RangePicker } = DatePicker;

interface DashboardState {
  loading: boolean;
  refreshInterval: number;
  selectedRegion: string;
  timeRange: string;
  realTimeMode: boolean;
}

interface ExecutiveMetrics {
  uptime: number;
  availability: number;
  responseTime: number;
  errorRate: number;
  throughput: number;
  satisfaction: number;
  revenue: number;
  incidents: number;
}

interface RegionalData {
  region: string;
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  latency: number;
  errorRate: number;
  throughput: number;
}

interface AlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  timestamp: string;
  region: string;
  service: string;
  acknowledged: boolean;
}

const DashboardEjecutivo: React.FC = () => {
  const [state, setState] = useState<DashboardState>({
    loading: false,
    refreshInterval: 30000,
    selectedRegion: 'global',
    timeRange: '1h',
    realTimeMode: true
  });

  const [metrics, setMetrics] = useState<ExecutiveMetrics>({
    uptime: 99.9,
    availability: 99.95,
    responseTime: 85,
    errorRate: 0.05,
    throughput: 950000,
    satisfaction: 4.8,
    revenue: 2450000,
    incidents: 2
  });

  const [regionalData, setRegionalData] = useState<RegionalData[]>([
    {
      region: 'US East',
      status: 'healthy',
      uptime: 99.97,
      latency: 78,
      errorRate: 0.02,
      throughput: 450000
    },
    {
      region: 'EU West',
      status: 'healthy',
      uptime: 99.95,
      latency: 92,
      errorRate: 0.04,
      throughput: 380000
    },
    {
      region: 'Asia Pacific',
      status: 'warning',
      uptime: 99.85,
      latency: 125,
      errorRate: 0.08,
      throughput: 280000
    }
  ]);

  const [activeAlerts, setActiveAlerts] = useState<AlertItem[]>([
    {
      id: '1',
      severity: 'warning',
      title: 'Latencia elevada en APAC',
      description: 'Latencia promedio aumentó 25% en región Asia Pacífico',
      timestamp: '2025-01-03T08:30:00Z',
      region: 'ap-southeast-1',
      service: 'web-api',
      acknowledged: false
    },
    {
      id: '2',
      severity: 'info',
      title: 'Mantenimiento programado completado',
      description: 'Actualización de base de datos completada exitosamente',
      timestamp: '2025-01-03T06:00:00Z',
      region: 'us-east-1',
      service: 'database',
      acknowledged: true
    }
  ]);

  const [trendData, setTrendData] = useState([
    { time: '00:00', uptime: 99.9, latency: 85, throughput: 900000, revenue: 2400000 },
    { time: '04:00', uptime: 99.8, latency: 90, throughput: 850000, revenue: 2350000 },
    { time: '08:00', uptime: 99.95, latency: 78, throughput: 920000, revenue: 2450000 },
    { time: '12:00', uptime: 99.92, latency: 82, throughput: 950000, revenue: 2480000 },
    { time: '16:00', uptime: 99.88, latency: 88, throughput: 880000, revenue: 2420000 },
    { time: '20:00', uptime: 99.93, latency: 80, throughput: 930000, revenue: 2470000 }
  ]);

  // Efectos para actualización en tiempo real
  useEffect(() => {
    if (state.realTimeMode) {
      const interval = setInterval(fetchRealTimeData, state.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [state.realTimeMode, state.refreshInterval]);

  const fetchRealTimeData = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      
      // Simular llamadas a APIs (en implementación real usarían endpoints reales)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Actualizar datos
      setMetrics(prev => ({
        ...prev,
        uptime: prev.uptime + (Math.random() - 0.5) * 0.1,
        responseTime: Math.max(50, prev.responseTime + (Math.random() - 0.5) * 10),
        throughput: prev.throughput + (Math.random() - 0.5) * 50000,
        revenue: prev.revenue + (Math.random() - 0.5) * 10000
      }));
      
      setState(prev => ({ ...prev, loading: false }));
    } catch (error) {
      console.error('Error fetching real-time data:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'success';
      case 'warning': return 'warning';
      case 'critical': return 'error';
      default: return 'default';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'error';
      case 'warning': return 'warning';
      case 'info': return 'processing';
      default: return 'default';
    }
  };

  const alertColumns = [
    {
      title: 'Severidad',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity: string) => (
        <Tag color={getSeverityColor(severity)}>
          {severity.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Alerta',
      dataIndex: 'title',
      key: 'title'
    },
    {
      title: 'Región',
      dataIndex: 'region',
      key: 'region',
      render: (region: string) => <Tag>{region}</Tag>
    },
    {
      title: 'Servicio',
      dataIndex: 'service',
      key: 'service'
    },
    {
      title: 'Tiempo',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (timestamp: string) => new Date(timestamp).toLocaleTimeString()
    },
    {
      title: 'Acciones',
      key: 'actions',
      render: (_: any, record: AlertItem) => (
        <Space>
          {!record.acknowledged && (
            <Button size="small" type="primary">
              Reconocer
            </Button>
          )}
          <Button size="small">
            Detalles
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: '24px', background: '#f5f5f5', minHeight: '100vh' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
        <Col>
          <Title level={2} style={{ margin: 0 }}>
            <GlobalOutlined /> Dashboard Ejecutivo - Global Monitoring
          </Title>
          <Text type="secondary">
            Sistema de observabilidad distribuida con ML y alertas inteligentes
          </Text>
        </Col>
        <Col>
          <Space size="large">
            <div>
              <Text strong>Modo tiempo real:</Text>
              <Switch
                checked={state.realTimeMode}
                onChange={(checked) => setState(prev => ({ ...prev, realTimeMode: checked }))}
                style={{ marginLeft: 8 }}
              />
            </div>
            <div>
              <Text strong>Región:</Text>
              <Select
                value={state.selectedRegion}
                onChange={(value) => setState(prev => ({ ...prev, selectedRegion: value }))}
                style={{ width: 150, marginLeft: 8 }}
              >
                <Select.Option value="global">Global</Select.Option>
                <Select.Option value="us-east-1">US East</Select.Option>
                <Select.Option value="eu-west-1">EU West</Select.Option>
                <Select.Option value="ap-southeast-1">Asia Pacific</Select.Option>
              </Select>
            </div>
            <Button
              type="primary"
              icon={<RiseOutlined />}
              onClick={fetchRealTimeData}
              loading={state.loading}
            >
              Actualizar
            </Button>
          </Space>
        </Col>
      </Row>

      {/* Métricas Ejecutivas Principales */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Uptime Global"
              value={metrics.uptime}
              precision={2}
              suffix="%"
              valueStyle={{ color: metrics.uptime > 99.9 ? '#3f8600' : '#cf1322' }}
              prefix={<TrophyOutlined />}
            />
            <Progress
              percent={metrics.uptime}
              showInfo={false}
              strokeColor={metrics.uptime > 99.9 ? '#3f8600' : '#cf1322'}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Latencia Promedio"
              value={metrics.responseTime}
              precision={0}
              suffix="ms"
              valueStyle={{ color: metrics.responseTime < 100 ? '#3f8600' : '#cf1322' }}
              prefix={<ThunderboltOutlined />}
            />
            <Text type="secondary">P95: 145ms | P99: 220ms</Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Throughput"
              value={metrics.throughput}
              precision={0}
              suffix="req/min"
              valueStyle={{ color: '#3f8600' }}
              prefix={<RiseOutlined />}
            />
            <Text type="secondary">Capacidad: 1,200,000 req/min</Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Ingresos (Última hora)"
              value={metrics.revenue}
              precision={0}
              prefix="$"
              valueStyle={{ color: '#3f8600' }}
              prefix={<RiseOutlined />}
            />
            <Text type="secondary">+12.5% vs hora anterior</Text>
          </Card>
        </Col>
      </Row>

      {/* Alertas Activas */}
      {activeAlerts.length > 0 && (
        <Card style={{ marginBottom: '24px' }} title={<><AlertOutlined /> Alertas Activas</>}>
          <List
            dataSource={activeAlerts}
            renderItem={(alert) => (
              <List.Item>
                <List.Item.Meta
                  avatar={<Badge status={getStatusColor(alert.severity)} />}
                  title={<Text strong>{alert.title}</Text>}
                  description={
                    <Space direction="vertical" size="small">
                      <Text>{alert.description}</Text>
                      <Space>
                        <Tag>{alert.region}</Tag>
                        <Tag>{alert.service}</Tag>
                        <Text type="secondary">
                          {new Date(alert.timestamp).toLocaleString()}
                        </Text>
                      </Space>
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      )}

      <Row gutter={[16, 16]}>
        {/* Gráficos de Tendencias */}
        <Col xs={24} lg={16}>
          <Card title="Tendencia de Métricas Clave" style={{ marginBottom: '16px' }}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="uptime"
                  stackId="1"
                  stroke="#8884d8"
                  fill="#8884d8"
                  fillOpacity={0.6}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="latency"
                  stroke="#82ca9d"
                  strokeWidth={2}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="throughput"
                  stroke="#ffc658"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Estado Regional */}
        <Col xs={24} lg={8}>
          <Card title="Estado Regional" style={{ marginBottom: '16px' }}>
            <List
              dataSource={regionalData}
              renderItem={(region) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Badge status={getStatusColor(region.status)} />}
                    title={
                      <Space>
                        <Text strong>{region.region}</Text>
                        <Tag color={getStatusColor(region.status)}>
                          {region.status.toUpperCase()}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Row gutter={16}>
                        <Col span={12}>
                          <Statistic
                            title="Uptime"
                            value={region.uptime}
                            precision={2}
                            suffix="%"
                            valueStyle={{ fontSize: '14px' }}
                          />
                        </Col>
                        <Col span={12}>
                          <Statistic
                            title="Latencia"
                            value={region.latency}
                            precision={0}
                            suffix="ms"
                            valueStyle={{ fontSize: '14px' }}
                          />
                        </Col>
                      </Row>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* Distribución de Carga */}
        <Col xs={24} lg={12}>
          <Card title="Distribución de Carga por Región">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={regionalData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ region, throughput }) => `${region}: ${(throughput/1000).toFixed(0)}K`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="throughput"
                >
                  {regionalData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#0088FE', '#00C49F', '#FFBB28'][index % 3]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Tabla de Alertas Detallada */}
        <Col xs={24} lg={12}>
          <Card title="Gestión de Alertas" extra={<Button size="small">Ver Todas</Button>}>
            <Table
              dataSource={activeAlerts}
              columns={alertColumns}
              size="small"
              pagination={false}
              rowKey="id"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardEjecutivo;