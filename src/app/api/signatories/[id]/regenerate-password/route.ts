import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { hashPassword, generateRandomPassword } from '@/lib/crypto';

// POST /api/signatories/[id]/regenerate-password - Regenerate signatory password
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Only admins and rectors can regenerate passwords
    if (!hasRequiredRole(user.role, 'RECTOR')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    // Find signatory with user
    const signatory = await db.signatory.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, isActive: true }
        },
        tenant: {
          select: { id: true, name: true, slug: true }
        }
      }
    });

    if (!signatory) {
      return NextResponse.json({ error: 'Signataire introuvable' }, { status: 404 });
    }

    // Check access
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== signatory.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Check if signatory has a user account
    if (!signatory.userId || !signatory.user) {
      return NextResponse.json(
        { error: 'Ce signataire n\'a pas de compte utilisateur associé' },
        { status: 400 }
      );
    }

    // Generate new password
    const newPassword = generateRandomPassword(12);
    const passwordHash = await hashPassword(newPassword);

    // Update user password
    await db.user.update({
      where: { id: signatory.userId },
      data: { passwordHash }
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: signatory.tenantId,
        userId: user.id,
        action: 'REGENERATE_PASSWORD',
        entityType: 'SIGNATORY',
        entityId: id,
        details: {
          signatoryName: signatory.name,
          userEmail: signatory.user.email
        },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    // Return new credentials (only shown once!)
    return NextResponse.json({
      success: true,
      credentials: {
        email: signatory.user.email,
        password: newPassword,
        message: '⚠️ Nouveau mot de passe généré. Ces identifiants ne seront plus jamais affichés.'
      }
    });
  } catch (error) {
    console.error('Regenerate password error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la régénération du mot de passe' },
      { status: 500 }
    );
  }
}
