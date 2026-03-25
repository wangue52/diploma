import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/diplomas/[id]/signatories - Get signatures for a diploma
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

    const diploma = await db.diploma.findUnique({
      where: { id },
      include: {
        signatures: {
          include: {
            signatory: {
              select: {
                id: true,
                name: true,
                title: true,
                signatureImage: true,
                stampImage: true,
                sealImage: true,
                order: true,
              },
            },
          },
          orderBy: { signedAt: 'desc' },
        },
      },
    });

    if (!diploma) {
      return NextResponse.json({ error: 'Diplôme introuvable' }, { status: 404 });
    }

    // Check access
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== diploma.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Get all available signatories for this tenant
    const availableSignatories = await db.signatory.findMany({
      where: {
        tenantId: diploma.tenantId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        title: true,
        order: true,
        signatureImage: true,
        stampImage: true,
        sealImage: true,
      },
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({
      diploma: {
        id: diploma.id,
        studentName: diploma.studentName,
        studentMatricule: diploma.studentMatricule,
        status: diploma.status,
        requiredSignatures: diploma.requiredSignatures,
        signatureCount: diploma.signatureCount,
        allSigned: diploma.allSigned,
      },
      signatures: diploma.signatures,
      availableSignatories,
    });
  } catch (error) {
    console.error('Get diploma signatories error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des signatures' },
      { status: 500 }
    );
  }
}

// POST /api/diplomas/[id]/signatories - Set required signatories for a diploma
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'diploma:update')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { requiredSignatures } = body;

    // Check if diploma exists
    const diploma = await db.diploma.findUnique({ where: { id } });
    if (!diploma) {
      return NextResponse.json({ error: 'Diplôme introuvable' }, { status: 404 });
    }

    // Check access
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== diploma.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Cannot modify signed diplomas
    if (diploma.status !== 'DRAFT' && diploma.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Impossible de modifier les signataires d\'un diplôme déjà signé' },
        { status: 400 }
      );
    }

    // Update diploma
    const updatedDiploma = await db.diploma.update({
      where: { id },
      data: {
        requiredSignatures: requiredSignatures || 2,
      },
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: diploma.tenantId,
        userId: user.id,
        diplomaId: id,
        action: 'SET_REQUIRED_SIGNATURES',
        entityType: 'DIPLOMA',
        entityId: id,
        details: { requiredSignatures },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ diploma: updatedDiploma });
  } catch (error) {
    console.error('Set required signatories error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la définition des signataires' },
      { status: 500 }
    );
  }
}
