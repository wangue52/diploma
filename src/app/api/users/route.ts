import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole, canManageUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { UserRole } from '@prisma/client';
import { hashPassword } from '@/lib/crypto';

// GET /api/users - List users
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'user:read')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const role = searchParams.get('role') as UserRole | null;
    const isActive = searchParams.get('isActive');

    // Build where clause
    let whereClause: any = {};

    // Non-super admins can only see users in their tenant
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER')) {
      whereClause.tenantId = user.tenantId;
    } else if (tenantId) {
      whereClause.tenantId = tenantId;
    }

    if (role) whereClause.role = role;
    if (isActive !== null) whereClause.isActive = isActive === 'true';

    const users = await db.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        name: true,
        firstName: true,
        lastName: true,
        role: true,
        phone: true,
        avatar: true,
        isActive: true,
        lastLoginAt: true,
        loginCount: true,
        createdAt: true,
        tenant: {
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des utilisateurs' },
      { status: 500 }
    );
  }
}

// POST /api/users - Create user
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'user:create')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const body = await request.json();
    const {
      email,
      password,
      name,
      firstName,
      lastName,
      role,
      phone,
      tenantId,
    } = body;

    // Validate required fields
    if (!email || !password || !name || !role) {
      return NextResponse.json(
        { error: 'Champs requis manquants' },
        { status: 400 }
      );
    }

    // Check if manager can create user with this role
    if (!canManageUser(user.role, role as UserRole)) {
      return NextResponse.json(
        { error: 'Vous ne pouvez pas créer un utilisateur avec ce rôle' },
        { status: 403 }
      );
    }

    // Check email uniqueness
    const existingUser = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      return NextResponse.json(
        { error: 'Cet email est déjà utilisé' },
        { status: 400 }
      );
    }

    // Determine tenant
    const targetTenantId = hasRequiredRole(user.role, 'SYSTEM_OWNER') && tenantId 
      ? tenantId 
      : user.tenantId;

    // Check tenant quota
    const tenant = await db.tenant.findUnique({
      where: { id: targetTenantId },
      include: { _count: { select: { users: true } } },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant introuvable' }, { status: 404 });
    }

    if (tenant._count.users >= tenant.maxUsers) {
      return NextResponse.json(
        { error: 'Quota d\'utilisateurs atteint pour ce tenant' },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    const newUser = await db.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        name,
        firstName,
        lastName,
        role: role as UserRole,
        phone,
        tenantId: targetTenantId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        firstName: true,
        lastName: true,
        role: true,
        phone: true,
        isActive: true,
        createdAt: true,
        tenant: { select: { id: true, name: true } },
      },
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: targetTenantId,
        userId: user.id,
        action: 'CREATE',
        entityType: 'USER',
        entityId: newUser.id,
        newValue: newUser,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ user: newUser }, { status: 201 });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création de l\'utilisateur' },
      { status: 500 }
    );
  }
}
