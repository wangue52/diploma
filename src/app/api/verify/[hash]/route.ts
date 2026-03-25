import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/verify/[hash] - Verify diploma by seal hash, verification code, or matricule (PUBLIC)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ hash: string }> }
) {
  try {
    const { hash } = await params;

    if (!hash || hash.length < 4) {
      return NextResponse.json(
        { error: 'Code de vérification invalide (minimum 4 caractères)' },
        { status: 400 }
      );
    }

    const searchCode = hash.trim().toUpperCase();

    // Find diploma by seal hash, verification code, or matricule
    const diploma = await db.diploma.findFirst({
      where: {
        OR: [
          { sealHash: hash },
          { verificationCode: searchCode },
          { verificationCode: { contains: searchCode } },
          { studentMatricule: { contains: searchCode.replace(/[^A-Z0-9]/g, '') } },
          { studentMatricule: { equals: searchCode.replace(/[^A-Z0-9]/g, '') } },
        ],
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
            type: true,
            logoUrl: true,
            contactEmail: true,
            address: true,
            city: true,
            country: true,
            legalStatus: true,
          },
        },
        sealer: {
          select: { name: true },
        },
        signatures: {
          where: { isValid: true },
          include: {
            signatory: {
              select: { name: true, title: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!diploma) {
      return NextResponse.json(
        { error: 'Aucun diplôme trouvé avec ce code', verified: false },
        { status: 404 }
      );
    }

    // Check if diploma is valid (signed or published, not revoked)
    const isValid = diploma.status === 'SIGNED' || diploma.status === 'PUBLISHED';

    // Log verification for traceability
    await db.auditLog.create({
      data: {
        tenantId: diploma.tenantId,
        action: 'VERIFY',
        entityType: 'DIPLOMA',
        entityId: diploma.id,
        details: {
          method: 'public_verification',
          searchCode: searchCode.substring(0, 8) + '...',
          result: isValid ? 'valid' : 'invalid',
          ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    }).catch(() => {}); // Ignore errors

    // Return verification result
    return NextResponse.json({
      verified: isValid,
      diploma: {
        id: diploma.id,
        studentMatricule: diploma.studentMatricule,
        studentName: diploma.studentName,
        studentFirstName: diploma.studentFirstName,
        studentLastName: diploma.studentLastName,
        dateOfBirth: diploma.dateOfBirth,
        placeOfBirth: diploma.placeOfBirth,
        nationality: diploma.nationality,
        degreeType: diploma.degreeType,
        fieldOfStudy: diploma.fieldOfStudy,
        specialization: diploma.specialization,
        graduationDate: diploma.graduationDate,
        mention: diploma.mention,
        average: diploma.average,
        sealHash: diploma.sealHash,
        sealedAt: diploma.sealedAt,
        verificationCode: diploma.verificationCode,
        status: diploma.status,
        signatureCount: diploma.signatureCount,
        requiredSignatures: diploma.requiredSignatures,
        institution: {
          name: diploma.tenant.name,
          type: diploma.tenant.type,
          logoUrl: diploma.tenant.logoUrl,
          address: diploma.tenant.address,
          city: diploma.tenant.city,
          country: diploma.tenant.country,
          legalStatus: diploma.tenant.legalStatus,
        },
        sealer: diploma.sealer?.name || 'Système',
        signatures: diploma.signatures.map(s => ({
          signatoryName: s.signatory.name,
          signatoryTitle: s.signatory.title,
          signedAt: s.signedAt
        }))
      },
      message: isValid
        ? '✓ Diplôme authentifié avec succès'
        : '⚠ Ce diplôme n\'est pas encore validé ou a été révoqué',
    });
  } catch (error) {
    console.error('Verify diploma error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la vérification', verified: false },
      { status: 500 }
    );
  }
}
