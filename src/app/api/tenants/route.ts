import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { UserRole, TenantStatus, TenantType, LegalStatus } from '@prisma/client';

// GET /api/tenants - List tenants
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as TenantStatus | null;
    const type = searchParams.get('type') as TenantType | null;
    const parentId = searchParams.get('parentId');

    // Build where clause based on user role
    let whereClause: any = { isActive: true };

    if (status) whereClause.status = status;
    if (type) whereClause.type = type;
    if (parentId) whereClause.parentId = parentId;

    // Non-super admins can only see their tenant and children
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER')) {
      const userTenant = await db.tenant.findUnique({
        where: { id: user.tenantId },
        include: { children: true },
      });

      if (userTenant) {
        const childIds = userTenant.children.map(c => c.id);
        whereClause.OR = [
          { id: user.tenantId },
          { parentId: user.tenantId },
          { id: { in: childIds } },
        ];
      }
    }

    const tenants = await db.tenant.findMany({
      where: whereClause,
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: { select: { id: true, name: true, slug: true } },
        _count: {
          select: { users: true, diplomas: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ tenants });
  } catch (error) {
    console.error('Get tenants error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des tenants' },
      { status: 500 }
    );
  }
}

// POST /api/tenants - Create tenant
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER')) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name,
      slug,
      type,
      description,
      logoUrl,
      contactEmail,
      contactPhone,
      legalStatus,
      registrationNumber,
      parentId,
      maxUsers = 100,
      maxDiplomas = 5000,
      storageQuotaMb = 5000,
      address,
      city,
      country,
    } = body;

    // Validate required fields
    if (!name || !slug || !type || !contactEmail || !legalStatus) {
      return NextResponse.json(
        { error: 'Champs requis manquants' },
        { status: 400 }
      );
    }

    // Check slug uniqueness
    const existingSlug = await db.tenant.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json(
        { error: 'Ce slug est déjà utilisé' },
        { status: 400 }
      );
    }

    // Validate parent exists if provided
    if (parentId) {
      const parent = await db.tenant.findUnique({ where: { id: parentId } });
      if (!parent) {
        return NextResponse.json(
          { error: 'Tenant parent introuvable' },
          { status: 400 }
        );
      }
    }

    const tenant = await db.tenant.create({
      data: {
        name,
        slug,
        type: type as TenantType,
        description,
        logoUrl,
        contactEmail,
        contactPhone,
        legalStatus: legalStatus as LegalStatus,
        registrationNumber,
        parentId,
        maxUsers,
        maxDiplomas,
        storageQuotaMb,
        address,
        city,
        country,
      },
      include: {
        parent: { select: { id: true, name: true } },
      },
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'CREATE',
        entityType: 'TENANT',
        entityId: tenant.id,
        newValue: tenant,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ tenant }, { status: 201 });
  } catch (error) {
    console.error('Create tenant error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création du tenant' },
      { status: 500 }
    );
  }
}
