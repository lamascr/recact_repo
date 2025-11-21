import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { Colors, Typography, Spacing } from '../../theme';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { login, selectAuthLoading, selectAuthError, clearError } from '../../store/slices/authSlice';
import { LoginForm } from '../../types';

const LoginScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  
  const isLoading = useAppSelector(selectAuthLoading);
  const error = useAppSelector(selectAuthError);

  const [formData, setFormData] = useState<LoginForm>({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [errors, setErrors] = useState<Partial<LoginForm>>({});

  useEffect(() => {
    if (error) {
      Alert.alert('Error de autenticación', error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const validateForm = (): boolean => {
    const newErrors: Partial<LoginForm> = {};

    if (!formData.email) {
      newErrors.email = 'El email es requerido';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'El email no es válido';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
    } else if (formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    try {
      await dispatch(login(formData)).unwrap();
      // Navigation will be handled by the navigator based on auth state
    } catch (error) {
      // Error is handled by the useEffect above
    }
  };

  const handleInputChange = (field: keyof LoginForm, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Icon name="settings" size={64} color={Colors.primary} />
            </View>
            <Text style={styles.title}>ValveInventory</Text>
            <Text style={styles.subtitle}>
              Sistema de gestión de inventario de válvulas
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Input
              label="Correo electrónico"
              placeholder="Ingresa tu email"
              value={formData.email}
              onChangeText={(value) => handleInputChange('email', value)}
              leftIcon="email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
              required
            />

            <Input
              label="Contraseña"
              placeholder="Ingresa tu contraseña"
              value={formData.password}
              onChangeText={(value) => handleInputChange('password', value)}
              leftIcon="lock"
              secureTextEntry
              error={errors.password}
              required
            />

            <View style={styles.rememberMeContainer}>
              <TouchableOpacity
                style={styles.rememberMe}
                onPress={() => handleInputChange('rememberMe', !formData.rememberMe)}
              >
                <Icon
                  name={formData.rememberMe ? 'check-box' : 'check-box-outline-blank'}
                  size={24}
                  color={formData.rememberMe ? Colors.primary : Colors.textSecondary}
                />
                <Text style={styles.rememberMeText}>Recordarme</Text>
              </TouchableOpacity>
            </View>

            <Button
              title="Iniciar Sesión"
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
              style={styles.loginButton}
              size="large"
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              ¿Olvidaste tu contraseña?{' '}
              <Text style={styles.linkText}>Recuperar</Text>
            </Text>
            <Text style={styles.footerText}>
              ¿No tienes cuenta?{' '}
              <Text style={styles.linkText}>Registrarse</Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing['3xl'],
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.displayMedium,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    marginBottom: Spacing.xl,
  },
  rememberMeContainer: {
    marginBottom: Spacing.lg,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rememberMeText: {
    ...Typography.bodyMedium,
    color: Colors.text,
    marginLeft: Spacing.sm,
  },
  loginButton: {
    marginTop: Spacing.md,
  },
  footer: {
    alignItems: 'center',
    paddingTop: Spacing.xl,
  },
  footerText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  linkText: {
    color: Colors.primary,
    fontWeight: '600',
  },
});

export default LoginScreen;