import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { getArchivingStatus } from '@/lib/auto-archive';

// GET /api/dashboard - Get dashboard statistics
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Determine tenant scope
    const tenantId = user.tenantId;
    const isSuperAdmin = hasRequiredRole(user.role, 'SYSTEM_OWNER');

    // Get tenant info
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      include: {
        _count: { select: { users: true, diplomas: true, children: true } },
        children: { select: { id: true, name: true } },
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant introuvable' }, { status: 404 });
    }

    // Get diploma statistics
    const diplomaStats = await db.diploma.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: true,
    });

    // Get diploma statistics by degree type
    const degreeStats = await db.diploma.groupBy({
      by: ['degreeType'],
      where: { tenantId },
      _count: true,
    });

    // Get recent diplomas
    const recentDiplomas = await db.diploma.findMany({
      where: { tenantId },
      select: {
        id: true,
        studentMatricule: true,
        studentName: true,
        degreeType: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // Get recent activity (audit logs)
    const recentActivity = await db.auditLog.findMany({
      where: { tenantId },
      select: {
        id: true,
        action: true,
        entityType: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Get user statistics by role
    const userStats = await db.user.groupBy({
      by: ['role'],
      where: { tenantId, isActive: true },
      _count: true,
    });

    // Get sealed diplomas count (for verification stats)
    const sealedCount = await db.diploma.count({
      where: {
        tenantId,
        status: { in: ['SIGNED', 'PUBLISHED'] },
      },
    });

    // Get verification count from audit logs
    const verificationCount = await db.auditLog.count({
      where: {
        tenantId,
        action: 'VERIFY',
      },
    });

    // Get current academic year
    const currentAcademicYear = await db.academicYear.findFirst({
      where: {
        tenantId,
        isCurrent: true,
        isActive: true,
        isArchived: false,
      },
      include: {
        _count: {
          select: { diplomas: true }
        }
      }
    });

    // Get archiving status
    const archivingStatus = await getArchivingStatus();

    // Build statistics object
    const stats = {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        type: tenant.type,
        status: tenant.status,
      },
      users: {
        total: tenant._count.users,
        max: tenant.maxUsers,
        percentage: Math.round((tenant._count.users / tenant.maxUsers) * 100),
        byRole: userStats.reduce((acc, s) => {
          acc[s.role] = s._count;
          return acc;
        }, {} as Record<string, number>),
      },
      diplomas: {
        total: tenant._count.diplomas,
        max: tenant.maxDiplomas,
        percentage: Math.round((tenant._count.diplomas / tenant.maxDiplomas) * 100),
        sealed: sealedCount,
        byStatus: diplomaStats.reduce((acc, s) => {
          acc[s.status] = s._count;
          return acc;
        }, {} as Record<string, number>),
        byDegree: degreeStats.reduce((acc, s) => {
          acc[s.degreeType] = s._count;
          return acc;
        }, {} as Record<string, number>),
      },
      verifications: {
        total: verificationCount,
      },
      storage: {
        usedMb: 0,
        maxMb: tenant.storageQuotaMb,
        percentage: 0,
      },
      children: isSuperAdmin ? tenant.children : undefined,
      currentAcademicYear: currentAcademicYear ? {
        id: currentAcademicYear.id,
        name: currentAcademicYear.name,
        startDate: currentAcademicYear.startDate,
        endDate: currentAcademicYear.endDate,
        diplomaCount: currentAcademicYear._count.diplomas,
      } : null,
      archiving: archivingStatus,
    };

    return NextResponse.json({
      stats,
      recentDiplomas,
      recentActivity,
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des statistiques' },
      { status: 500 }
    );
  }
}
