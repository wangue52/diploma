import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/signatories/[id]/pending-diplomas - Get diplomas pending signature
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

    // Get signatory
    const signatory = await db.signatory.findUnique({
      where: { id },
    });

    if (!signatory) {
      return NextResponse.json({ error: 'Signataire introuvable' }, { status: 404 });
    }

    // Check access
    const isLinkedUser = signatory.userId === user.id;
    const canSignOthers = hasRequiredRole(user.role, 'RECTOR') || hasRequiredRole(user.role, 'SYSTEM_OWNER');

    if (!isLinkedUser && !canSignOthers) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    if (signatory.tenantId !== user.tenantId && !hasRequiredRole(user.role, 'SYSTEM_OWNER')) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Get diplomas that need signature from this signatory
    const pendingDiplomas = await db.diploma.findMany({
      where: {
        tenantId: signatory.tenantId,
        status: { in: ['DRAFT', 'PENDING'] },
        NOT: {
          signatures: {
            some: {
              signatoryId: id
            }
          }
        }
      },
      select: {
        id: true,
        studentMatricule: true,
        studentName: true,
        degreeType: true,
        fieldOfStudy: true,
        specialization: true,
        mention: true,
        average: true,
        graduationDate: true,
        status: true,
        signatureCount: true,
        requiredSignatures: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    // Get already signed diplomas by this signatory (recent)
    const signedDiplomas = await db.diplomaSignature.findMany({
      where: {
        signatoryId: id,
      },
      include: {
        diploma: {
          select: {
            id: true,
            studentMatricule: true,
            studentName: true,
            degreeType: true,
            fieldOfStudy: true,
            status: true,
          }
        }
      },
      orderBy: { signedAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({
      signatory: {
        id: signatory.id,
        name: signatory.name,
        title: signatory.title,
        signedCount: signatory.signedCount,
        canSignBatch: signatory.canSignBatch,
        hasSignature: !!signatory.signatureImage,
        hasStamp: !!signatory.stampImage || !!signatory.sealImage,
      },
      pendingDiplomas,
      recentSignatures: signedDiplomas.map(s => ({
        signatureId: s.id,
        signedAt: s.signedAt,
        ...s.diploma
      })),
      stats: {
        totalPending: pendingDiplomas.length,
        totalSigned: signatory.signedCount,
      }
    });

  } catch (error) {
    console.error('Get pending diplomas error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des diplômes en attente' },
      { status: 500 }
    );
  }
}
