import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { DiplomaStatus } from '@prisma/client';
import { generateSealHash, generateVerificationCode } from '@/lib/crypto';

// GET /api/diplomas/[id] - Get diploma details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'diploma:read')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    const diploma = await db.diploma.findUnique({
      where: { id },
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
          },
        },
        sealer: {
          select: { id: true, name: true, email: true },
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

    return NextResponse.json({ diploma });
  } catch (error) {
    console.error('Get diploma error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du diplôme' },
      { status: 500 }
    );
  }
}

// PUT /api/diplomas/[id] - Update diploma
export async function PUT(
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

    // Check if diploma exists
    const existingDiploma = await db.diploma.findUnique({ where: { id } });
    if (!existingDiploma) {
      return NextResponse.json({ error: 'Diplôme introuvable' }, { status: 404 });
    }

    // Check access
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== existingDiploma.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Cannot update sealed diplomas
    if (existingDiploma.status !== 'DRAFT' && existingDiploma.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Impossible de modifier un diplôme déjà scellé' },
        { status: 400 }
      );
    }

    const {
      studentName,
      studentFirstName,
      studentLastName,
      gender,
      dateOfBirth,
      placeOfBirth,
      nationality,
      // Notes Licence
      noteL1,
      noteL2,
      noteL3,
      // Notes Master
      noteM1,
      noteM2,
      // Notes Doctorat
      noteD1,
      noteD2,
      noteD3,
      // Résultats
      average,
      entryMention,
      entryYear,
      // Diploma info
      degreeType,
      degreeTypeOther,
      fieldOfStudy,
      specialization,
      option,
      establishment,
      establishmentOther,
      graduationDate,
      session,
      mention,
      gpa,
      credits,
      observations,
      additionalData,
      notes,
      status,
    } = body;

    // Build update data
    const updateData: any = {};
    if (studentName) updateData.studentName = studentName;
    if (studentFirstName !== undefined) updateData.studentFirstName = studentFirstName;
    if (studentLastName !== undefined) updateData.studentLastName = studentLastName;
    if (gender !== undefined) updateData.gender = gender;
    if (dateOfBirth !== undefined) updateData.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
    if (placeOfBirth !== undefined) updateData.placeOfBirth = placeOfBirth;
    if (nationality) updateData.nationality = nationality;
    // Notes Licence
    if (noteL1 !== undefined) updateData.noteL1 = noteL1 ? parseFloat(noteL1) : null;
    if (noteL2 !== undefined) updateData.noteL2 = noteL2 ? parseFloat(noteL2) : null;
    if (noteL3 !== undefined) updateData.noteL3 = noteL3 ? parseFloat(noteL3) : null;
    // Notes Master
    if (noteM1 !== undefined) updateData.noteM1 = noteM1 ? parseFloat(noteM1) : null;
    if (noteM2 !== undefined) updateData.noteM2 = noteM2 ? parseFloat(noteM2) : null;
    // Notes Doctorat
    if (noteD1 !== undefined) updateData.noteD1 = noteD1 ? parseFloat(noteD1) : null;
    if (noteD2 !== undefined) updateData.noteD2 = noteD2 ? parseFloat(noteD2) : null;
    if (noteD3 !== undefined) updateData.noteD3 = noteD3 ? parseFloat(noteD3) : null;
    // Résultats
    if (average !== undefined) updateData.average = average ? parseFloat(average) : null;
    if (entryMention !== undefined) updateData.entryMention = entryMention;
    if (entryYear !== undefined) updateData.entryYear = entryYear ? parseInt(entryYear) : null;
    // Diploma info
    if (degreeType) updateData.degreeType = degreeType;
    if (degreeTypeOther !== undefined) updateData.degreeTypeOther = degreeTypeOther;
    if (fieldOfStudy) updateData.fieldOfStudy = fieldOfStudy;
    if (specialization !== undefined) updateData.specialization = specialization;
    if (option !== undefined) updateData.option = option;
    if (establishment !== undefined) updateData.establishment = establishment;
    if (establishmentOther !== undefined) updateData.establishmentOther = establishmentOther;
    if (graduationDate !== undefined) updateData.graduationDate = graduationDate ? new Date(graduationDate) : null;
    if (session !== undefined) updateData.session = session;
    if (mention !== undefined) updateData.mention = mention;
    if (gpa !== undefined) updateData.gpa = gpa ? parseFloat(gpa) : null;
    if (credits !== undefined) updateData.credits = credits ? parseInt(credits) : null;
    if (observations !== undefined) updateData.observations = observations;
    if (additionalData) updateData.additionalData = additionalData;
    if (notes !== undefined) updateData.notes = notes;
    if (status && ['DRAFT', 'PENDING'].includes(status)) {
      updateData.status = status as DiplomaStatus;
    }

    const diploma = await db.diploma.update({
      where: { id },
      data: updateData,
      include: {
        tenant: { select: { id: true, name: true } },
      },
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: existingDiploma.tenantId,
        userId: user.id,
        diplomaId: id,
        action: 'UPDATE',
        entityType: 'DIPLOMA',
        entityId: id,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ diploma });
  } catch (error) {
    console.error('Update diploma error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour du diplôme' },
      { status: 500 }
    );
  }
}

