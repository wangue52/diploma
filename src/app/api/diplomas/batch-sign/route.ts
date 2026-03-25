import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { generateSealHash, generateVerificationCode } from '@/lib/crypto';
import { db } from '@/lib/db';

// POST /api/diplomas/batch-sign - Sign multiple diplomas as a signatory
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const { diplomaIds, signatoryId, notes } = body;

    if (!diplomaIds || !Array.isArray(diplomaIds) || diplomaIds.length === 0) {
      return NextResponse.json(
        { error: 'Liste de diplômes requise' },
        { status: 400 }
      );
    }

    // Find the signatory
    let signatory = await db.signatory.findUnique({
      where: { id: signatoryId },
    });

    // If no signatoryId provided, try to find signatory linked to current user
    if (!signatoryId && user) {
      signatory = await db.signatory.findFirst({
        where: { userId: user.id },
      });
    }

    if (!signatory) {
      return NextResponse.json(
        { error: 'Signataire introuvable. Veuillez sélectionner un signataire.' },
        { status: 400 }
      );
    }

    // Check if signatory is active
    if (!signatory.isActive) {
      return NextResponse.json(
        { error: 'Ce signataire est inactif' },
        { status: 400 }
      );
    }

    // Check access - must be admin or the signatory themselves
    const isAdmin = hasPermission(user.role, 'diploma:seal');
    const isSelf = signatory.userId === user.id || signatoryId === signatory.id;
    
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Check if signatory has required images - MUST have BOTH signature AND stamp/seal
    const hasSignature = !!signatory.signatureImage;
    const hasStampOrSeal = !!signatory.stampImage || !!signatory.sealImage;
    
    if (!hasSignature) {
      return NextResponse.json(
        { error: '⚠️ Ce signataire n\'a pas encore importé sa signature. Veuillez importer la signature avant de signer.', requiresSignature: true },
        { status: 400 }
      );
    }
    
    if (!hasStampOrSeal) {
      return NextResponse.json(
        { error: '⚠️ Ce signataire n\'a pas encore importé son sceau/cachet. Veuillez importer le sceau avant de signer.', requiresStamp: true },
        { status: 400 }
      );
    }

    const results = {
      success: [] as any[],
      alreadySigned: [] as any[],
      failed: [] as any[],
    };

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    for (const diplomaId of diplomaIds) {
      try {
        const diploma = await db.diploma.findUnique({
          where: { id: diplomaId },
          include: {
            signatures: {
              where: { signatoryId: signatory!.id },
            },
          },
        });

        if (!diploma) {
          results.failed.push({ diplomaId, error: 'Diplôme non trouvé' });
          continue;
        }

        // Check access
        if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== diploma.tenantId) {
          results.failed.push({ diplomaId, error: 'Accès non autorisé' });
          continue;
        }

        // Check if already signed by this signatory
        if (diploma.signatures.length > 0) {
          results.alreadySigned.push({
            diplomaId,
            matricule: diploma.studentMatricule,
            name: diploma.studentName,
            signedAt: diploma.signatures[0].signedAt,
          });
          continue;
        }

        // Create signature record
        const signature = await db.diplomaSignature.create({
          data: {
            diplomaId,
            signatoryId: signatory!.id,
            signatureData: signatory!.signatureImage,
            stampData: signatory!.stampImage || signatory!.sealImage,
            notes,
            ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
          },
        });

        // Update diploma signature count
        const newSignatureCount = diploma.signatureCount + 1;
        const allSigned = newSignatureCount >= diploma.requiredSignatures;

        // If all signatures collected, seal the diploma
        let sealHash = diploma.sealHash;
        let verificationCode = diploma.verificationCode;
        let verificationUrl = diploma.verificationUrl;

        if (allSigned && !diploma.sealHash) {
          sealHash = generateSealHash({
            matricule: diploma.studentMatricule,
            studentName: diploma.studentName,
            degreeType: diploma.degreeType,
            fieldOfStudy: diploma.fieldOfStudy,
            graduationDate: diploma.graduationDate,
            institutionId: diploma.tenantId,
          });
          verificationCode = generateVerificationCode();
          verificationUrl = `${baseUrl}/verify/${sealHash}`;
        }

        // Update diploma
        await db.diploma.update({
          where: { id: diplomaId },
          data: {
            signatureCount: newSignatureCount,
            allSigned,
            sealHash,
            verificationCode,
            verificationUrl,
            sealedAt: allSigned ? new Date() : diploma.sealedAt,
            sealedBy: allSigned ? user.id : diploma.sealedBy,
            status: allSigned ? 'SIGNED' : diploma.status,
            qrCodeData: allSigned ? JSON.stringify({
              url: verificationUrl,
              hash: sealHash,
              code: verificationCode,
            }) : diploma.qrCodeData,
          },
        });

        // Update signatory signed count
        await db.signatory.update({
          where: { id: signatory!.id },
          data: { signedCount: { increment: 1 } },
        });

        // Log action
        await db.auditLog.create({
          data: {
            tenantId: diploma.tenantId,
            userId: user.id,
            diplomaId,
            action: 'SIGN_DIPLOMA',
            entityType: 'DIPLOMA',
            entityId: diplomaId,
            details: {
              signatoryId: signatory!.id,
              signatoryName: signatory!.name,
              signatoryTitle: signatory!.title,
              allSigned,
            },
            ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
          },
        });

        results.success.push({
          diplomaId,
          matricule: diploma.studentMatricule,
          name: diploma.studentName,
          allSigned,
        });

      } catch (err: any) {
        results.failed.push({ diplomaId, error: err.message || 'Erreur interne' });
      }
    }

    return NextResponse.json({
      success: true,
      signatory: {
        id: signatory.id,
        name: signatory.name,
        title: signatory.title,
      },
      summary: {
        total: diplomaIds.length,
        signed: results.success.length,
        alreadySigned: results.alreadySigned.length,
        failed: results.failed.length,
      },
      details: results,
    });
  } catch (error: any) {
    console.error('Batch sign error:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la signature en lot' },
      { status: 500 }
    );
  }
}
