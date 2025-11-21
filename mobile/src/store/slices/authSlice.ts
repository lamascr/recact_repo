import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { User, AuthState, LoginForm } from '../../types';
import { authService } from '../../services/supabase';
import { Alert } from 'react-native';

// Async thunks
export const login = createAsyncThunk(
  'auth/login',
  async (credentials: LoginForm, { rejectWithValue }) => {
    try {
      const result = await authService.signIn(credentials.email, credentials.password);
      
      if (result.user && result.session) {
        // Transform Supabase user to our User type
        const user: User = {
          id: result.user.id,
          email: result.user.email!,
          firstName: result.user.user_metadata?.firstName || '',
          lastName: result.user.user_metadata?.lastName || '',
          role: result.user.user_metadata?.role || 'viewer',
          avatar: result.user.user_metadata?.avatar,
          lastLogin: new Date(),
          createdAt: new Date(result.user.created_at),
          updatedAt: new Date(result.user.updated_at || result.user.created_at),
        };

        return { user, token: result.session.access_token };
      }
      
      throw new Error('No se pudo obtener la información del usuario');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error de autenticación');
    }
  }
);

export const register = createAsyncThunk(
  'auth/register',
  async ({ email, password, metadata }: { 
    email: string; 
    password: string; 
    metadata?: Record<string, any> 
  }, { rejectWithValue }) => {
    try {
      const result = await authService.signUp(email, password, metadata);
      
      if (result.user) {
        const user: User = {
          id: result.user.id,
          email: result.user.email!,
          firstName: result.user.user_metadata?.firstName || '',
          lastName: result.user.user_metadata?.lastName || '',
          role: result.user.user_metadata?.role || 'viewer',
          avatar: result.user.user_metadata?.avatar,
          createdAt: new Date(result.user.created_at),
          updatedAt: new Date(result.user.updated_at || result.user.created_at),
        };

        return { user };
      }
      
      throw new Error('No se pudo crear el usuario');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al crear la cuenta');
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authService.signOut();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al cerrar sesión');
    }
  }
);

export const refreshSession = createAsyncThunk(
  'auth/refreshSession',
  async (_, { rejectWithValue }) => {
    try {
      const session = await authService.getSession();
      
      if (session?.user) {
        const user: User = {
          id: session.user.id,
          email: session.user.email!,
          firstName: session.user.user_metadata?.firstName || '',
          lastName: session.user.user_metadata?.lastName || '',
          role: session.user.user_metadata?.role || 'viewer',
          avatar: session.user.user_metadata?.avatar,
          createdAt: new Date(session.user.created_at),
          updatedAt: new Date(session.user.updated_at || session.user.created_at),
        };

        return { user, token: session.access_token };
      }
      
      throw new Error('No hay sesión activa');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al verificar la sesión');
    }
  }
);

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (updates: Partial<User>, { rejectWithValue }) => {
    try {
      const user = await authService.getCurrentUser();
      
      if (!user) {
        throw new Error('Usuario no encontrado');
      }

      // Update user metadata in Supabase
      await authService.updateUserMetadata({
        firstName: updates.firstName,
        lastName: updates.lastName,
        avatar: updates.avatar,
      });

      // Return updated user
      const updatedUser: User = {
        id: user.id,
        email: user.email!,
        firstName: updates.firstName || user.user_metadata?.firstName || '',
        lastName: updates.lastName || user.user_metadata?.lastName || '',
        role: user.user_metadata?.role || 'viewer',
        avatar: updates.avatar || user.user_metadata?.avatar,
        createdAt: new Date(user.created_at),
        updatedAt: new Date(),
      };

      return updatedUser;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al actualizar el perfil');
    }
  }
);

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    clearAuth: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Register
    builder
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.isAuthenticated = false; // User needs to verify email first
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Logout
    builder
      .addCase(logout.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isLoading = false;
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logout.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Refresh Session
    builder
      .addCase(refreshSession.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(refreshSession.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(refreshSession.rejected, (state, action) => {
        state.isLoading = false;
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.error = action.payload as string;
      });

    // Update Profile
    builder
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, setLoading, clearAuth } = authSlice.actions;
export default authSlice.reducer;

// Selectors
export const selectUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectAuthLoading = (state: { auth: AuthState }) => state.auth.isLoading;
export const selectAuthError = (state: { auth: AuthState }) => state.auth.error;