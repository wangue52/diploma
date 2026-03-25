import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'
import crypto from 'crypto'

// GET - List all archives
export async function GET(request: NextRequest) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenantId')

    // Build where clause based on user role
    let where: any = {}
    
    if (tenantId) {
      where.tenantId = tenantId
    } else if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER') {
      where.tenantId = user.tenantId
    }

    const archives = await prisma.archivedYear.findMany({
      where,
      include: {
        academicYear: {
          select: {
            name: true,
            startDate: true,
            endDate: true,
          }
        },
        tenant: {
          select: { id: true, name: true, slug: true }
        }
      },
      orderBy: {
        archivedAt: 'desc'
      }
    })

    return NextResponse.json(archives)
  } catch (error) {
    console.error('Error fetching archives:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des archives' },
      { status: 500 }
    )
  }
}

// POST - Archive an academic year
export async function POST(request: NextRequest) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Check permissions - only admins can archive
    const allowedRoles = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'RECTOR', 'DIRECTOR', 'INSTITUTION_ADMIN']
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      )
    }

    const data = await request.json()
    const { academicYearId } = data

    if (!academicYearId) {
      return NextResponse.json(
        { error: 'ID de l\'année scolaire requis' },
        { status: 400 }
      )
    }

    // Get academic year
    const academicYear = await prisma.academicYear.findUnique({
      where: { id: academicYearId },
      include: {
        tenant: true,
        diplomas: {
          include: {
            signatures: {
              include: {
                signatory: true
              }
            },
            classLevel: true
          }
        }
      }
    })

    if (!academicYear) {
      return NextResponse.json(
        { error: 'Année scolaire non trouvée' },
        { status: 404 }
      )
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && user.tenantId !== academicYear.tenantId) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Check if already archived
    const existingArchive = await prisma.archivedYear.findUnique({
      where: { academicYearId }
    })

    if (existingArchive) {
      return NextResponse.json(
        { error: 'Cette année scolaire est déjà archivée' },
        { status: 400 }
      )
    }

    // Prepare archive data
    const archiveData = {
      metadata: {
        exportedAt: new Date().toISOString(),
        exportedBy: user.name,
        system: 'DiplomaSecure Pro Enterprise',
        version: '1.0'
      },
      academicYear: {
        id: academicYear.id,
        name: academicYear.name,
        startDate: academicYear.startDate,
        endDate: academicYear.endDate,
        tenant: {
          id: academicYear.tenant.id,
          name: academicYear.tenant.name,
          slug: academicYear.tenant.slug,
          type: academicYear.tenant.type
        }
      },
      statistics: {
        totalDiplomas: academicYear.diplomas.length,
        byStatus: {} as Record<string, number>,
        byDegreeType: {} as Record<string, number>,
        byClassLevel: {} as Record<string, number>
      },
      diplomas: academicYear.diplomas.map(diploma => ({
        id: diploma.id,
        student: {
          matricule: diploma.studentMatricule,
          name: diploma.studentName,
          firstName: diploma.studentFirstName,
          lastName: diploma.studentLastName,
          gender: diploma.gender,
          dateOfBirth: diploma.dateOfBirth,
          placeOfBirth: diploma.placeOfBirth,
          nationality: diploma.nationality
        },
        academic: {
          degreeType: diploma.degreeType,
          degreeTypeOther: diploma.degreeTypeOther,
          fieldOfStudy: diploma.fieldOfStudy,
          specialization: diploma.specialization,
          option: diploma.option,
          establishment: diploma.establishment,
          establishmentOther: diploma.establishmentOther,
          classLevel: diploma.classLevel ? {
            id: diploma.classLevel.id,
            name: diploma.classLevel.name,
            code: diploma.classLevel.code,
            cycle: diploma.classLevel.cycle
          } : null
        },
        results: {
          noteL1: diploma.noteL1,
          noteL2: diploma.noteL2,
          noteL3: diploma.noteL3,
          average: diploma.average,
          mention: diploma.mention,
          gpa: diploma.gpa,
          credits: diploma.credits,
          entryMention: diploma.entryMention,
          entryYear: diploma.entryYear
        },
        graduation: {
          date: diploma.graduationDate,
          session: diploma.session
        },
        security: {
          status: diploma.status,
          sealHash: diploma.sealHash,
          verificationCode: diploma.verificationCode,
          verificationUrl: diploma.verificationUrl,
          sealedAt: diploma.sealedAt
        },
        signatures: diploma.signatures.map(sig => ({
          signatory: {
            id: sig.signatory.id,
            name: sig.signatory.name,
            title: sig.signatory.title
          },
          signedAt: sig.signedAt,
          isValid: sig.isValid
        })),
        createdAt: diploma.createdAt,
        updatedAt: diploma.updatedAt
      }))
    }

    // Calculate statistics
    academicYear.diplomas.forEach(diploma => {
      // By status
      archiveData.statistics.byStatus[diploma.status] = 
        (archiveData.statistics.byStatus[diploma.status] || 0) + 1
      
      // By degree type
      archiveData.statistics.byDegreeType[diploma.degreeType] = 
        (archiveData.statistics.byDegreeType[diploma.degreeType] || 0) + 1
      
      // By class level
      if (diploma.classLevel) {
        archiveData.statistics.byClassLevel[diploma.classLevel.name] = 
          (archiveData.statistics.byClassLevel[diploma.classLevel.name] || 0) + 1
      }
    })

    // Calculate checksum
    const jsonString = JSON.stringify(archiveData)
    const checksum = crypto.createHash('sha256').update(jsonString).digest('hex')
    const archiveSizeKb = Math.ceil(Buffer.byteLength(jsonString, 'utf8') / 1024)

    // Create archive
    const archive = await prisma.archivedYear.create({
      data: {
        academicYearId,
        tenantId: academicYear.tenantId,
        yearName: academicYear.name,
        diplomaCount: academicYear.diplomas.length,
        signedCount: academicYear.diplomas.filter(d => d.status === 'SIGNED' || d.status === 'PUBLISHED').length,
        publishedCount: academicYear.diplomas.filter(d => d.status === 'PUBLISHED').length,
        archiveData,
        archiveSizeKb,
        checksum,
        archivedBy: user.id
      }
    })

    // Mark academic year as archived
    await prisma.academicYear.update({
      where: { id: academicYearId },
      data: {
        isArchived: true,
        archivedAt: new Date(),
        isActive: false,
        isCurrent: false
      }
    })

    // Log audit
    await prisma.auditLog.create({
      data: {
        tenantId: academicYear.tenantId,
        userId: user.id,
        action: 'ARCHIVE',
        entityType: 'ACADEMIC_YEAR',
        entityId: academicYearId,
        details: {
          yearName: academicYear.name,
          diplomaCount: academicYear.diplomas.length,
          archiveId: archive.id
        }
      }
    })

    return NextResponse.json({
      success: true,
      archive: {
        id: archive.id,
        yearName: archive.yearName,
        diplomaCount: archive.diplomaCount,
        archiveSizeKb: archive.archiveSizeKb,
        archivedAt: archive.archivedAt
      }
    })
  } catch (error) {
    console.error('Error creating archive:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de l\'archive' },
      { status: 500 }
    )
  }
}
