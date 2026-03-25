import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole, canManageUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/crypto';

// GET /api/users/[id] - Get user details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'user:read')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    const targetUser = await db.user.findUnique({
      where: { id },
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
        updatedAt: true,
        tenant: {
          select: { id: true, name: true, slug: true, type: true },
        },
      },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 });
    }

    // Check access - can only view users in same tenant or sub-tenants
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== targetUser.tenant?.id) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    return NextResponse.json({ user: targetUser });
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de l\'utilisateur' },
      { status: 500 }
    );
  }
}

// PUT /api/users/[id] - Update user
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

    // Check if target user exists
    const targetUser = await db.user.findUnique({
      where: { id },
      include: { tenant: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 });
    }

    // Check access
    const isSelf = user.id === id;
    const canEdit = hasPermission(user.role, 'user:update') && 
      (isSelf || canManageUser(user.role, targetUser.role));

    if (!canEdit) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    const {
      name,
      firstName,
      lastName,
      role,
      phone,
      avatar,
      isActive,
      password,
      currentPassword,
    } = body;

    // Build update data
    const updateData: any = {};
    if (name) updateData.name = name;
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (phone !== undefined) updateData.phone = phone;
    if (avatar !== undefined) updateData.avatar = avatar;

    // Only admins can change role
    if (role && !isSelf && canManageUser(user.role, targetUser.role)) {
      updateData.role = role;
    }

    // Only admins can deactivate users
    if (isActive !== undefined && !isSelf && hasRequiredRole(user.role, 'USER_MANAGER')) {
      updateData.isActive = isActive;
    }

    // Handle password change
    if (password) {
      if (isSelf) {
        // Self password change requires current password
        if (!currentPassword) {
          return NextResponse.json(
            { error: 'Mot de passe actuel requis' },
            { status: 400 }
          );
        }
        const isValid = await verifyPassword(currentPassword, targetUser.passwordHash);
        if (!isValid) {
          return NextResponse.json(
            { error: 'Mot de passe actuel incorrect' },
            { status: 400 }
          );
        }
      }
      updateData.passwordHash = await hashPassword(password);
    }

    const updatedUser = await db.user.update({
      where: { id },
      data: updateData,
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
        tenant: { select: { id: true, name: true } },
      },
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'UPDATE',
        entityType: 'USER',
        entityId: id,
        oldValue: { id: targetUser.id, email: targetUser.email, name: targetUser.name, role: targetUser.role },
        newValue: updatedUser,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de l\'utilisateur' },
      { status: 500 }
    );
  }
}

// DELETE /api/users/[id] - Soft delete user (deactivate)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'user:delete')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    // Cannot delete self
    if (user.id === id) {
      return NextResponse.json(
        { error: 'Vous ne pouvez pas désactiver votre propre compte' },
        { status: 400 }
      );
    }

    // Check if target user exists
    const targetUser = await db.user.findUnique({ where: { id } });
    if (!targetUser) {
      return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 });
    }

    // Check if manager can delete this user
    if (!canManageUser(user.role, targetUser.role)) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Deactivate user
    await db.user.update({
      where: { id },
      data: { isActive: false },
    });

    // Delete all sessions for this user
    await db.session.deleteMany({ where: { userId: id } });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'DELETE',
        entityType: 'USER',
        entityId: id,
        oldValue: { id: targetUser.id, email: targetUser.email, name: targetUser.name },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la désactivation de l\'utilisateur' },
      { status: 500 }
    );
  }
}
