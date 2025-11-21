# Contributing to ValveInventoryMobile

¡Gracias por tu interés en contribuir a ValveInventoryMobile! Esta guía te ayudará a comenzar.

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18
- npm >= 8
- React Native CLI
- Android Studio (para desarrollo Android)
- Xcode (para desarrollo iOS, solo macOS)

### Development Setup

1. **Fork el repositorio**
   ```bash
   git clone https://github.com/tu-usuario/ValveInventoryMobile.git
   cd ValveInventoryMobile
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   ```bash
   cp .env.example .env
   # Edita .env con tus credenciales
   ```

4. **Ejecutar la aplicación**
   ```bash
   npm start
   ```

## 📝 Code Style

### ESLint & Prettier

El proyecto usa ESLint y Prettier para mantener la consistencia del código:

```bash
# Verificar linting
npm run lint

# Corregir errores automáticamente
npm run lint:fix

# Formatear código
npm run format

# Verificar tipos
npm run type-check
```

### TypeScript Guidelines

- Usar TypeScript estricto
- Definir tipos para todas las props y variables
- Usar interfaces para objetos
- Evitar `any` siempre que sea posible

```typescript
// ✅ Good
interface ValveProps {
  id: string;
  name: string;
  status: ValveStatus;
}

// ❌ Bad
const Valve = (props: any) => { ... }
```

### React Native Guidelines

- Usar componentes funcionales con hooks
- Nombrar componentes con PascalCase
- Usar camelCase para props
- Definir defaultProps cuando sea necesario

```typescript
// ✅ Good
interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
}

const Button: React.FC<ButtonProps> = ({ 
  title, 
  onPress, 
  variant = 'primary' 
}) => {
  // ...
};
```

## 🏗️ Architecture Guidelines

### File Structure

```
src/
├── components/          # Componentes reutilizables
├── screens/            # Pantallas
├── navigation/         # Configuración de navegación
├── services/           # APIs y servicios
├── store/              # Redux store y slices
├── types/              # Tipos TypeScript
├── utils/              # Utilidades
├── hooks/              # Hooks personalizados
├── assets/             # Recursos estáticos
└── theme/              # Sistema de temas
```

### Redux Guidelines

- Usar Redux Toolkit
- Crear slices para cada dominio
- Usar async thunks para operaciones asíncronas
- Mantener la lógica de negocio en thunks, no en componentes

```typescript
// ✅ Good
export const fetchValves = createAsyncThunk(
  'valves/fetchValves',
  async (_, { rejectWithValue }) => {
    try {
      return await valveService.getAll();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ❌ Bad
const fetchValves = async () => {
  const valves = await fetch('/api/valves');
  dispatch({ type: 'FETCH_VALVES', payload: valves });
};
```

### Navigation Guidelines

- Usar TypeScript para tipado de parámetros
- Definir tipos en `src/types/navigation.ts`
- Usar stack navigation para flujos modales
- Usar tab navigation para navegación principal

```typescript
// ✅ Good
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  ValveDetails: { valveId: string };
};
```

## 🧪 Testing

### Testing Guidelines

- Escribir tests para lógica compleja
- Usar mocks para APIs y servicios
- Mantener tests independientes
- Usar describe() para agrupar tests relacionados

```typescript
// ✅ Good
describe('ValveService', () => {
  describe('getValveById', () => {
    it('should return valve when found', async () => {
      const valve = await valveService.getValveById('123');
      expect(valve).toBeDefined();
      expect(valve.id).toBe('123');
    });
  });
});
```

### Running Tests

```bash
# Ejecutar todos los tests
npm test

# Ejecutar tests en watch mode
npm run test:watch

# Ejecutar tests con cobertura
npm run test:coverage
```

## 🎨 Design Guidelines

### Theme System

- Usar el sistema de temas predefinido
- Definir colores en `src/theme/colors/`
- Usar spacing consistente
- Seguir las guías de Material Design

```typescript
// ✅ Good
import { Colors, Spacing } from '@/theme';

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    padding: Spacing.md,
  },
});
```

### Icons

- Usar react-native-vector-icons
- Mantener iconos consistentes
- Usar nombres descriptivos

```typescript
// ✅ Good
<Icon name="settings" size={24} color={Colors.primary} />
```

## 📱 Platform Guidelines

### Android

- Probar en diferentes tamaños de pantalla
- Considerar Material Design
- Manejar permisos correctamente
- Optimizar para diferentes versiones de Android

### iOS

- Seguir Human Interface Guidelines
- Usar SafeArea para iPhone X+
- Manejar permisos según las políticas de Apple
- Probar en dispositivos físicos

## 🚀 Pull Request Process

1. **Crear feature branch**
   ```bash
   git checkout -b feature/nueva-funcionalidad
   ```

2. **Implementar cambios siguiendo las guidelines**

3. **Escribir tests para nuevas funcionalidades**

4. **Ejecutar linting y tests**
   ```bash
   npm run lint
   npm test
   npm run type-check
   ```

5. **Crear pull request con descripción detallada**

### PR Template

```markdown
## 📋 Descripción
Descripción clara de los cambios realizados.

## 🧪 Testing
- [ ] Tests unitarios pasan
- [ ] Tests de integración pasan
- [ ] Probado en Android
- [ ] Probado en iOS

## 📱 Screenshots
Agregar screenshots si aplica.

## 🔍 Checklist
- [ ] Código sigue las guidelines
- [ ] Types están definidos
- [ ] Documentación actualizada
- [ ] Sin console.log en producción
```

## 🐛 Reporting Bugs

Al reportar bugs, incluir:

- Versión de React Native
- Plataforma (Android/iOS)
- Pasos para reproducir
- Resultado esperado vs actual
- Screenshots si aplica

```markdown
**Descripción del Bug**
Descripción clara del problema.

**Para Reproducir**
1. Ir a '...'
2. Clic en '...'
3. Scroll hasta '...'
4. Ver error

**Comportamiento Esperado**
Descripción de lo que esperabas que pasara.

**Screenshots**
Si aplica, agregar screenshots.

**Entorno:**
- React Native: [e.g. 0.72.7]
- Platform: [e.g. iOS, Android]
```

## 💡 Feature Requests

Para feature requests:

- Buscar si ya existe la funcionalidad
- Proporcionar casos de uso claros
- Considerar el impacto en performance
- Definir criterios de aceptación

## 📚 Resources

- [React Native Documentation](https://reactnative.dev/)
- [React Navigation](https://reactnavigation.org/)
- [Redux Toolkit](https://redux-toolkit.js.org/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## 📄 License

Al contribuir, confirmas que tus contribuciones serán licenciadas bajo la misma licencia MIT del proyecto.

¡Gracias por contribuir! 🎉