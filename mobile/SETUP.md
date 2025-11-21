# Guía de Setup Rápido - ValveInventoryMobile

Esta guía te ayudará a configurar tu entorno de desarrollo rápidamente.

## 🚀 Setup Inicial (5 minutos)

### 1. Prerrequisitos Instalar

```bash
# Verificar versiones
node --version  # >= 18.0.0
npm --version   # >= 8.0.0
```

### 2. Instalar React Native CLI

```bash
npm install -g react-native-cli @react-native-community/cli
```

### 3. Configurar Android (Opcional)

```bash
# Instalar Android Studio
# Configurar SDK paths:
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/tools/bin
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

### 4. Configurar iOS (Solo macOS)

```bash
# Instalar Xcode desde App Store
# Instalar CocoaPods
sudo gem install cocoapods
```

### 5. Clonar y Configurar Proyecto

```bash
git clone <repository-url>
cd ValveInventoryMobile
npm install
cp .env.example .env
```

### 6. Configurar .env

```env
EXPO_PUBLIC_SUPABASE_URL=tu_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_clave_publica
SUPABASE_SERVICE_ROLE_KEY=tu_clave_servicio
```

## 📱 Ejecutar App

### Android
```bash
# En una terminal
npm start

# En otra terminal
npm run android
```

### iOS
```bash
# En una terminal
npm start

# En otra terminal
npm run ios
```

## 🛠️ Herramientas Recomendadas

### VS Code Extensions
```bash
# Instalar extensiones recomendadas
code --install-extension ms-vscode.vscode-typescript-next
code --install-extension esbenp.prettier-vscode
code --install-extension dbaeumer.vscode-eslint
code --install-extension ms-vscode.vscode-react-native
```

### Debug Tools
```bash
# React Native Debugger
brew install --cask react-native-debugger

# Flipper (Opcional)
brew install --cask flipper
```

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Tests en watch mode
npm run test:watch

# Tests con cobertura
npm run test:coverage
```

## 🔧 Comandos Útiles

```bash
# Limpiar proyecto
npm run clean

# Limpiar iOS específico
npm run clean:ios

# Limpiar Android específico
npm run clean:android

# Linting
npm run lint

# Formateo
npm run format

# Type check
npm run type-check
```

## 📱 Debug en Dispositivo Físico

### Android
```bash
adb devices  # Verificar conexión
npm run android
```

### iOS
```bash
# Configurar Apple Developer Account en Xcode
# Permitir unsigned apps en dispositivo
npm run ios
```

## 🚨 Problemas Comunes

### Metro Bundler Issues
```bash
# Reset cache
npm start -- --reset-cache

# Limpiar node_modules
rm -rf node_modules package-lock.json
npm install
```

### iOS Build Issues
```bash
cd ios && pod install
xcodebuild clean -workspace ValveInventoryMobile.xcworkspace
```

### Android Build Issues
```bash
cd android && ./gradlew clean
cd .. && npm run android
```

### Permisos de Node Modules
```bash
sudo npm install -g react-native-cli --unsafe-perm
```

## 📚 Recursos Adicionales

- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [React Navigation](https://reactnavigation.org/docs/getting-started)
- [Redux Toolkit](https://redux-toolkit.js.org/)
- [TypeScript in React Native](https://reactnative.dev/docs/typescript)

## 🎯 Próximos Pasos

1. ✅ Configurar proyecto completo
2. 🔗 Conectar con Supabase
3. 🎨 Personalizar tema
4. 📝 Revisar documentación completa en README.md
5. 🤝 Leer CONTRIBUTING.md para guidelines

## ❓ ¿Necesitas Ayuda?

- 📧 Email: soporte@valveinventory.com
- 💬 Issues: GitHub Issues
- 📖 Documentación: README.md completo

¡Listo para desarrollar! 🚀