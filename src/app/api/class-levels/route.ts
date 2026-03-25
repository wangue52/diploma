import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET - List all class levels for a tenant
export async function GET(request: NextRequest) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenantId')

    // Build where clause based on user role
    let where: any = { isActive: true }
    
    if (tenantId) {
      where.tenantId = tenantId
    } else if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER') {
      where.tenantId = user.tenantId
    }

    const classLevels = await prisma.classLevel.findMany({
      where,
      include: {
        tenant: {
          select: { id: true, name: true, slug: true }
        },
        _count: {
          select: { diplomas: true }
        }
      },
      orderBy: [
        { cycle: 'asc' },
        { level: 'asc' },
        { order: 'asc' }
      ]
    })

    return NextResponse.json(classLevels)
  } catch (error) {
    console.error('Error fetching class levels:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des classes' },
      { status: 500 }
    )
  }
}

// POST - Create a new class level
export async function POST(request: NextRequest) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Check permissions - only admins can create class levels
    const allowedRoles = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'RECTOR', 'DIRECTOR', 'INSTITUTION_ADMIN']
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      )
    }

    const data = await request.json()
    const { name, code, level, cycle, tenantId } = data

    // Validate required fields
    if (!name || !level) {
      return NextResponse.json(
        { error: 'Le nom et le niveau sont obligatoires' },
        { status: 400 }
      )
    }

    // Determine tenant
    const targetTenantId = user.role === 'SUPER_ADMIN' || user.role === 'SYSTEM_OWNER'
      ? (tenantId || user.tenantId)
      : user.tenantId

    if (!targetTenantId) {
      return NextResponse.json(
        { error: 'Tenant non spécifié' },
        { status: 400 }
      )
    }

    // Check if class level already exists for this tenant
    const existing = await prisma.classLevel.findFirst({
      where: {
        tenantId: targetTenantId,
        name: name
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Une classe avec ce nom existe déjà' },
        { status: 400 }
      )
    }

    // Get max order for this tenant
    const maxOrder = await prisma.classLevel.aggregate({
      where: { tenantId: targetTenantId },
      _max: { order: true }
    })

    const classLevel = await prisma.classLevel.create({
      data: {
        tenantId: targetTenantId,
        name,
        code: code || name.substring(0, 3).toUpperCase(),
        level: parseInt(level),
        cycle: cycle || null,
        order: (maxOrder._max.order || 0) + 1,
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
        tenantId: targetTenantId,
        userId: user.id,
        action: 'CREATE',
        entityType: 'CLASS_LEVEL',
        entityId: classLevel.id,
        newValue: classLevel,
      }
    })

    return NextResponse.json(classLevel, { status: 201 })
  } catch (error) {
    console.error('Error creating class level:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de la classe' },
      { status: 500 }
    )
  }
}
