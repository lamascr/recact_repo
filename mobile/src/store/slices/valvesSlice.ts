import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Valve, ValvesState, ValveFilters } from '../../types';
import { valveService } from '../../services/supabase';

// Async thunks
export const fetchValves = createAsyncThunk(
  'valves/fetchValves',
  async (filters?: ValveFilters, { rejectWithValue }) => {
    try {
      const valves = await valveService.getAll(filters ? filtersToQuery(filters) : undefined);
      return valves as Valve[];
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al obtener válvulas');
    }
  }
);

export const fetchValveById = createAsyncThunk(
  'valves/fetchValveById',
  async (id: string, { rejectWithValue }) => {
    try {
      const valve = await valveService.getById(id);
      return valve as Valve;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al obtener válvula');
    }
  }
);

export const createValve = createAsyncThunk(
  'valves/createValve',
  async (valveData: Partial<Valve>, { rejectWithValue }) => {
    try {
      const valve = await valveService.create(valveData);
      return valve as Valve;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al crear válvula');
    }
  }
);

export const updateValve = createAsyncThunk(
  'valves/updateValve',
  async ({ id, updates }: { id: string; updates: Partial<Valve> }, { rejectWithValue }) => {
    try {
      const valve = await valveService.update(id, updates);
      return valve as Valve;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al actualizar válvula');
    }
  }
);

export const deleteValve = createAsyncThunk(
  'valves/deleteValve',
  async (id: string, { rejectWithValue }) => {
    try {
      await valveService.delete(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al eliminar válvula');
    }
  }
);

export const searchValves = createAsyncThunk(
  'valves/searchValves',
  async (query: string, { rejectWithValue }) => {
    try {
      const valves = await valveService.search(query);
      return valves as Valve[];
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al buscar válvulas');
    }
  }
);

export const fetchValvesByStatus = createAsyncThunk(
  'valves/fetchValvesByStatus',
  async (status: string, { rejectWithValue }) => {
    try {
      const valves = await valveService.getByStatus(status);
      return valves as Valve[];
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al obtener válvulas por estado');
    }
  }
);

export const fetchValvesByLocation = createAsyncThunk(
  'valves/fetchValvesByLocation',
  async (location: string, { rejectWithValue }) => {
    try {
      const valves = await valveService.getByLocation(location);
      return valves as Valve[];
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error al obtener válvulas por ubicación');
    }
  }
);

// Helper function to convert filters to query format
function filtersToQuery(filters: ValveFilters): Record<string, any> {
  const query: Record<string, any> = {};

  if (filters.status && filters.status.length > 0) {
    query.status = filters.status;
  }

  if (filters.type && filters.type.length > 0) {
    query.type = filters.type;
  }

  if (filters.location && filters.location.length > 0) {
    query['location.facility'] = filters.location;
  }

  return query;
}

const initialState: ValvesState = {
  valves: [],
  selectedValve: null,
  isLoading: false,
  error: null,
  filters: {},
};

const valvesSlice = createSlice({
  name: 'valves',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setSelectedValve: (state, action: PayloadAction<Valve | null>) => {
      state.selectedValve = action.payload;
    },
    setFilters: (state, action: PayloadAction<ValveFilters>) => {
      state.filters = action.payload;
    },
    clearFilters: (state) => {
      state.filters = {};
    },
    updateValveInList: (state, action: PayloadAction<Valve>) => {
      const index = state.valves.findIndex(v => v.id === action.payload.id);
      if (index !== -1) {
        state.valves[index] = action.payload;
      }
    },
    removeValveFromList: (state, action: PayloadAction<string>) => {
      state.valves = state.valves.filter(v => v.id !== action.payload);
    },
    addValveToList: (state, action: PayloadAction<Valve>) => {
      state.valves.unshift(action.payload);
    },
  },
  extraReducers: (builder) => {
    // Fetch Valves
    builder
      .addCase(fetchValves.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchValves.fulfilled, (state, action) => {
        state.isLoading = false;
        state.valves = action.payload;
        state.error = null;
      })
      .addCase(fetchValves.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch Valve By ID
    builder
      .addCase(fetchValveById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchValveById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedValve = action.payload;
        state.error = null;
      })
      .addCase(fetchValveById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Create Valve
    builder
      .addCase(createValve.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createValve.fulfilled, (state, action) => {
        state.isLoading = false;
        state.valves.unshift(action.payload);
        state.error = null;
      })
      .addCase(createValve.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Update Valve
    builder
      .addCase(updateValve.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateValve.fulfilled, (state, action) => {
        state.isLoading = false;
        const index = state.valves.findIndex(v => v.id === action.payload.id);
        if (index !== -1) {
          state.valves[index] = action.payload;
        }
        if (state.selectedValve?.id === action.payload.id) {
          state.selectedValve = action.payload;
        }
        state.error = null;
      })
      .addCase(updateValve.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Delete Valve
    builder
      .addCase(deleteValve.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteValve.fulfilled, (state, action) => {
        state.isLoading = false;
        state.valves = state.valves.filter(v => v.id !== action.payload);
        if (state.selectedValve?.id === action.payload) {
          state.selectedValve = null;
        }
        state.error = null;
      })
      .addCase(deleteValve.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Search Valves
    builder
      .addCase(searchValves.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(searchValves.fulfilled, (state, action) => {
        state.isLoading = false;
        state.valves = action.payload;
        state.error = null;
      })
      .addCase(searchValves.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch Valves By Status
    builder
      .addCase(fetchValvesByStatus.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchValvesByStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        state.valves = action.payload;
        state.error = null;
      })
      .addCase(fetchValvesByStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch Valves By Location
    builder
      .addCase(fetchValvesByLocation.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchValvesByLocation.fulfilled, (state, action) => {
        state.isLoading = false;
        state.valves = action.payload;
        state.error = null;
      })
      .addCase(fetchValvesByLocation.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  clearError,
  setSelectedValve,
  setFilters,
  clearFilters,
  updateValveInList,
  removeValveFromList,
  addValveToList,
} = valvesSlice.actions;

export default valvesSlice.reducer;

// Selectors
export const selectAllValves = (state: { valves: ValvesState }) => state.valves.valves;
export const selectSelectedValve = (state: { valves: ValvesState }) => state.valves.selectedValve;
export const selectValvesLoading = (state: { valves: ValvesState }) => state.valves.isLoading;
export const selectValvesError = (state: { valves: ValvesState }) => state.valves.error;
export const selectValvesFilters = (state: { valves: ValvesState }) => state.valves.filters;

// Complex selectors
export const selectValvesByStatus = (status: string) => 
  (state: { valves: ValvesState }) => 
    state.valves.valves.filter(valve => valve.status === status);

export const selectActiveValves = 
  (state: { valves: ValvesState }) => 
    state.valves.valves.filter(valve => valve.status === 'active');

export const selectValvesByType = (type: string) => 
  (state: { valves: ValvesState }) => 
    state.valves.valves.filter(valve => valve.type === type);

export const selectValveById = (id: string) => 
  (state: { valves: ValvesState }) => 
    state.valves.valves.find(valve => valve.id === id);

export const selectTotalValvesCount = 
  (state: { valves: ValvesState }) => state.valves.valves.length;