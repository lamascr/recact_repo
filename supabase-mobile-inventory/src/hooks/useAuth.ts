import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { User, Session } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, NetworkStatus } from '../lib/supabase';
import { MobileSession } from '../types/supabase';

interface UseAuthReturn {
  session: MobileSession | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, metadata?: any) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (metadata: any) => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [session, setSession] = useState<MobileSession | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    try {
      setLoading(true);
      
      // Cargar sesión desde AsyncStorage
      const storedSession = await AsyncStorage.getItem(STORAGE_KEYS.SESSION);
      if (storedSession) {
        const parsedSession = JSON.parse(storedSession);
        setSession(parsedSession);
        
        // Verificar si la sesión es válida
        const { data: { user }, error } = await supabase.auth.getUser(
          parsedSession.accessToken
        );
        
        if (error || !user) {
          // Sesión inválida, limpiar
          await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
          setSession(null);
          setUser(null);
        } else {
          setUser(user);
        }
      }
    } catch (error) {
      console.error('Error loading session:', error);
      await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
      setSession(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      const mobileSession: MobileSession = {
        user: data.user ? {
          id: data.user.id,
          email: data.user.email || '',
          role: 'operator', // Default role
          permissions: [],
          created_at: '',
          updated_at: '',
        } : null,
        accessToken: data.session?.access_token || null,
        refreshToken: data.session?.refresh_token || null,
        expiresAt: data.session?.expires_at ? data.session.expires_at * 1000 : null,
      };

      setSession(mobileSession);
      setUser(data.user);
      
      // Guardar en AsyncStorage
      await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(mobileSession));
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, metadata?: any) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata,
        },
      });

      if (error) throw error;

      if (data.user) {
        const mobileSession: MobileSession = {
          user: {
            id: data.user.id,
            email: data.user.email || '',
            role: 'operator',
            permissions: [],
            created_at: '',
            updated_at: '',
          },
          accessToken: data.session?.access_token || null,
          refreshToken: data.session?.refresh_token || null,
          expiresAt: data.session?.expires_at ? data.session.expires_at * 1000 : null,
        };

        setSession(mobileSession);
        setUser(data.user);
        
        await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(mobileSession));
      }
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
      setSession(null);
      setUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  }, []);

  const updateUser = useCallback(async (metadata: any) => {
    try {
      if (!user) throw new Error('No user logged in');
      
      const { data, error } = await supabase.auth.updateUser({
        data: metadata,
      });

      if (error) throw error;

      // Actualizar sesión local
      if (data.user && session) {
        const updatedSession = {
          ...session,
          user: {
            ...session.user,
            ...metadata,
          },
        };
        
        setSession(updatedSession);
        setUser(data.user);
        await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(updatedSession));
      }
    } catch (error) {
      console.error('Update user error:', error);
      throw error;
    }
  }, [user, session]);

  useEffect(() => {
    // Cargar sesión al inicializar
    loadSession();

    // Escuchar cambios de autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.id);

        if (event === 'SIGNED_OUT') {
          await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
          setSession(null);
          setUser(null);
        } else if (event === 'SIGNED_IN' && session?.user) {
          const mobileSession: MobileSession = {
            user: {
              id: session.user.id,
              email: session.user.email || '',
              role: 'operator',
              permissions: [],
              created_at: '',
              updated_at: '',
            },
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            expiresAt: session.expires_at ? session.expires_at * 1000 : null,
          };

          setSession(mobileSession);
          setUser(session.user);
          await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(mobileSession));
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [loadSession]);

  return {
    session,
    user,
    loading,
    signIn,
    signUp,
    signOut,
    updateUser,
  };
}