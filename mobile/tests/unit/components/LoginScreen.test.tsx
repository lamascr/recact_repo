import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import LoginScreen from '../../../src/screens/auth/LoginScreen';

// Mock de Supabase
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    auth: {
      signInWithPassword: jest.fn(),
      getUser: jest.fn(),
      onAuthStateChange: jest.fn(),
    },
  })),
}));

// Mock de AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const mockStore = configureStore([]);

describe('LoginScreen Component Tests', () => {
  let store;
  
  beforeEach(() => {
    store = mockStore({
      auth: {
        user: null,
        isAuthenticated: false,
        loading: false,
        error: null,
      },
    });
  });
  
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should render login form correctly', () => {
    const { getByTestId, getByPlaceholderText } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    expect(getByTestId('login-container')).toBeTruthy();
    expect(getByTestId('email-input')).toBeTruthy();
    expect(getByTestId('password-input')).toBeTruthy();
    expect(getByTestId('login-button')).toBeTruthy();
    expect(getByPlaceholderText('Email')).toBeTruthy();
    expect(getByPlaceholderText('Contraseña')).toBeTruthy();
  });

  test('should handle email input change', () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const emailInput = getByTestId('email-input');
    fireEvent.changeText(emailInput, 'test@example.com');
    
    expect(emailInput.props.value).toBe('test@example.com');
  });

  test('should handle password input change', () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const passwordInput = getByTestId('password-input');
    fireEvent.changeText(passwordInput, 'password123');
    
    expect(passwordInput.props.value).toBe('password123');
  });

  test('should show error for invalid email format', async () => {
    const { getByTestId, findByText } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const emailInput = getByTestId('email-input');
    const loginButton = getByTestId('login-button');
    
    fireEvent.changeText(emailInput, 'invalid-email');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(findByText('Formato de email inválido')).toBeTruthy();
    });
  });

  test('should show error for empty fields', async () => {
    const { getByTestId, findByText } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const loginButton = getByTestId('login-button');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(findByText('Email y contraseña son requeridos')).toBeTruthy();
    });
  });

  test('should handle login success', async () => {
    const mockSignIn = jest.fn().mockResolvedValue({
      data: { user: { id: '1', email: 'test@example.com' } },
      error: null,
    });
    
    const { createClient } = require('@supabase/supabase-js');
    createClient.mockReturnValue({
      auth: { signInWithPassword: mockSignIn },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const emailInput = getByTestId('email-input');
    const passwordInput = getByTestId('password-input');
    const loginButton = getByTestId('login-button');
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
    });
  });

  test('should handle login error', async () => {
    const mockSignIn = jest.fn().mockRejectedValue({
      message: 'Credenciales inválidas',
    });
    
    const { createClient } = require('@supabase/supabase-js');
    createClient.mockReturnValue({
      auth: { signInWithPassword: mockSignIn },
    });
    
    const { getByTestId, findByText } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const emailInput = getByTestId('email-input');
    const passwordInput = getByTestId('password-input');
    const loginButton = getByTestId('login-button');
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'wrongpassword');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(findByText('Credenciales inválidas')).toBeTruthy();
    });
  });

  test('should show loading state during login', async () => {
    const mockSignIn = jest.fn(() => new Promise(() => {})); // Promise que nunca resuelve
    
    const { createClient } = require('@supabase/supabase-js');
    createClient.mockReturnValue({
      auth: { signInWithPassword: mockSignIn },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const emailInput = getByTestId('email-input');
    const passwordInput = getByTestId('password-input');
    const loginButton = getByTestId('login-button');
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.press(loginButton);
    
    // Verificar que el botón muestra loading
    await waitFor(() => {
      expect(getByTestId('login-button')).toHaveProp('disabled', true);
    });
  });

  test('should toggle password visibility', () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const passwordInput = getByTestId('password-input');
    const togglePasswordButton = getByTestId('toggle-password-visibility');
    
    expect(passwordInput.props.secureTextEntry).toBe(true);
    
    fireEvent.press(togglePasswordButton);
    expect(passwordInput.props.secureTextEntry).toBe(false);
  });
});

describe('LoginScreen Accessibility Tests', () => {
  test('should have proper accessibility labels', () => {
    const store = mockStore({
      auth: { user: null, isAuthenticated: false, loading: false, error: null },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    expect(getByTestId('email-input')).toHaveProp('accessibilityLabel', 'Email');
    expect(getByTestId('password-input')).toHaveProp('accessibilityLabel', 'Contraseña');
    expect(getByTestId('login-button')).toHaveProp('accessibilityLabel', 'Iniciar Sesión');
  });
  
  test('should be keyboard accessible', () => {
    const store = mockStore({
      auth: { user: null, isAuthenticated: false, loading: false, error: null },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <LoginScreen />
      </Provider>
    );
    
    const emailInput = getByTestId('email-input');
    const passwordInput = getByTestId('password-input');
    const loginButton = getByTestId('login-button');
    
    // Verificar que los elementos son accesibles por teclado
    expect(emailInput.props.returnKeyType).toBe('next');
    expect(passwordInput.props.returnKeyType).toBe('done');
    expect(loginButton.props.accessibilityRole).toBe('button');
  });
});