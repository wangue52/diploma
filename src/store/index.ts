import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser, Tenant, Diploma } from '@/types';

// Auth Store
interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false }),
      setLoading: (loading) => set({ isLoading: loading }),
      logout: () => {
        set({ user: null, isAuthenticated: false, isLoading: false });
        // Clear session cookie via API
        fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      },
    }),
    {
      name: 'diplomasecure-auth',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);

// UI Store
interface UIState {
  sidebarOpen: boolean;
  currentView: string;
  toggleSidebar: () => void;
  setCurrentView: (view: string) => void;
}

export const useUIStore = create<UIState>()((set) => ({
  sidebarOpen: true,
  currentView: 'dashboard',
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setCurrentView: (view) => set({ currentView: view }),
}));

// Tenants Store
interface TenantsState {
  tenants: Tenant[];
  currentTenant: Tenant | null;
  isLoading: boolean;
  setTenants: (tenants: Tenant[]) => void;
  setCurrentTenant: (tenant: Tenant | null) => void;
  setLoading: (loading: boolean) => void;
  addTenant: (tenant: Tenant) => void;
  updateTenant: (id: string, data: Partial<Tenant>) => void;
  removeTenant: (id: string) => void;
}

export const useTenantsStore = create<TenantsState>()((set) => ({
  tenants: [],
  currentTenant: null,
  isLoading: false,
  setTenants: (tenants) => set({ tenants }),
  setCurrentTenant: (tenant) => set({ currentTenant: tenant }),
  setLoading: (loading) => set({ isLoading: loading }),
  addTenant: (tenant) => set((state) => ({ tenants: [...state.tenants, tenant] })),
  updateTenant: (id, data) =>
    set((state) => ({
      tenants: state.tenants.map((t) => (t.id === id ? { ...t, ...data } : t)),
      currentTenant:
        state.currentTenant?.id === id ? { ...state.currentTenant, ...data } : state.currentTenant,
    })),
  removeTenant: (id) =>
    set((state) => ({
      tenants: state.tenants.filter((t) => t.id !== id),
      currentTenant: state.currentTenant?.id === id ? null : state.currentTenant,
    })),
}));

// Diplomas Store
interface DiplomasState {
  diplomas: Diploma[];
  currentDiploma: Diploma | null;
  isLoading: boolean;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  setDiplomas: (diplomas: Diploma[]) => void;
  setCurrentDiploma: (diploma: Diploma | null) => void;
  setLoading: (loading: boolean) => void;
  setPagination: (pagination: DiplomasState['pagination']) => void;
  addDiploma: (diploma: Diploma) => void;
  updateDiploma: (id: string, data: Partial<Diploma>) => void;
  removeDiploma: (id: string) => void;
}

export const useDiplomasStore = create<DiplomasState>()((set) => ({
  diplomas: [],
  currentDiploma: null,
  isLoading: false,
  pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
  setDiplomas: (diplomas) => set({ diplomas }),
  setCurrentDiploma: (diploma) => set({ currentDiploma: diploma }),
  setLoading: (loading) => set({ isLoading: loading }),
  setPagination: (pagination) => set({ pagination }),
  addDiploma: (diploma) => set((state) => ({ diplomas: [diploma, ...state.diplomas] })),
  updateDiploma: (id, data) =>
    set((state) => ({
      diplomas: state.diplomas.map((d) => (d.id === id ? { ...d, ...data } : d)),
      currentDiploma:
        state.currentDiploma?.id === id
          ? { ...state.currentDiploma, ...data }
          : state.currentDiploma,
    })),
  removeDiploma: (id) =>
    set((state) => ({
      diplomas: state.diplomas.filter((d) => d.id !== id),
      currentDiploma: state.currentDiploma?.id === id ? null : state.currentDiploma,
    })),
}));
