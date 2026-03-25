import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, isSuperAdmin, hasPermission, logAudit } from '@/lib/auth';
import { generateSealHash, generateVerificationCode, generateQRCodeBase64 } from '@/lib/crypto';
import { db } from '@/lib/db';

export async function POST(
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
      include: { tenant: true },
    });

    if (!diploma) {
      return NextResponse.json({ error: 'Diplôme non trouvé' }, { status: 404 });
    }

    // Check access
    if (!isSuperAdmin(user.role) && user.tenantId !== diploma.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Check permission to sign
    if (!hasPermission(user.role, 'sign_diplomas') && !isSuperAdmin(user.role)) {
      return NextResponse.json({ error: 'Accès non autorisé pour sceller' }, { status: 403 });
    }

    // Check if already sealed
    if (diploma.status === 'SIGNED' || diploma.status === 'PUBLISHED') {
      return NextResponse.json(
        { error: 'Ce diplôme est déjà scellé' },
        { status: 400 }
      );
    }

    // Generate seal hash
    const sealHash = generateSealHash({
      id: diploma.id,
      matricule: diploma.studentMatricule,
      studentName: diploma.studentName,
      studentFirstName: diploma.studentFirstName,
      dateOfBirth: diploma.dateOfBirth,
      degreeType: diploma.degreeType,
      fieldOfStudy: diploma.fieldOfStudy,
      graduationDate: diploma.graduationDate,
      mention: diploma.mention,
      tenantId: diploma.tenantId,
    });

    // Generate verification URL
    const verificationCode = generateVerificationCode();
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const verificationUrl = `${baseUrl}/verify/${sealHash}`;

    // Generate QR code as base64
    const qrCodeBase64 = await generateQRCodeBase64(verificationUrl);

    // Update diploma
    const sealedDiploma = await db.diploma.update({
      where: { id },
      data: {
        sealHash,
        sealedAt: new Date(),
        sealedBy: user.id,
        status: 'SIGNED',
        verificationUrl,
        verificationCode,
        qrCodeData: JSON.stringify({
          url: verificationUrl,
          hash: sealHash,
          code: verificationCode,
          qrCodeBase64,
        }),
      },
      include: {
        tenant: {
          select: { id: true, name: true, slug: true },
        },
        sealer: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    await logAudit({
      tenantId: diploma.tenantId,
      userId: user.id,
      action: 'SEAL_DIPLOMA',
      entityType: 'DIPLOMA',
      entityId: id,
      details: { sealHash, studentMatricule: diploma.studentMatricule },
    });

    return NextResponse.json({ diploma: sealedDiploma });
  } catch (error) {
    console.error('Seal diploma error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du scellement du diplôme' },
      { status: 500 }
    );
  }
}
