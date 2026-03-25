// src/app/api/diplomas/[id]/pdf/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, isSuperAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateDiplomaPDF } from '@/lib/pdf-playwright';
import type { StudentDiplomaData } from '@/lib/crypto';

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

    // Récupérer le diplôme avec toutes les relations nécessaires
    const diploma = await db.diploma.findUnique({
      where: { id },
      include: {
        tenant: true,
        signatures: {
          include: {
            signatory: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
          orderBy: { signedAt: 'asc' },
        },
      },
    });

    if (!diploma) {
      return NextResponse.json({ error: 'Diplôme non trouvé' }, { status: 404 });
    }

    // Vérifier les droits d'accès
    if (!isSuperAdmin(user.role) && user.tenantId !== diploma.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Vérifier que le diplôme est signé ou publié
    if (!['SIGNED', 'PUBLISHED'].includes(diploma.status)) {
      return NextResponse.json(
        { error: 'Le diplôme doit être signé pour générer un PDF' },
        { status: 400 }
      );
    }

    // Construire l'objet student selon StudentDiplomaData
    const student: StudentDiplomaData = {
      N: 1, // À adapter si vous avez un champ numéro
      NOM: diploma.studentName,
      GENRE: (diploma.gender as 'M' | 'F') || 'M',
      MATRICULE: diploma.studentMatricule,
      DATE_NAIS: diploma.dateOfBirth?.toISOString().split('T')[0] || '',
      LIEU_NAIS: diploma.placeOfBirth || '',
      L1: diploma.noteL1 ?? undefined,
      L2: diploma.noteL2 ?? undefined,
      L3: diploma.noteL3 ?? undefined,
      M1: diploma.noteM1 ?? undefined,
      M2: diploma.noteM2 ?? undefined,
      D1: diploma.noteD1 ?? undefined,
      D2: diploma.noteD2 ?? undefined,
      D3: diploma.noteD3 ?? undefined,
      MOYENNE: diploma.average ?? undefined,
      MENTION: diploma.mention || 'Passable',
      MENTION_A_NTREE: diploma.entryMention || '',
      ENTREE: diploma.entryYear || new Date().getFullYear(),
      FILIERE: diploma.fieldOfStudy,
      SPECIALITE: diploma.specialization || '',
      OPTION: diploma.option || '',
      DATE_JURY: diploma.graduationDate?.toISOString().split('T')[0] || '',
      SESSION: diploma.session || '',
      ETABLISSEMENT: diploma.establishment || diploma.tenant.name,
      ETABLISSEMENT_A: diploma.establishmentOther || '',
      DIPLOME: diploma.degreeType,
      DIPLOME_A: diploma.degreeTypeOther || '',
    };

    // Préparer les signataires
    const signatories = diploma.signatures.map(s => ({
      id: s.signatory.id,
      name: s.signatory.user?.name || 'Signataire',
      title: s.signatory.title,
      signatureImage: s.signatureData || s.signatory.signatureImage,
      stampImage: s.stampData || s.signatory.stampImage,
      sealImage: s.signatory.sealImage,
      order: s.signatory.order,
    }));

    // URL de vérification
    const verificationUrl = diploma.verificationUrl || 
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/verify/${diploma.verificationCode || diploma.id}`;

    // Générer le PDF
    const pdfBuffer = await generateDiplomaPDF({
      student,
      tenant: diploma.tenant,
      signatories,
      verificationUrl,
    });

    // Journalisation
    await db.auditLog.create({
      data: {
        tenantId: diploma.tenantId,
        userId: user.id,
        action: 'GENERATE_PDF',
        entityType: 'DIPLOMA',
        entityId: diploma.id,
        details: {
          studentName: diploma.studentName,
          matricule: diploma.studentMatricule,
        },
      },
    });

    // Retourner le PDF
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="diplome-${diploma.studentMatricule}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Generate PDF error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération du PDF' },
      { status: 500 }
    );
  }
}