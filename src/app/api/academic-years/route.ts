import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET - List all academic years for a tenant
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

    const academicYears = await prisma.academicYear.findMany({
      where,
      include: {
        tenant: {
          select: { id: true, name: true, slug: true }
        },
        _count: {
          select: { diplomas: true }
        }
      },
      orderBy: {
        startDate: 'desc'
      }
    })

    return NextResponse.json(academicYears)
  } catch (error) {
    console.error('Error fetching academic years:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des années scolaires' },
      { status: 500 }
    )
  }
}

// POST - Create a new academic year
export async function POST(request: NextRequest) {
  try {
    const user = await verifySession()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Check permissions - only admins can create academic years
    const allowedRoles = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'RECTOR', 'DIRECTOR', 'INSTITUTION_ADMIN']
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      )
    }

    const data = await request.json()
    const { name, startDate, endDate, isCurrent, tenantId } = data

    // Validate required fields
    if (!name || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'Le nom, la date de début et la date de fin sont obligatoires' },
        { status: 400 }
      )
    }

    // Validate dates
    const start = new Date(startDate)
    const end = new Date(endDate)
    if (start >= end) {
      return NextResponse.json(
        { error: 'La date de début doit être antérieure à la date de fin' },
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

    // Check if academic year already exists for this tenant
    const existing = await prisma.academicYear.findFirst({
      where: {
        tenantId: targetTenantId,
        name: name
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Une année scolaire avec ce nom existe déjà' },
        { status: 400 }
      )
    }

    // If setting as current, unset other current years for this tenant
    if (isCurrent) {
      await prisma.academicYear.updateMany({
        where: {
          tenantId: targetTenantId,
          isCurrent: true
        },
        data: { isCurrent: false }
      })
    }

    const academicYear = await prisma.academicYear.create({
      data: {
        tenantId: targetTenantId,
        name,
        startDate: start,
        endDate: end,
        isCurrent: isCurrent || false,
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
        entityType: 'ACADEMIC_YEAR',
        entityId: academicYear.id,
        newValue: academicYear,
      }
    })

    return NextResponse.json(academicYear, { status: 201 })
  } catch (error) {
    console.error('Error creating academic year:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de l\'année scolaire' },
      { status: 500 }
    )
  }
}