// DELETE /api/diplomas/[id] - Delete diploma (only drafts)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'diploma:delete')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    // Check if diploma exists
    const diploma = await db.diploma.findUnique({ where: { id } });
    if (!diploma) {
      return NextResponse.json({ error: 'Diplôme introuvable' }, { status: 404 });
    }

    // Check access
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== diploma.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Can only delete drafts
    if (diploma.status !== 'DRAFT') {
      return NextResponse.json(
        { error: 'Seuls les brouillons peuvent être supprimés' },
        { status: 400 }
      );
    }

    await db.diploma.delete({ where: { id } });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: diploma.tenantId,
        userId: user.id,
        action: 'DELETE',
        entityType: 'DIPLOMA',
        entityId: id,
        oldValue: { matricule: diploma.studentMatricule, name: diploma.studentName },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete diploma error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression du diplôme' },
      { status: 500 }
    );
  }
}

// PATCH /api/diplomas/[id] - Seal diploma
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'diploma:seal')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    // Check if diploma exists
    const diploma = await db.diploma.findUnique({
      where: { id },
      include: { tenant: true },
    });

    if (!diploma) {
      return NextResponse.json({ error: 'Diplôme introuvable' }, { status: 404 });
    }

    // Check access
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER') && user.tenantId !== diploma.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Check if already sealed
    if (diploma.status === 'SIGNED' || diploma.status === 'PUBLISHED') {
      return NextResponse.json(
        { error: 'Ce diplôme est déjà scellé' },
        { status: 400 }
      );
    }

    // Generate seal
    const sealHash = generateSealHash({
      matricule: diploma.studentMatricule,
      studentName: diploma.studentName,
      degreeType: diploma.degreeType,
      fieldOfStudy: diploma.fieldOfStudy,
      graduationDate: diploma.graduationDate,
      institutionId: diploma.tenantId,
    });

    const verificationCode = generateVerificationCode();
    const verificationUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/verify/${sealHash}`;

    // Update diploma
    const sealedDiploma = await db.diploma.update({
      where: { id },
      data: {
        sealHash,
        sealAlgorithm: 'SHA-256',
        sealedAt: new Date(),
        sealedBy: user.id,
        verificationCode,
        verificationUrl,
        status: 'SIGNED',
      },
      include: {
        tenant: { select: { id: true, name: true } },
        sealer: { select: { id: true, name: true, email: true } },
      },
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: diploma.tenantId,
        userId: user.id,
        diplomaId: id,
        action: 'SEAL',
        entityType: 'DIPLOMA',
        entityId: id,
        newValue: { sealHash, verificationCode },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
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
