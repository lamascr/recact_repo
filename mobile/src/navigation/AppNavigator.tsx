import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Screen imports (will be created later)
import LoginScreen from '../screens/auth/LoginScreen';
import HomeScreen from '../screens/main/HomeScreen';
import ValvesScreen from '../screens/valves/ValvesScreen';
import ValveDetailsScreen from '../screens/valves/ValveDetailsScreen';
import AddValveScreen from '../screens/valves/AddValveScreen';
import InventoryScreen from '../screens/inventory/InventoryScreen';
import MaintenanceScreen from '../screens/maintenance/MaintenanceScreen';
import ReportsScreen from '../screens/reports/ReportsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import ScanCodeScreen from '../screens/scan/ScanCodeScreen';
import ARIdentificationScreen from '../screens/ar/ARIdentificationScreen';
import ARValveIdentifier from '../screens/ar/ARValveIdentifier';

// IoT Screen imports
import DeviceScanScreen from '../screens/iot/DeviceScanScreen';
import IoTMonitoringScreen from '../screens/iot/IoTMonitoringScreen';
import AlarmConfigurationScreen from '../screens/iot/AlarmConfigurationScreen';

import { RootStackParamList, TabParamList, ARStackParamList } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const Drawer = createDrawerNavigator();

// Tab Navigator
function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'Inventory':
              iconName = 'inventory';
              break;
            case 'Maintenance':
              iconName = 'build';
              break;
            case 'Reports':
              iconName = 'assessment';
              break;
            case 'Profile':
              iconName = 'person';
              break;
            default:
              iconName = 'circle';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        headerStyle: {
          backgroundColor: '#2563eb',
        },
        headerTintColor: '#ffffff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen 
        name="Inventory" 
        component={ValvesScreen}
        options={{ title: 'Inventario' }}
      />
      <Tab.Screen 
        name="Maintenance" 
        component={MaintenanceScreen}
        options={{ title: 'Mantenimiento' }}
      />
      <Tab.Screen 
        name="Reports" 
        component={ReportsScreen}
        options={{ title: 'Reportes' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: 'Perfil' }}
      />
    </Tab.Navigator>
  );
}

// Drawer Navigator
function DrawerNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        drawerActiveBackgroundColor: '#dbeafe',
        drawerActiveTintColor: '#2563eb',
        drawerInactiveTintColor: '#64748b',
        drawerStyle: {
          backgroundColor: '#ffffff',
          width: 280,
        },
        headerStyle: {
          backgroundColor: '#2563eb',
        },
        headerTintColor: '#ffffff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Drawer.Screen 
        name="Home" 
        component={HomeScreen}
        options={{ 
          title: 'Inicio',
          drawerIcon: ({ color }) => (
            <Icon name="home" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Valves" 
        component={ValvesScreen}
        options={{ 
          title: 'Válvulas',
          drawerIcon: ({ color }) => (
            <Icon name="settings" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Inventory" 
        component={InventoryScreen}
        options={{ 
          title: 'Inventario',
          drawerIcon: ({ color }) => (
            <Icon name="inventory" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Maintenance" 
        component={MaintenanceScreen}
        options={{ 
          title: 'Mantenimiento',
          drawerIcon: ({ color }) => (
            <Icon name="build" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Reports" 
        component={ReportsScreen}
        options={{ 
          title: 'Reportes',
          drawerIcon: ({ color }) => (
            <Icon name="assessment" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="ScanCode" 
        component={ScanCodeScreen}
        options={{ 
          title: 'Escanear Código',
          drawerIcon: ({ color }) => (
            <Icon name="qr-code-scanner" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="ARIdentification" 
        component={ARIdentificationScreen}
        options={{ 
          title: 'Identificación AR',
          drawerIcon: ({ color }) => (
            <Icon name="augmented-reality" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ 
          title: 'Configuración',
          drawerIcon: ({ color }) => (
            <Icon name="settings" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="IoTMonitoring" 
        component={IoTMonitoringScreen}
        options={{ 
          title: 'Monitoreo IoT',
          drawerIcon: ({ color }) => (
            <Icon name="sensors" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="DeviceScan" 
        component={DeviceScanScreen}
        options={{ 
          title: 'Escanear IoT',
          drawerIcon: ({ color }) => (
            <Icon name="bluetooth-searching" size={20} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="AlarmConfig" 
        component={AlarmConfigurationScreen}
        options={{ 
          title: 'Configurar Alarmas',
          drawerIcon: ({ color }) => (
            <Icon name="warning" size={20} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}

// Main App Navigator
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Auth"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#2563eb',
          },
          headerTintColor: '#ffffff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        {/* Auth Screens */}
        <Stack.Screen 
          name="Auth" 
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        
        {/* Main App Screens */}
        <Stack.Screen 
          name="Main" 
          component={DrawerNavigator}
          options={{ headerShown: false }}
        />
        
        {/* Valve Detail Screens */}
        <Stack.Screen 
          name="ValveDetails" 
          component={ValveDetailsScreen}
          options={{ 
            title: 'Detalles de Válvula',
            presentation: 'card',
          }}
        />
        
        <Stack.Screen 
          name="AddValve" 
          component={AddValveScreen}
          options={{ 
            title: 'Agregar Válvula',
            presentation: 'modal',
          }}
        />
        
        <Stack.Screen 
          name="EditValve" 
          component={AddValveScreen}
          options={{ 
            title: 'Editar Válvula',
            presentation: 'modal',
          }}
        />
        
        <Stack.Screen 
          name="MaintenanceDetails" 
          component={MaintenanceScreen}
          options={{ 
            title: 'Detalles de Mantenimiento',
            presentation: 'card',
          }}
        />
        
        <Stack.Screen 
          name="ScanCode" 
          component={ScanCodeScreen}
          options={{ 
            title: 'Escanear Código',
            presentation: 'fullScreenModal',
          }}
        />
        
        <Stack.Screen 
          name="ARIdentification" 
          component={ARIdentificationScreen}
          options={{ 
            title: 'Identificación AR',
            presentation: 'fullScreenModal',
          }}
        />
        
        <Stack.Screen 
          name="ARScanner" 
          component={ARValveIdentifier}
          options={{ 
            title: 'Escáner AR',
            presentation: 'fullScreenModal',
          }}
        />
        
        <Stack.Screen 
          name="ARValveDetails" 
          component={ARIdentificationScreen}
          options={{ 
            title: 'Detalles de Válvula AR',
            presentation: 'card',
          }}
        />
        
        <Stack.Screen 
          name="Reports" 
          component={ReportsScreen}
          options={{ 
            title: 'Reportes',
            presentation: 'card',
          }}
        />
        
        <Stack.Screen 
          name="Settings" 
          component={SettingsScreen}
          options={{ 
            title: 'Configuración',
            presentation: 'card',
          }}
        />
        
        {/* IoT Screens */}
        <Stack.Screen 
          name="IoTMonitoring" 
          component={IoTMonitoringScreen}
          options={{ 
            title: 'Monitoreo IoT',
            presentation: 'card',
          }}
        />
        
        <Stack.Screen 
          name="DeviceScan" 
          component={DeviceScanScreen}
          options={{ 
            title: 'Escanear Dispositivos IoT',
            presentation: 'card',
          }}
        />
        
        <Stack.Screen 
          name="AlarmConfig" 
          component={AlarmConfigurationScreen}
          options={{ 
            title: 'Configuración de Alarmas',
            presentation: 'card',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}