import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, canManageUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { hashPassword, generateRandomPassword } from '@/lib/crypto';

// POST /api/users/[id]/regenerate-password - Generate new password for a user
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'user:update')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    // Get target user
    const targetUser = await db.user.findUnique({
      where: { id },
      include: { tenant: true }
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Check if current user can manage this user
    if (!canManageUser(user.role, targetUser.role)) {
      return NextResponse.json(
        { error: 'Vous ne pouvez pas modifier cet utilisateur' },
        { status: 403 }
      );
    }

    // Generate new password
    const newPassword = generateRandomPassword(12);
    const passwordHash = await hashPassword(newPassword);

    // Update user password
    await db.user.update({
      where: { id },
      data: { passwordHash }
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: targetUser.tenantId,
        userId: user.id,
        action: 'REGENERATE_PASSWORD',
        entityType: 'USER',
        entityId: targetUser.id,
        details: { userEmail: targetUser.email },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      }
    });

    return NextResponse.json({
      success: true,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        tenant: targetUser.tenant
      },
      newPassword
    });
  } catch (error) {
    console.error('Regenerate password error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la régénération du mot de passe' },
      { status: 500 }
    );
  }
}
