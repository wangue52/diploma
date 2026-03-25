import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, isSuperAdmin, hasPermission, logAudit } from '@/lib/auth';
import { generateSealHash, generateVerificationCode, generateQRCodeBase64 } from '@/lib/crypto';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Check permission
    if (!hasPermission(user.role, 'sign_diplomas') && !isSuperAdmin(user.role)) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'Liste de diplômes requise' },
        { status: 400 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const results = {
      success: [] as string[],
      failed: [] as { id: string; error: string }[],
    };

    for (const id of ids) {
      try {
        const diploma = await db.diploma.findUnique({
          where: { id },
        });

        if (!diploma) {
          results.failed.push({ id, error: 'Diplôme non trouvé' });
          continue;
        }

        // Check access
        if (!isSuperAdmin(user.role) && user.tenantId !== diploma.tenantId) {
          results.failed.push({ id, error: 'Accès non autorisé' });
          continue;
        }

        // Check if already sealed
        if (diploma.status === 'SIGNED' || diploma.status === 'PUBLISHED') {
          results.failed.push({ id, error: 'Déjà scellé' });
          continue;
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

        const verificationCode = generateVerificationCode();
        const verificationUrl = `${baseUrl}/verify/${sealHash}`;

        // Generate QR code as base64
        const qrCodeBase64 = await generateQRCodeBase64(verificationUrl);

        // Update diploma
        await db.diploma.update({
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
        });

        await logAudit({
          tenantId: diploma.tenantId,
          userId: user.id,
          action: 'BATCH_SEAL_DIPLOMA',
          entityType: 'DIPLOMA',
          entityId: id,
          details: { sealHash },
        });

        results.success.push(id);
      } catch (err) {
        results.failed.push({ id, error: 'Erreur interne' });
      }
    }

    return NextResponse.json({
      success: true,
      sealed: results.success.length,
      failed: results.failed.length,
      details: results,
    });
  } catch (error) {
    console.error('Batch seal error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du scellement en lot' },
      { status: 500 }
    );
  }
}

