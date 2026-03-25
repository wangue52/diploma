import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET - Get a single class level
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

    const classLevel = await prisma.classLevel.findUnique({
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

    if (!classLevel) {
      return NextResponse.json({ error: 'Classe non trouvée' }, { status: 404 })
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && classLevel.tenantId !== user.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    return NextResponse.json(classLevel)
  } catch (error) {
    console.error('Error fetching class level:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de la classe' },
      { status: 500 }
    )
  }
}

// PUT - Update a class level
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

    // Get existing class level
    const existing = await prisma.classLevel.findUnique({
      where: { id }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Classe non trouvée' }, { status: 404 })
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && existing.tenantId !== user.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Check for duplicate name (excluding current)
    if (data.name && data.name !== existing.name) {
      const duplicate = await prisma.classLevel.findFirst({
        where: {
          tenantId: existing.tenantId,
          name: data.name,
          NOT: { id }
        }
      })
      if (duplicate) {
        return NextResponse.json(
          { error: 'Une classe avec ce nom existe déjà' },
          { status: 400 }
        )
      }
    }

    // Update class level
    const classLevel = await prisma.classLevel.update({
      where: { id },
      data: {
        name: data.name,
        code: data.code,
        level: data.level ? parseInt(data.level) : undefined,
        cycle: data.cycle,
        isActive: data.isActive,
        order: data.order,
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
        entityType: 'CLASS_LEVEL',
        entityId: classLevel.id,
        oldValue: existing,
        newValue: classLevel,
      }
    })

    return NextResponse.json(classLevel)
  } catch (error) {
    console.error('Error updating class level:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la classe' },
      { status: 500 }
    )
  }
}

// DELETE - Delete a class level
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

    // Get existing class level
    const existing = await prisma.classLevel.findUnique({
      where: { id },
      include: {
        _count: {
          select: { diplomas: true }
        }
      }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Classe non trouvée' }, { status: 404 })
    }

    // Check access
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER' && existing.tenantId !== user.tenantId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Check if class level has diplomas
    if (existing._count.diplomas > 0) {
      return NextResponse.json(
        { error: `Impossible de supprimer cette classe. Elle est utilisée par ${existing._count.diplomas} diplôme(s). Désactivez-la à la place.` },
        { status: 400 }
      )
    }

    // Delete class level
    await prisma.classLevel.delete({
      where: { id }
    })

    // Log audit
    await prisma.auditLog.create({
      data: {
        tenantId: existing.tenantId,
        userId: user.id,
        action: 'DELETE',
        entityType: 'CLASS_LEVEL',
        entityId: existing.id,
        oldValue: existing,
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting class level:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de la classe' },
      { status: 500 }
    )
  }
}
