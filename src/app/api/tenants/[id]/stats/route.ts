import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, canAccessTenant } from '@/lib/auth';
import { db } from '@/lib/db';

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

    if (!canAccessTenant(user, id)) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Get tenant with counts
    const tenant = await db.tenant.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true, diplomas: true },
        },
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Organisation non trouvée' }, { status: 404 });
    }

    // Get diploma stats by status
    const diplomaStats = await db.diploma.groupBy({
      by: ['status'],
      where: { tenantId: id },
      _count: true,
    });

    // Get recent activity
    const recentLogs = await db.auditLog.findMany({
      where: { tenantId: id },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
    });

    // Get users by role
    const usersByRole = await db.user.groupBy({
      by: ['role'],
      where: { tenantId: id },
      _count: true,
    });

    // Get diplomas by degree type
    const diplomasByDegree = await db.diploma.groupBy({
      by: ['degreeType'],
      where: { tenantId: id },
      _count: true,
    });

    return NextResponse.json({
      stats: {
        totalUsers: tenant._count.users,
        totalDiplomas: tenant._count.diplomas,
        maxUsers: tenant.maxUsers,
        maxDiplomas: tenant.maxDiplomas,
        userQuotaPercent: Math.round((tenant._count.users / tenant.maxUsers) * 100),
        diplomaQuotaPercent: Math.round((tenant._count.diplomas / tenant.maxDiplomas) * 100),
        diplomaStats: diplomaStats.map((s) => ({
          status: s.status,
          count: s._count,
        })),
        usersByRole: usersByRole.map((u) => ({
          role: u.role,
          count: u._count,
        })),
        diplomasByDegree: diplomasByDegree.map((d) => ({
          degreeType: d.degreeType,
          count: d._count,
        })),
      },
      recentActivity: recentLogs,
    });
  } catch (error) {
    console.error('Get tenant stats error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du chargement des statistiques' },
      { status: 500 }
    );
  }
}
