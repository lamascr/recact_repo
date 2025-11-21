import React from 'react';
import { 
  TouchableOpacity, 
  Text, 
  StyleSheet, 
  ActivityIndicator, 
  View,
  TextInput,
  TextInputProps,
  ViewStyle,
  TextStyle,
} from 'react-native';

// =================== BOTÓN PERSONALIZADO ===================

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}: ButtonProps) {
  const buttonStyle = [
    styles.button,
    styles[variant],
    styles[`${size}Size`],
    disabled && styles.disabled,
    style,
  ];

  const textStyles = [
    styles.text,
    styles[`${variant}Text`],
    styles[`${size}Text`],
    disabled && styles.disabledText,
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      <View style={styles.contentContainer}>
        {loading && <ActivityIndicator size="small" color={getTextColor(variant)} />}
        {!loading && icon && <View style={styles.iconContainer}>{icon}</View>}
        <Text style={textStyles}>{title}</Text>
      </View>
    </TouchableOpacity>
  );
}

function getTextColor(variant: string): string {
  switch (variant) {
    case 'primary': return '#ffffff';
    case 'secondary': return '#ffffff';
    case 'outline': return '#007AFF';
    case 'danger': return '#ffffff';
    default: return '#ffffff';
  }
}

// =================== INPUT PERSONALIZADO ===================

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  style?: ViewStyle;
  inputStyle?: TextStyle;
}

export function Input({
  label,
  error,
  style,
  inputStyle,
  ...props
}: InputProps) {
  return (
    <View style={[styles.inputContainer, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          error && styles.inputError,
          inputStyle,
        ]}
        placeholderTextColor="#999"
        {...props}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

// =================== TARJETA ===================

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: boolean;
}

export function Card({ children, style, padding = true }: CardProps) {
  return (
    <View style={[
      styles.card,
      padding && styles.cardPadding,
      style,
    ]}>
      {children}
    </View>
  );
}

// =================== INDICADOR DE ESTADO ===================

interface StatusIndicatorProps {
  status: 'online' | 'offline' | 'syncing' | 'error';
  text?: string;
  size?: 'small' | 'medium';
}

export function StatusIndicator({ status, text, size = 'small' }: StatusIndicatorProps) {
  const statusConfig = {
    online: { color: '#34C759', text: 'En línea', dot: '🟢' },
    offline: { color: '#FF9500', text: 'Sin conexión', dot: '🟠' },
    syncing: { color: '#007AFF', text: 'Sincronizando...', dot: '🔄' },
    error: { color: '#FF3B30', text: 'Error', dot: '🔴' },
  };

  const config = statusConfig[status];

  return (
    <View style={[styles.statusIndicator, styles[`${size}Indicator`]]}>
      <Text style={styles.statusDot}>{config.dot}</Text>
      <Text style={[styles.statusText, { color: config.color }]}>
        {text || config.text}
      </Text>
    </View>
  );
}

// =================== INDICADOR DE SINCRONIZACIÓN ===================

interface SyncIndicatorProps {
  pendingChanges: number;
  isSyncing: boolean;
  lastSyncTime?: string;
}

export function SyncIndicator({ pendingChanges, isSyncing, lastSyncTime }: SyncIndicatorProps) {
  const formatTime = (time: string) => {
    const date = new Date(time);
    return date.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <View style={styles.syncIndicator}>
      <View style={styles.syncInfo}>
        <Text style={styles.syncText}>
          Cambios pendientes: {pendingChanges}
        </Text>
        {lastSyncTime && (
          <Text style={styles.syncSubtext}>
            Última sync: {formatTime(lastSyncTime)}
          </Text>
        )}
      </View>
      
      {isSyncing && (
        <View style={styles.syncLoader}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.syncText}>Sincronizando...</Text>
        </View>
      )}
      
      {pendingChanges > 0 && !isSyncing && (
        <Text style={styles.syncText}>☁️</Text>
      )}
      
      {pendingChanges === 0 && !isSyncing && (
        <Text style={styles.syncText}>✅</Text>
      )}
    </View>
  );
}

// =================== CABECERA DE PANTALLA ===================

interface HeaderProps {
  title: string;
  subtitle?: string;
  leftComponent?: React.ReactNode;
  rightComponent?: React.ReactNode;
  backgroundColor?: string;
}

export function Header({ 
  title, 
  subtitle, 
  leftComponent, 
  rightComponent,
  backgroundColor = '#007AFF' 
}: HeaderProps) {
  return (
    <View style={[styles.header, { backgroundColor }]}>
      <View style={styles.headerContent}>
        <View style={styles.headerLeft}>
          {leftComponent}
        </View>
        
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{title}</Text>
          {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
        </View>
        
        <View style={styles.headerRight}>
          {rightComponent}
        </View>
      </View>
    </View>
  );
}

// =================== LISTA CON REFRESH ===================

interface RefreshableListProps {
  data: any[];
  renderItem: ({ item, index }: { item: any; index: number }) => React.ReactNode;
  keyExtractor: (item: any, index: number) => string;
  onRefresh: () => void;
  refreshing: boolean;
  loading?: boolean;
  emptyMessage?: string;
  style?: ViewStyle;
}

export function RefreshableList({
  data,
  renderItem,
  keyExtractor,
  onRefresh,
  refreshing,
  loading = false,
  emptyMessage = 'No hay datos disponibles',
  style,
}: RefreshableListProps) {
  if (loading) {
    return (
      <View style={[styles.centered, style]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={style}>
      {data.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>{emptyMessage}</Text>
        </View>
      ) : (
        data.map((item, index) => (
          <View key={keyExtractor(item, index)}>
            {renderItem({ item, index })}
          </View>
        ))
      )}
    </View>
  );
}

// =================== ESTILOS ===================

const styles = StyleSheet.create({
  // Botón
  button: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primary: {
    backgroundColor: '#007AFF',
  },
  secondary: {
    backgroundColor: '#5856D6',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  danger: {
    backgroundColor: '#FF3B30',
  },
  disabled: {
    backgroundColor: '#D1D1D6',
  },
  smallSize: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  mediumSize: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  largeSize: {
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryText: {
    color: '#ffffff',
  },
  secondaryText: {
    color: '#ffffff',
  },
  outlineText: {
    color: '#007AFF',
  },
  dangerText: {
    color: '#ffffff',
  },
  disabledText: {
    color: '#8E8E93',
  },
  smallText: {
    fontSize: 14,
  },
  mediumText: {
    fontSize: 16,
  },
  largeText: {
    fontSize: 18,
  },

  // Input
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D1D6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#000000',
  },
  inputError: {
    borderColor: '#FF3B30',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    marginTop: 4,
  },

  // Tarjeta
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardPadding: {
    padding: 16,
  },

  // Indicador de estado
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  smallIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  mediumIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusDot: {
    fontSize: 12,
    marginRight: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Indicador de sincronización
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  syncInfo: {
    flex: 1,
  },
  syncText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000000',
  },
  syncSubtext: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  syncLoader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Cabecera
  header: {
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    width: 40,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerRight: {
    width: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E0E0E0',
    textAlign: 'center',
    marginTop: 2,
  },

  // Utilidades
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
  },
});

export default {
  Button,
  Input,
  Card,
  StatusIndicator,
  SyncIndicator,
  Header,
  RefreshableList,
};