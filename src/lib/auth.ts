import { db } from './db';
import type { User, UserRole, Tenant } from '@prisma/client';
import { cookies } from 'next/headers';
import { verifyPassword, hashPassword } from './crypto';

// Types
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string;
  tenant?: Tenant;
  isActive: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
  sessionToken?: string;
}

// Role hierarchy for permission checking
const ROLE_HIERARCHY: Record<UserRole, number> = {
  SUPER_ADMIN: 100,
  SYSTEM_OWNER: 90,
  RECTOR: 70,
  DIRECTOR: 60,
  INSTITUTION_ADMIN: 50,
  USER_MANAGER: 40,
  OFFICIAL_SIGNATORY: 30,
  VIEWER: 10,
};

// Check if user has required role or higher
export function hasRequiredRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

// Check if user can manage another user
export function canManageUser(managerRole: UserRole, targetRole: UserRole): boolean {
  return ROLE_HIERARCHY[managerRole] > ROLE_HIERARCHY[targetRole];
}

// Get role permissions
export function getRolePermissions(role: UserRole): string[] {
  const permissions: Record<UserRole, string[]> = {
    SUPER_ADMIN: [
      'tenant:create', 'tenant:read', 'tenant:update', 'tenant:delete',
      'user:create', 'user:read', 'user:update', 'user:delete',
      'diploma:create', 'diploma:read', 'diploma:update', 'diploma:delete', 'diploma:seal',
      'audit:read', 'settings:read', 'settings:update',
      'erp:create', 'erp:read', 'erp:update', 'erp:delete',
    ],
    SYSTEM_OWNER: [
      'tenant:create', 'tenant:read', 'tenant:update', 'tenant:delete',
      'user:create', 'user:read', 'user:update', 'user:delete',
      'diploma:create', 'diploma:read', 'diploma:update', 'diploma:delete', 'diploma:seal',
      'audit:read', 'settings:read', 'settings:update',
      'erp:create', 'erp:read', 'erp:update', 'erp:delete',
    ],
    RECTOR: [
      'tenant:read',
      'user:create', 'user:read', 'user:update', 'user:delete',
      'diploma:create', 'diploma:read', 'diploma:update', 'diploma:seal',
      'audit:read', 'settings:read',
      'erp:read', 'erp:update',
    ],
    DIRECTOR: [
      'tenant:read',
      'user:create', 'user:read', 'user:update',
      'diploma:create', 'diploma:read', 'diploma:update', 'diploma:seal',
      'audit:read', 'settings:read',
      'erp:read',
    ],
    INSTITUTION_ADMIN: [
      'tenant:read',
      'user:create', 'user:read', 'user:update',
      'diploma:create', 'diploma:read', 'diploma:update', 'diploma:seal',
      'audit:read', 'settings:read',
      'erp:read',
    ],
    USER_MANAGER: [
      'user:create', 'user:read', 'user:update',
      'diploma:read',
      'audit:read',
    ],
    OFFICIAL_SIGNATORY: [
      'diploma:read', 'diploma:seal',
      'audit:read',
    ],
    VIEWER: [
      'tenant:read',
      'user:read',
      'diploma:read',
    ],
  };
  return permissions[role] || [];
}

// Check if user has permission
export function hasPermission(userRole: UserRole, permission: string): boolean {
  const permissions = getRolePermissions(userRole);
  return permissions.includes(permission);
}

// Verify session (alias for getCurrentUser for compatibility)
export async function verifySession(): Promise<AuthUser | null> {
  return getCurrentUser();
}

// Check if user is super admin
export function isSuperAdmin(role: UserRole): boolean {
  return role === 'SUPER_ADMIN' || role === 'SYSTEM_OWNER';
}

// Check if user can access tenant
export function canAccessTenant(user: AuthUser, tenantId: string): boolean {
  if (isSuperAdmin(user.role)) return true;
  return user.tenantId === tenantId;
}

// Log audit entry
export async function logAudit(data: {
  tenantId: string;
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: any;
  oldValue?: any;
  newValue?: any;
}): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        tenantId: data.tenantId,
        userId: data.userId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        details: data.details,
        oldValue: data.oldValue,
        newValue: data.newValue,
      },
    });
  } catch (error) {
    console.error('Failed to log audit:', error);
  }
}

// Generate session token
function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Set auth cookie
export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  
  cookieStore.set('session_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/',
  });
}

// Generate JWT-like token (simplified for demo)
export function generateToken(user: AuthUser): string {
  return generateSessionToken();
}

