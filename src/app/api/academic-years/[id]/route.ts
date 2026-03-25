import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET - Get a single academic year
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

    const academicYear = await prisma.academicYear.findUnique({
      where: { id },
      include: {
        tenant: {
          select: { id: true, name: true, slug: true }
        },
        _count: {
          select: { diplomas: true }
        }
      }
    })

    if (!academicYear) {
      return NextResponse.json({ error: 'Année scolaire non trouvée' }, { status: 404 })
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && academicYear.tenantId !== user.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    return NextResponse.json(academicYear)
  } catch (error) {
    console.error('Error fetching academic year:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de l\'année scolaire' },
      { status: 500 }
    )
  }
}

// PUT - Update an academic year
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Check permissions
    const allowedRoles = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'RECTOR', 'DIRECTOR', 'INSTITUTION_ADMIN']
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      )
    }

    const { id } = await params
    const data = await request.json()

    // Get existing academic year
    const existing = await prisma.academicYear.findUnique({
      where: { id }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Année scolaire non trouvée' }, { status: 404 })
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && existing.tenantId !== user.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Validate dates if provided
    const startDate = data.startDate ? new Date(data.startDate) : existing.startDate
    const endDate = data.endDate ? new Date(data.endDate) : existing.endDate
    if (startDate >= endDate) {
      return NextResponse.json(
        { error: 'La date de début doit être antérieure à la date de fin' },
        { status: 400 }
      )
    }

    // Check for duplicate name (excluding current)
    if (data.name && data.name !== existing.name) {
      const duplicate = await prisma.academicYear.findFirst({
        where: {
          tenantId: existing.tenantId,
          name: data.name,
          NOT: { id }
        }
      })
      if (duplicate) {
        return NextResponse.json(
          { error: 'Une année scolaire avec ce nom existe déjà' },
          { status: 400 }
        )
      }
    }

    // If setting as current, unset other current years for this tenant
    if (data.isCurrent) {
      await prisma.academicYear.updateMany({
        where: {
          tenantId: existing.tenantId,
          isCurrent: true,
          NOT: { id }
        },
        data: { isCurrent: false }
      })
    }

    // Update academic year
    const academicYear = await prisma.academicYear.update({
      where: { id },
      data: {
        name: data.name,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        isActive: data.isActive,
        isCurrent: data.isCurrent,
      },
      include: {
        tenant: {
          select: { id: true, name: true, slug: true }
        }
      }
    })

    // Log audit
    await prisma.auditLog.create({
      data: {
        tenantId: existing.tenantId,
        userId: user.id,
        action: 'UPDATE',
        entityType: 'ACADEMIC_YEAR',
        entityId: academicYear.id,
        oldValue: existing,
        newValue: academicYear,
      }
    })

    return NextResponse.json(academicYear)
  } catch (error) {
    console.error('Error updating academic year:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de l\'année scolaire' },
      { status: 500 }
    )
  }
}

// DELETE - Delete an academic year
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Check permissions
    const allowedRoles = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'RECTOR', 'DIRECTOR', 'INSTITUTION_ADMIN']
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      )
    }

    const { id } = await params

    // Get existing academic year
    const existing = await prisma.academicYear.findUnique({
      where: { id },
      include: {
        _count: {
          select: { diplomas: true }
        }
      }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Année scolaire non trouvée' }, { status: 404 })
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && existing.tenantId !== user.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Check if academic year has diplomas
    if (existing._count.diplomas > 0) {
      return NextResponse.json(
        { error: `Impossible de supprimer cette année scolaire. Elle est utilisée par ${existing._count.diplomas} diplôme(s). Désactivez-la à la place.` },
        { status: 400 }
      )
    }

    // Delete academic year
    await prisma.academicYear.delete({
      where: { id }
    })

    // Log audit
    await prisma.auditLog.create({
      data: {
        tenantId: existing.tenantId,
        userId: user.id,
        action: 'DELETE',
        entityType: 'ACADEMIC_YEAR',
        entityId: existing.id,
        oldValue: existing,
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting academic year:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de l\'année scolaire' },
      { status: 500 }
    )
  }
}
