import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Valve, ValveSpecifications } from '../../types';

const { width: screenWidth } = Dimensions.get('window');

interface ValveOverlayProps {
  valve: Valve;
  isVisible: boolean;
  position?: { x: number; y: number };
  onClose?: () => void;
  onShowDetails?: () => void;
  onEdit?: () => void;
  onMarkMaintenance?: () => void;
}

interface OverlayElement {
  id: string;
  type: 'info' | 'warning' | 'maintenance' | 'specs';
  title: string;
  value: string;
  icon: string;
  color: string;
  severity?: 'low' | 'medium' | 'high';
}

const ValveOverlay: React.FC<ValveOverlayProps> = ({
  valve,
  isVisible,
  position = { x: screenWidth * 0.2, y: screenHeight * 0.3 },
  onClose,
  onShowDetails,
  onEdit,
  onMarkMaintenance,
}) => {
  const [animatedValue] = useState(new Animated.Value(0));
  const [currentPage, setCurrentPage] = useState(0);
  const [overlayElements, setOverlayElements] = useState<OverlayElement[]>([]);

  useEffect(() => {
    if (isVisible) {
      Animated.spring(animatedValue, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
      generateOverlayElements();
    } else {
      Animated.spring(animatedValue, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    }
  }, [isVisible, valve]);

  const generateOverlayElements = () => {
    const elements: OverlayElement[] = [];

    // Información básica
    elements.push({
      id: 'name',
      type: 'info',
      title: 'Nombre',
      value: valve.name,
      icon: 'engine',
      color: '#2563eb',
    });

    elements.push({
      id: 'type',
      type: 'info',
      type: 'info',
      title: 'Tipo',
      value: valve.type,
      icon: 'settings',
      color: '#10b981',
    });

    elements.push({
      id: 'code',
      type: 'info',
      title: 'Código',
      value: valve.code,
      icon: 'qrcode',
      color: '#6b7280',
    });

    // Especificaciones técnicas
    if (valve.specifications) {
      const specs = valve.specifications as ValveSpecifications;
      
      if (specifications.material) {
        elements.push({
          id: 'material',
          type: 'info',
          title: 'Material',
          value: specifications.material,
          icon: 'metal',
          color: '#f59e0b',
        });
      }

      if (specifications.diameter) {
        elements.push({
          id: 'diameter',
          type: 'info',
          title: 'Diámetro',
          value: `${specifications.diameter}mm`,
          icon: 'ruler',
          color: '#8b5cf6',
        });
      }

      if (specifications.pressure_rating) {
        elements.push({
          id: 'pressure',
          type: 'warning',
          title: 'Presión',
          value: `${specifications.pressure_rating} bar`,
          icon: 'gauge',
          color: '#dc2626',
          severity: specifications.pressure_rating > 16 ? 'high' : 'low',
        });
      }

      if (specifications.temperature_range) {
        elements.push({
          id: 'temperature',
          type: 'info',
          title: 'Temperatura',
          value: specifications.temperature_range,
          icon: 'thermometer',
          color: '#ef4444',
        });
      }

      if (specifications.flow_coefficient) {
        elements.push({
          id: 'flow',
          type: 'info',
          title: 'Coeficiente',
          value: `Cv ${specifications.flow_coefficient}`,
          icon: 'pipe',
          color: '#059669',
        });
      }
    }

    // Estado y mantenimiento
    if (valve.status) {
      const statusColor = valve.status === 'active' ? '#10b981' : 
                         valve.status === 'maintenance' ? '#f59e0b' : '#dc2626';
      
      elements.push({
        id: 'status',
        type: valve.status === 'active' ? 'info' : 'warning',
        title: 'Estado',
        value: valve.status,
        icon: valve.status === 'active' ? 'check-circle' : 'alert-circle',
        color: statusColor,
        severity: valve.status === 'active' ? 'low' : 'medium',
      });
    }

    // Fechas de mantenimiento
    if (valve.next_maintenance_date) {
      const daysUntilMaintenance = Math.ceil(
        (new Date(valve.next_maintenance_date).getTime() - new Date().getTime()) / 
        (1000 * 60 * 60 * 24)
      );

      if (daysUntilMaintenance <= 0) {
        elements.push({
          id: 'overdue',
          type: 'warning',
          title: 'Mantenimiento',
          value: `Vencido por ${Math.abs(daysUntilMaintenance)} días`,
          icon: 'calendar-alert',
          color: '#dc2626',
          severity: 'high',
        });
      } else if (daysUntilMaintenance <= 7) {
        elements.push({
          id: 'due_soon',
          type: 'warning',
          title: 'Mantenimiento',
          value: `En ${daysUntilMaintenance} días`,
          icon: 'calendar-clock',
          color: '#f59e0b',
          severity: 'medium',
        });
      }
    }

    // Ubicación
    if (valve.location) {
      const location = valve.location as any;
      const locationText = location.building ? `${location.building} - ${location.floor || ''}` : 'Ubicación no definida';
      
      elements.push({
        id: 'location',
        type: 'info',
        title: 'Ubicación',
        value: locationText,
        icon: 'map-marker',
        color: '#3b82f6',
      });
    }

    setOverlayElements(elements);
  };

  const getSeverityColor = (severity?: 'low' | 'medium' | 'high') => {
    switch (severity) {
      case 'high': return '#dc2626';
      case 'medium': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const getElementIcon = (icon: string, color: string) => {
    return (
      <MaterialCommunityIcons
        name={icon as any}
        size={20}
        color={color}
      />
    );
  };

  const renderOverlayElement = (element: OverlayElement) => {
    return (
      <View
        key={element.id}
        style={[
          styles.overlayElement,
          {
            borderLeftColor: element.severity 
              ? getSeverityColor(element.severity)
              : element.color
          }
        ]}
      >
        <View style={styles.elementIcon}>
          {getElementIcon(element.icon, element.color)}
        </View>
        <View style={styles.elementContent}>
          <Text style={styles.elementTitle}>{element.title}</Text>
          <Text style={styles.elementValue}>{element.value}</Text>
        </View>
        {element.severity === 'high' && (
          <View style={styles.alertIndicator}>
            <MaterialCommunityIcons name="alert" size={16} color="#dc2626" />
          </View>
        )}
      </View>
    );
  };

  const renderPageIndicator = () => {
    const totalPages = Math.ceil(overlayElements.length / 4);
    
    return (
      <View style={styles.pageIndicator}>
        {Array.from({ length: totalPages }).map((_, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.pageDot,
              currentPage === index && styles.pageDotActive
            ]}
            onPress={() => setCurrentPage(index)}
          />
        ))}
      </View>
    );
  };

  if (!isVisible) return null;

  const translateY = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [100, 0],
  });

  const scale = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  const opacity = animatedValue;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          left: position.x,
          top: position.y,
          transform: [{ translateY }, { scale }],
          opacity,
        },
      ]}
    >
      <View style={styles.arrow} />
      
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.valveIndicator}>
            <MaterialCommunityIcons name="pipe" size={24} color="#2563eb" />
          </View>
          <View style={styles.valveInfo}>
            <Text style={styles.valveName}>{valve.name}</Text>
            <Text style={styles.valveCode}>{valve.code}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialCommunityIcons name="close" size={20} color="#6b7280" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {overlayElements
            .slice(currentPage * 4, (currentPage + 1) * 4)
            .map(renderOverlayElement)
          }
        </ScrollView>

        {renderPageIndicator()}

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.detailsButton]}
            onPress={onShowDetails}
          >
            <MaterialCommunityIcons name="information" size={16} color="#fff" />
            <Text style={styles.actionButtonText}>Detalles</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={onEdit}
          >
            <MaterialCommunityIcons name="pencil" size={16} color="#fff" />
            <Text style={styles.actionButtonText}>Editar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.maintenanceButton]}
            onPress={onMarkMaintenance}
          >
            <MaterialCommunityIcons name="wrench" size={16} color="#fff" />
            <Text style={styles.actionButtonText}>Mantenimiento</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: screenWidth * 0.8,
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 1000,
  },
  arrow: {
    position: 'absolute',
    top: -8,
    left: 20,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#fff',
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  valveIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  valveInfo: {
    flex: 1,
  },
  valveName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 2,
  },
  valveCode: {
    fontSize: 14,
    color: '#6b7280',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    maxHeight: 200,
  },
  scrollContent: {
    paddingVertical: 8,
  },
  overlayElement: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 4,
    borderRadius: 8,
    backgroundColor: '#f9fafb',
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  elementIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  elementContent: {
    flex: 1,
  },
  elementTitle: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  elementValue: {
    fontSize: 14,
    color: '#1f2937',
    fontWeight: 'bold',
    marginTop: 1,
  },
  alertIndicator: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 12,
  },
  pageDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#d1d5db',
    marginHorizontal: 2,
  },
  pageDotActive: {
    backgroundColor: '#2563eb',
    width: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginHorizontal: 2,
  },
  detailsButton: {
    backgroundColor: '#2563eb',
  },
  editButton: {
    backgroundColor: '#10b981',
  },
  maintenanceButton: {
    backgroundColor: '#f59e0b',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },
});

export default ValveOverlay;