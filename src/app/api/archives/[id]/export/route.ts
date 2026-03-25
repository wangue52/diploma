import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET - Export archive as JSON file
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { id } = await params

    const archive = await prisma.archivedYear.findUnique({
      where: { id },
      include: {
        academicYear: true,
        tenant: {
          select: { id: true, name: true, slug: true }
        }
      }
    })

    if (!archive) {
      return NextResponse.json(
        { error: 'Archive non trouvée' },
        { status: 404 }
      )
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && user.tenantId !== archive.tenantId) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Log audit
    await prisma.auditLog.create({
      data: {
        tenantId: archive.tenantId,
        userId: user.id,
        action: 'EXPORT_ARCHIVE',
        entityType: 'ARCHIVED_YEAR',
        entityId: archive.id,
        details: {
          yearName: archive.yearName,
          format: 'JSON'
        }
      }
    })

    // Return JSON file
    const jsonContent = JSON.stringify(archive.archiveData, null, 2)
    const filename = `archive_${archive.yearName.replace('-', '_')}_${archive.tenant.slug}.json`

    return new NextResponse(jsonContent, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': Buffer.byteLength(jsonContent, 'utf8').toString()
      }
    })
  } catch (error) {
    console.error('Error exporting archive:', error)
    return NextResponse.json(
      { error: 'Erreur lors de l\'export de l\'archive' },
      { status: 500 }
    )
  }
}
