import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/signatories - List all signatories (users with OFFICIAL_SIGNATORY role or Signatory profile)
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Get all signatories with their user info
    const signatories = await db.signatory.findMany({
      where: {
        isActive: true,
      },
      include: {
        user: {
          select: { 
            id: true, 
            name: true, 
            email: true, 
            role: true, 
            isActive: true,
            tenant: {
              select: { id: true, name: true }
            }
          }
        },
        _count: {
          select: { signatures: true }
        }
      },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json(signatories);
  } catch (error) {
    console.error('Get signatories error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des signataires' },
      { status: 500 }
    );
  }
}

// POST /api/signatories - Create signatory profile for an existing user
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'user:update') && !hasRequiredRole(user.role, 'RECTOR')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const body = await request.json();
    const {
      userId,     // Required: existing user ID
      title,      // Required: title (Recteur, Directeur, etc.)
      signatureImage,
      stampImage,
      sealImage,
      position,
      order,
      canSignBatch,
      requirePassword,
    } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { error: 'L\'ID utilisateur est requis' },
        { status: 400 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: 'Le titre est requis (ex: Recteur, Directeur, Doyen)' },
        { status: 400 }
      );
    }

    // Check if user exists
    const targetUser = await db.user.findUnique({
      where: { id: userId },
      include: { tenant: true }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'Utilisateur introuvable' },
        { status: 404 }
      );
    }

    // NOTE: Un même utilisateur peut avoir plusieurs profils de signataire
    // (différents contextes, titres, ou utilisations)
    // Pas de vérification de doublon sur userId

    // Update user role to OFFICIAL_SIGNATORY if not already
    const updatedUser = targetUser.role !== 'OFFICIAL_SIGNATORY' 
      ? await db.user.update({
          where: { id: userId },
          data: { role: 'OFFICIAL_SIGNATORY' }
        })
      : targetUser;

    // Create signatory profile
    const signatory = await db.signatory.create({
      data: {
        userId,
        title,
        signatureImage,
        stampImage,
        sealImage,
        position,
        order: order || 1,
        canSignBatch: canSignBatch ?? true,
        requirePassword: requirePassword ?? false,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true }
        }
      }
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: targetUser.tenantId,
        userId: user.id,
        action: 'CREATE_SIGNATORY',
        entityType: 'SIGNATORY',
        entityId: signatory.id,
        newValue: { 
          title, 
          linkedUserId: userId,
          linkedUserName: targetUser.name
        },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ 
      signatory,
      message: `Profil de signataire créé pour ${targetUser.name}`
    }, { status: 201 });
  } catch (error) {
    console.error('Create signatory error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création du signataire' },
      { status: 500 }
    );
  }
}

