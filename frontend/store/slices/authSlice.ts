import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { authApi } from '@/lib/api-client';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  emailVerified?: boolean;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

// Async thunks
export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const sessionCartId =
        (typeof window !== 'undefined' &&
          (localStorage.getItem('lumi_cart_id') || localStorage.getItem('cartId'))) ||
        null;

      const data: any = await authApi.login(email, password, { sessionCartId });

      if (data?.mergedCartId && typeof window !== 'undefined') {
        localStorage.setItem('lumi_cart_id', data.mergedCartId);
      }

      return data; // { user, ... }
    } catch (error: any) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

export const loginWithGoogleUser = createAsyncThunk(
  'auth/loginWithGoogle',
  async ({ idToken }: { idToken: string }, { rejectWithValue }) => {
    try {
      const sessionCartId =
        (typeof window !== 'undefined' &&
          (localStorage.getItem('lumi_cart_id') || localStorage.getItem('cartId'))) ||
        null;

      const data: any = await authApi.loginWithGoogle(idToken, { sessionCartId });

      if (data?.mergedCartId && typeof window !== 'undefined') {
        localStorage.setItem('lumi_cart_id', data.mergedCartId);
      }

      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Google login failed');
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const data: any = await authApi.getMe();
      return data?.data || data; // User object
    } catch (error: any) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async ({ name, phone }: { name: string; phone?: string }, { rejectWithValue }) => {
    try {
      const data: any = await authApi.updateProfile({ name, phone });
      return data?.user || data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<{ user: User }>) => {
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.error = null;
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      })
      .addCase(loginWithGoogleUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginWithGoogleUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.error = null;
      })
      .addCase(loginWithGoogleUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Fetch current user
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        // Clear local state if fetch fails
        state.isAuthenticated = false;
        state.user = null;
      });

    // Update profile
    builder
      .addCase(updateProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setCredentials, logout, clearError } = authSlice.actions;
export default authSlice.reducer;
