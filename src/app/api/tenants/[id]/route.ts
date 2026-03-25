import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { TenantStatus } from '@prisma/client';

// GET /api/tenants/[id] - Get tenant details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { id } = await params;

    const tenant = await db.tenant.findUnique({
      where: { id },
      include: {
        parent: { select: { id: true, name: true, slug: true, type: true } },
        children: {
          select: { id: true, name: true, slug: true, type: true, status: true },
          where: { isActive: true },
        },
        users: {
          select: { id: true, name: true, email: true, role: true, isActive: true },
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        signatories: { where: { isActive: true } },
        _count: {
          select: { users: true, diplomas: true, children: true },
        },
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant introuvable' }, { status: 404 });
    }

    // Check access
    const canAccess = 
      hasRequiredRole(user.role, 'SYSTEM_OWNER') || 
      user.tenantId === id || 
      user.tenantId === tenant.parentId;

    if (!canAccess) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    return NextResponse.json({ tenant });
  } catch (error) {
    console.error('Get tenant error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du tenant' },
      { status: 500 }
    );
  }
}

// PUT /api/tenants/[id] - Update tenant
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    // Check if tenant exists
    const existingTenant = await db.tenant.findUnique({ where: { id } });
    if (!existingTenant) {
      return NextResponse.json({ error: 'Tenant introuvable' }, { status: 404 });
    }

    // Check access
    const canEdit = 
      hasRequiredRole(user.role, 'SYSTEM_OWNER') ||
      (hasRequiredRole(user.role, 'INSTITUTION_ADMIN') && user.tenantId === id);

    if (!canEdit) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    const {
      name,
      description,
      logoUrl,
      contactEmail,
      contactPhone,
      status,
      maxUsers,
      maxDiplomas,
      storageQuotaMb,
      securityConfig,
      address,
      city,
      country,
    } = body;

    // Build update data
    const updateData: any = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (logoUrl !== undefined) updateData.logoUrl = logoUrl;
    if (contactEmail) updateData.contactEmail = contactEmail;
    if (contactPhone !== undefined) updateData.contactPhone = contactPhone;
    if (status) updateData.status = status as TenantStatus;
    if (maxUsers) updateData.maxUsers = maxUsers;
    if (maxDiplomas) updateData.maxDiplomas = maxDiplomas;
    if (storageQuotaMb) updateData.storageQuotaMb = storageQuotaMb;
    if (securityConfig) updateData.securityConfig = securityConfig;
    if (address !== undefined) updateData.address = address;
    if (city !== undefined) updateData.city = city;
    if (country) updateData.country = country;

    const tenant = await db.tenant.update({
      where: { id },
      data: updateData,
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'UPDATE',
        entityType: 'TENANT',
        entityId: id,
        oldValue: existingTenant,
        newValue: tenant,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ tenant });
  } catch (error) {
    console.error('Update tenant error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour du tenant' },
      { status: 500 }
    );
  }
}

// DELETE /api/tenants/[id] - Soft delete tenant
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    // Check if tenant exists
    const existingTenant = await db.tenant.findUnique({
      where: { id },
      include: { _count: { select: { children: true } } },
    });

    if (!existingTenant) {
      return NextResponse.json({ error: 'Tenant introuvable' }, { status: 404 });
    }

    // Prevent deletion of tenants with children
    if (existingTenant._count.children > 0) {
      return NextResponse.json(
        { error: 'Impossible de supprimer un tenant avec des sous-tenants' },
        { status: 400 }
      );
    }

    // Soft delete
    const tenant = await db.tenant.update({
      where: { id },
      data: {
        isActive: false,
        status: 'INACTIVE',
      },
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'DELETE',
        entityType: 'TENANT',
        entityId: id,
        oldValue: existingTenant,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ success: true, tenant });
  } catch (error) {
    console.error('Delete tenant error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression du tenant' },
      { status: 500 }
    );
  }
}
