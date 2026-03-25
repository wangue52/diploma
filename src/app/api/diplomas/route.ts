import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { DiplomaStatus } from '@prisma/client';

// GET /api/diplomas - List diplomas
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'diploma:read')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const status = searchParams.get('status') as DiplomaStatus | null;
    const studentMatricule = searchParams.get('studentMatricule');
    const studentName = searchParams.get('studentName');
    const degreeType = searchParams.get('degreeType');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '100');
    const skip = (page - 1) * limit;

    // Build where clause
    let whereClause: any = {};

    // Non-super admins can only see diplomas in their tenant
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER')) {
      whereClause.tenantId = user.tenantId;
    } else if (tenantId) {
      whereClause.tenantId = tenantId;
    }

    if (status) whereClause.status = status;
    if (studentMatricule) {
      whereClause.studentMatricule = { contains: studentMatricule };
    }
    if (studentName) {
      whereClause.studentName = { contains: studentName };
    }
    if (degreeType) whereClause.degreeType = degreeType;

    const diplomas = await db.diploma.findMany({
      where: whereClause,
      select: {
        id: true,
        studentMatricule: true,
        studentName: true,
        studentFirstName: true,
        studentLastName: true,
        gender: true,
        dateOfBirth: true,
        placeOfBirth: true,
        nationality: true,
        // Notes Licence
        noteL1: true,
        noteL2: true,
        noteL3: true,
        // Notes Master
        noteM1: true,
        noteM2: true,
        // Notes Doctorat
        noteD1: true,
        noteD2: true,
        noteD3: true,
        // Résultats
        average: true,
        entryMention: true,
        entryYear: true,
        // Diploma info
        degreeType: true,
        degreeTypeOther: true,
        fieldOfStudy: true,
        specialization: true,
        option: true,
        establishment: true,
        establishmentOther: true,
        graduationDate: true,
        session: true,
        mention: true,
        gpa: true,
        credits: true,
        observations: true,
        // Sealing
        sealHash: true,
        sealedAt: true,
        status: true,
        verificationCode: true,
        createdAt: true,
        tenant: {
          select: { id: true, name: true, slug: true },
        },
        sealer: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    return NextResponse.json(diplomas);
  } catch (error) {
    console.error('Get diplomas error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des diplômes' },
      { status: 500 }
    );
  }
}

// POST /api/diplomas - Create diploma
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'diploma:create')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const body = await request.json();
    console.log('Diploma creation request body:', JSON.stringify(body, null, 2));
    
    const {
      studentMatricule,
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
      tenantId,
      additionalData,
      notes,
      // Signatories
      selectedSignatoryIds,
      requiredSignatures,
    } = body;

    // Validate required fields
    if (!studentMatricule || !studentName || !degreeType || !fieldOfStudy) {
      const missing: string[] = [];
      if (!studentMatricule) missing.push('matricule');
      if (!studentName) missing.push('nom');
      if (!degreeType) missing.push('type diplôme');
      if (!fieldOfStudy) missing.push('filière');
      
      console.error('Missing required fields:', missing);
      return NextResponse.json(
        { error: `Champs requis manquants: ${missing.join(', ')}` },
        { status: 400 }
      );
    }

    // Determine tenant
    const targetTenantId = hasRequiredRole(user.role, 'SYSTEM_OWNER') && tenantId
      ? tenantId
      : user.tenantId;

    // Check tenant exists and quota
    const tenant = await db.tenant.findUnique({
      where: { id: targetTenantId },
      include: { _count: { select: { diplomas: true } } },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant introuvable' }, { status: 404 });
    }

    if (tenant._count.diplomas >= tenant.maxDiplomas) {
      return NextResponse.json(
        { error: 'Quota de diplômes atteint pour ce tenant' },
        { status: 400 }
      );
    }

    // Check matricule uniqueness within tenant
    const existingDiploma = await db.diploma.findFirst({
      where: {
        tenantId: targetTenantId,
        studentMatricule,
      },
    });

    if (existingDiploma) {
      return NextResponse.json(
        { error: 'Un diplôme avec ce matricule existe déjà' },
        { status: 400 }
      );
    }

    const diploma = await db.diploma.create({
      data: {
        studentMatricule,
        studentName,
        studentFirstName,
        studentLastName,
        gender,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        placeOfBirth,
        nationality: nationality || 'Camerounaise',
        // Notes Licence
        noteL1: noteL1 ? parseFloat(noteL1) : null,
        noteL2: noteL2 ? parseFloat(noteL2) : null,
        noteL3: noteL3 ? parseFloat(noteL3) : null,
        // Notes Master
        noteM1: noteM1 ? parseFloat(noteM1) : null,
        noteM2: noteM2 ? parseFloat(noteM2) : null,
        // Notes Doctorat
        noteD1: noteD1 ? parseFloat(noteD1) : null,
        noteD2: noteD2 ? parseFloat(noteD2) : null,
        noteD3: noteD3 ? parseFloat(noteD3) : null,
        // Résultats
        average: average ? parseFloat(average) : null,
        entryMention,
        entryYear: entryYear ? parseInt(entryYear) : null,
        // Diploma info
        degreeType,
        degreeTypeOther,
        fieldOfStudy,
        specialization,
        option,
        establishment,
        establishmentOther,
        graduationDate: graduationDate ? new Date(graduationDate) : null,
        session,
        mention,
        gpa: gpa ? parseFloat(gpa) : (average ? parseFloat(average) : null),
        credits: credits ? parseInt(credits) : null,
        observations,
        tenantId: targetTenantId,
        additionalData,
        notes,
        // Signatures configuration
        requiredSignatures: requiredSignatures || (selectedSignatoryIds?.length || 2),
      },
      include: {
        tenant: { select: { id: true, name: true } },
      },
    });

    // Create signature records for selected signatories
    if (selectedSignatoryIds && selectedSignatoryIds.length > 0) {
      // Get signatory data including their signature images
      const signatories = await db.signatory.findMany({
        where: {
          id: { in: selectedSignatoryIds },
          isActive: true,
        },
      });

      // Create pending signature records (not signed yet)
      for (const signatory of signatories) {
        await db.diplomaSignature.create({
          data: {
            diplomaId: diploma.id,
            signatoryId: signatory.id,
            // Pre-populate with signatory's images (to be confirmed when signing)
            signatureData: signatory.signatureImage,
            stampData: signatory.stampImage || signatory.sealImage,
            isValid: false, // Not yet signed
          },
        });
      }

      // Update the diploma with signature count
      await db.diploma.update({
        where: { id: diploma.id },
        data: {
          signatureCount: 0, // Starts at 0, increments when actually signed
          requiredSignatures: signatories.length,
        },
      });
    }

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: targetTenantId,
        userId: user.id,
        diplomaId: diploma.id,
        action: 'CREATE',
        entityType: 'DIPLOMA',
        entityId: diploma.id,
        newValue: { matricule: studentMatricule, name: studentName },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ diploma }, { status: 201 });
  } catch (error) {
    console.error('Create diploma error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création du diplôme' },
      { status: 500 }
    );
  }
}