// Authenticate user
export async function authenticateUser(email: string, password: string): Promise<LoginResult & { sessionToken?: string }> {
  try {
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { tenant: true },
    });

    if (!user || !user.isActive) {
      return { success: false, error: 'Identifiants invalides' };
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return { success: false, error: 'Identifiants invalides' };
    }

    // Update last login
    await db.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        loginCount: { increment: 1 },
      },
    });

    // Create session
    const sessionToken = generateSessionToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await db.session.create({
      data: {
        userId: user.id,
        token: sessionToken,
        expiresAt,
      },
    });

    return {
      success: true,
      sessionToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        tenant: user.tenant || undefined,
        isActive: user.isActive,
      },
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return { success: false, error: 'Erreur interne du serveur' };
  }
}

// Get current user from session
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get('session_token')?.value;

    console.log('getCurrentUser - session token found:', !!sessionToken);
    
    if (!sessionToken) {
      console.log('getCurrentUser - no session token in cookie');
      return null;
    }

    // Find session
    const session = await db.session.findUnique({
      where: { token: sessionToken },
    });

    console.log('getCurrentUser - session found:', !!session);
    
    if (!session || session.expiresAt < new Date()) {
      console.log('getCurrentUser - session invalid or expired');
      // Clean up expired session
      await db.session.delete({ where: { token: sessionToken } }).catch(() => {});
      return null;
    }

    // Find user separately (Session doesn't have relation in schema)
    const user = await db.user.findUnique({
      where: { id: session.userId },
      include: { tenant: true },
    });

    console.log('getCurrentUser - user found:', !!user, user?.email);

    if (!user || !user.isActive) {
      return null;
    }

    // Update last access
    await db.session.update({
      where: { token: sessionToken },
      data: { lastAccessAt: new Date() },
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
      tenant: user.tenant || undefined,
      isActive: user.isActive,
    };
  } catch (error) {
    console.error('getCurrentUser error:', error);
    return null;
  }
}

// Logout user
export async function logoutUser(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get('session_token')?.value;

    if (sessionToken) {
      await db.session.delete({ where: { token: sessionToken } }).catch(() => {});
    }

    cookieStore.delete('session_token');
  } catch {
    // Ignore errors during logout
  }
}

// Create initial super admin
export async function createInitialAdmin(): Promise<void> {
  const existingAdmin = await db.user.findUnique({
    where: { email: 'admin.rectorat@minesup.cm' },
  });

  if (!existingAdmin) {
    // Create or get default tenant
    let tenant = await db.tenant.findFirst({
      where: { slug: 'minesup' },
    });

    if (!tenant) {
      tenant = await db.tenant.create({
        data: {
          name: 'MINESUP',
          slug: 'minesup',
          type: 'MAIN',
          contactEmail: 'contact@minesup.cm',
          legalStatus: 'PUBLIC',
          maxUsers: 500,
          maxDiplomas: 50000,
          storageQuotaMb: 50000,
        },
      });
    }

    const passwordHash = await hashPassword('minesup2024');

    await db.user.create({
      data: {
        email: 'admin.rectorat@minesup.cm',
        passwordHash,
        name: 'Administrateur Système',
        role: 'SUPER_ADMIN',
        tenantId: tenant.id,
      },
    });

    console.log('Initial super admin created');
  }
}

// Create demo tenants
export async function createDemoTenants(): Promise<void> {
  const minesup = await db.tenant.findFirst({ where: { slug: 'minesup' } });
  if (!minesup) return;

  const demoTenants = [
    {
      name: 'Université de Yaoundé I',
      slug: 'uy1',
      type: 'UNIVERSITY' as const,
      contactEmail: 'info@uy1.cm',
      legalStatus: 'PUBLIC' as const,
      maxUsers: 200,
      maxDiplomas: 20000,
    },
    {
      name: 'Polytech Douala',
      slug: 'polytech-douala',
      type: 'UNIVERSITY' as const,
      contactEmail: 'info@polytech-douala.cm',
      legalStatus: 'PUBLIC' as const,
      maxUsers: 150,
      maxDiplomas: 15000,
    },
    {
      name: 'Université de Douala',
      slug: 'ud',
      type: 'UNIVERSITY' as const,
      contactEmail: 'info@ud.cm',
      legalStatus: 'PUBLIC' as const,
      maxUsers: 150,
      maxDiplomas: 15000,
    },
    {
      name: 'Université de Glottotechnie',
      slug: 'uglt',
      type: 'UNIVERSITY' as const,
      contactEmail: 'info@uglt.cm',
      legalStatus: 'PRIVATE_IPES' as const,
      maxUsers: 100,
      maxDiplomas: 10000,
    },
  ];

  for (const tenantData of demoTenants) {
    const existing = await db.tenant.findFirst({ where: { slug: tenantData.slug } });
    if (!existing) {
      await db.tenant.create({
        data: {
          ...tenantData,
          parentId: minesup.id,
        },
      });
    }
  }
}
