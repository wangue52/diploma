import { create } from 'zustand';

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
  tenant?: {
    id: string;
    name: string;
    slug: string;
    type: string;
  };
}

export interface Tenant {
  id: string;
  parentId?: string | null;
  name: string;
  slug: string;
  type: string;
  description?: string | null;
  logoUrl?: string | null;
  contactEmail: string;
  contactPhone?: string | null;
  legalStatus: string;
  registrationNumber?: string | null;
  maxUsers: number;
  maxDiplomas: number;
  storageQuotaMb: number;
  status: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  parent?: Tenant | null;
  children?: Tenant[];
  _count?: {
    users: number;
    diplomas: number;
  };
}

export interface Diploma {
  id: string;
  tenantId: string;
  studentMatricule: string;
  studentName: string;
  studentFirstName: string;
  dateOfBirth: string;
  placeOfBirth?: string | null;
  degreeType: string;
  fieldOfStudy: string;
  graduationDate: string;
  mention?: string | null;
  sealHash?: string | null;
  sealedAt?: string | null;
  sealedBy?: string | null;
  status: string;
  qrCodeData?: string | null;
  verificationUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  tenant?: Tenant;
  sealer?: User | null;
}

export interface AuditLog {
  id: string;
  tenantId: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
  user?: User | null;
}

export interface Signatory {
  id: string;
  tenantId: string;
  name: string;
  title: string;
  signatureImage?: string | null;
  stampImage?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DiplomaTemplate {
  id: string;
  tenantId: string;
  name: string;
  type: string;
  templateData: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Auth Store
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  fetchUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isLoading: false, error: data.error || 'Erreur de connexion' });
        return false;
      }
      set({ user: data.user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (error) {
      set({ isLoading: false, error: 'Erreur de connexion' });
      return false;
    }
  },

  logout: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      set({ user: null, isAuthenticated: false });
    }
  },

  fetchUser: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        set({ user: data.user, isAuthenticated: true, isLoading: false });
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));

// UI Store
interface UIState {
  currentView: string;
  sidebarOpen: boolean;
  selectedTenantId: string | null;
  modalOpen: string | null;
  selectedItem: any;
  notifications: Array<{ id: string; type: string; message: string }>;
  setCurrentView: (view: string) => void;
  toggleSidebar: () => void;
  setSelectedTenant: (id: string | null) => void;
  openModal: (modal: string, item?: any) => void;
  closeModal: () => void;
  addNotification: (type: string, message: string) => void;
  removeNotification: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  currentView: 'dashboard',
  sidebarOpen: true,
  selectedTenantId: null,
  modalOpen: null,
  selectedItem: null,
  notifications: [],

  setCurrentView: (view) => set({ currentView: view }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSelectedTenant: (id) => set({ selectedTenantId: id }),
  openModal: (modal, item = null) => set({ modalOpen: modal, selectedItem: item }),
  closeModal: () => set({ modalOpen: null, selectedItem: null }),
  
  addNotification: (type, message) => {
    const id = Date.now().toString();
    set((state) => ({
      notifications: [...state.notifications, { id, type, message }],
    }));
    setTimeout(() => {
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    }, 5000);
  },
  
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
}));

// Tenants Store
interface TenantsState {
  tenants: Tenant[];
  currentTenant: Tenant | null;
  isLoading: boolean;
  error: string | null;
  fetchTenants: () => Promise<void>;
  fetchTenant: (id: string) => Promise<void>;
  createTenant: (data: Partial<Tenant>) => Promise<Tenant | null>;
  updateTenant: (id: string, data: Partial<Tenant>) => Promise<boolean>;
  deleteTenant: (id: string) => Promise<boolean>;
  fetchTenantStats: (id: string) => Promise<any>;
}

export const useTenantsStore = create<TenantsState>((set) => ({
  tenants: [],
  currentTenant: null,
  isLoading: false,
  error: null,

  fetchTenants: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/tenants');
      const data = await res.json();
      set({ tenants: data.tenants || [], isLoading: false });
    } catch {
      set({ error: 'Erreur lors du chargement des organisations', isLoading: false });
    }
  },

  fetchTenant: async (id: string) => {
    set({ isLoading: true });
    try {
      const res = await fetch(`/api/tenants/${id}`);
      const data = await res.json();
      set({ currentTenant: data.tenant, isLoading: false });
    } catch {
      set({ error: 'Erreur lors du chargement', isLoading: false });
    }
  },

  createTenant: async (data: Partial<Tenant>) => {
    try {
      const res = await fetch('/api/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        set({ error: result.error });
        return null;
      }
      set((state) => ({ tenants: [...state.tenants, result.tenant] }));
      return result.tenant;
    } catch {
      set({ error: 'Erreur lors de la création' });
      return null;
    }
  },

  updateTenant: async (id: string, data: Partial<Tenant>) => {
    try {
      const res = await fetch(`/api/tenants/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        set({ error: result.error });
        return false;
      }
      const result = await res.json();
      set((state) => ({
        tenants: state.tenants.map((t) => (t.id === id ? result.tenant : t)),
      }));
      return true;
    } catch {
      set({ error: 'Erreur lors de la mise à jour' });
      return false;
    }
  },

  deleteTenant: async (id: string) => {
    try {
      const res = await fetch(`/api/tenants/${id}`, { method: 'DELETE' });
      if (!res.ok) return false;
      set((state) => ({
        tenants: state.tenants.filter((t) => t.id !== id),
      }));
      return true;
    } catch {
      return false;
    }
  },

  fetchTenantStats: async (id: string) => {
    try {
      const res = await fetch(`/api/tenants/${id}/stats`);
      return await res.json();
    } catch {
      return null;
    }
  },
}));

// Users Store
interface UsersState {
  users: User[];
  isLoading: boolean;
  error: string | null;
  fetchUsers: (tenantId?: string) => Promise<void>;
  createUser: (data: Partial<User> & { password: string }) => Promise<User | null>;
  updateUser: (id: string, data: Partial<User>) => Promise<boolean>;
  deleteUser: (id: string) => Promise<boolean>;
}

export const useUsersStore = create<UsersState>((set) => ({
  users: [],
  isLoading: false,
  error: null,

  fetchUsers: async (tenantId?: string) => {
    set({ isLoading: true });
    try {
      const url = tenantId ? `/api/users?tenantId=${tenantId}` : '/api/users';
      const res = await fetch(url);
      const data = await res.json();
      set({ users: data.users || [], isLoading: false });
    } catch {
      set({ error: 'Erreur lors du chargement des utilisateurs', isLoading: false });
    }
  },

  createUser: async (data: Partial<User> & { password: string }) => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        set({ error: result.error });
        return null;
      }
      set((state) => ({ users: [...state.users, result.user] }));
      return result.user;
    } catch {
      set({ error: 'Erreur lors de la création' });
      return null;
    }
  },

  updateUser: async (id: string, data: Partial<User>) => {
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        set({ error: result.error });
        return false;
      }
      const result = await res.json();
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? result.user : u)),
      }));
      return true;
    } catch {
      set({ error: 'Erreur lors de la mise à jour' });
      return false;
    }
  },

  deleteUser: async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (!res.ok) return false;
      set((state) => ({
        users: state.users.filter((u) => u.id !== id),
      }));
      return true;
    } catch {
      return false;
    }
  },
}));

// Diplomas Store
interface DiplomasState {
  diplomas: Diploma[];
  currentDiploma: Diploma | null;
  isLoading: boolean;
  error: string | null;
  fetchDiplomas: (tenantId?: string, status?: string) => Promise<void>;
  fetchDiploma: (id: string) => Promise<void>;
  createDiploma: (data: Partial<Diploma>) => Promise<Diploma | null>;
  updateDiploma: (id: string, data: Partial<Diploma>) => Promise<boolean>;
  sealDiploma: (id: string) => Promise<Diploma | null>;
  batchSeal: (ids: string[]) => Promise<any>;
  generatePDF: (id: string) => Promise<Blob | null>;
  verifyDiploma: (hash: string) => Promise<any>;
}

export const useDiplomasStore = create<DiplomasState>((set) => ({
  diplomas: [],
  currentDiploma: null,
  isLoading: false,
  error: null,

  fetchDiplomas: async (tenantId?: string, status?: string) => {
    set({ isLoading: true });
    try {
      const params = new URLSearchParams();
      if (tenantId) params.append('tenantId', tenantId);
      if (status) params.append('status', status);
      const res = await fetch(`/api/diplomas?${params.toString()}`);
      const data = await res.json();
      set({ diplomas: data.diplomas || [], isLoading: false });
    } catch {
      set({ error: 'Erreur lors du chargement des diplômes', isLoading: false });
    }
  },

  fetchDiploma: async (id: string) => {
    set({ isLoading: true });
    try {
      const res = await fetch(`/api/diplomas/${id}`);
      const data = await res.json();
      set({ currentDiploma: data.diploma, isLoading: false });
    } catch {
      set({ error: 'Erreur lors du chargement', isLoading: false });
    }
  },

  createDiploma: async (data: Partial<Diploma>) => {
    try {
      const res = await fetch('/api/diplomas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        set({ error: result.error });
        return null;
      }
      set((state) => ({ diplomas: [...state.diplomas, result.diploma] }));
      return result.diploma;
    } catch {
      set({ error: 'Erreur lors de la création' });
      return null;
    }
  },

  updateDiploma: async (id: string, data: Partial<Diploma>) => {
    try {
      const res = await fetch(`/api/diplomas/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        set({ error: result.error });
        return false;
      }
      const result = await res.json();
      set((state) => ({
        diplomas: state.diplomas.map((d) => (d.id === id ? result.diploma : d)),
      }));
      return true;
    } catch {
      set({ error: 'Erreur lors de la mise à jour' });
      return false;
    }
  },

  sealDiploma: async (id: string) => {
    try {
      const res = await fetch(`/api/diplomas/${id}/seal`, { method: 'POST' });
      const result = await res.json();
      if (!res.ok) {
        set({ error: result.error });
        return null;
      }
      set((state) => ({
        diplomas: state.diplomas.map((d) => (d.id === id ? result.diploma : d)),
      }));
      return result.diploma;
    } catch {
      set({ error: 'Erreur lors du scellement' });
      return null;
    }
  },

  batchSeal: async (ids: string[]) => {
    try {
      const res = await fetch('/api/diplomas/batch-seal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      return await res.json();
    } catch {
      return { success: false, error: 'Erreur lors du scellement en lot' };
    }
  },

  generatePDF: async (id: string) => {
    try {
      const res = await fetch(`/api/diplomas/${id}/pdf`);
      if (!res.ok) return null;
      return await res.blob();
    } catch {
      return null;
    }
  },

  verifyDiploma: async (hash: string) => {
    try {
      const res = await fetch(`/api/verify/${hash}`);
      return await res.json();
    } catch {
      return { valid: false, error: 'Erreur de vérification' };
    }
  },
}));

// Audit Logs Store
interface AuditState {
  logs: AuditLog[];
  isLoading: boolean;
  error: string | null;
  fetchLogs: (tenantId?: string, limit?: number) => Promise<void>;
}

export const useAuditStore = create<AuditState>((set) => ({
  logs: [],
  isLoading: false,
  error: null,

  fetchLogs: async (tenantId?: string, limit?: number) => {
    set({ isLoading: true });
    try {
      const params = new URLSearchParams();
      if (tenantId) params.append('tenantId', tenantId);
      if (limit) params.append('limit', limit.toString());
      const res = await fetch(`/api/audit?${params.toString()}`);
      const data = await res.json();
      set({ logs: data.logs || [], isLoading: false });
    } catch {
      set({ error: 'Erreur lors du chargement des logs', isLoading: false });
    }
  },
}));
