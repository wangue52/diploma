import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/diplomas/export - Export diplomas to CSV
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
    const status = searchParams.get('status');
    const degreeType = searchParams.get('degreeType');

    // Build where clause
    let whereClause: any = {};

    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER')) {
      whereClause.tenantId = user.tenantId;
    } else if (tenantId) {
      whereClause.tenantId = tenantId;
    }

    if (status) whereClause.status = status;
    if (degreeType) whereClause.degreeType = degreeType;

    // Fetch diplomas
    const diplomas = await db.diploma.findMany({
      where: whereClause,
      include: {
        tenant: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10000, // Limit for export
    });

    // Build CSV content
    const headers = [
      'N',
      'MATRICULE',
      'NOM',
      'PRENOM',
      'GENRE',
      'DATE_NAISSANCE',
      'LIEU_NAISSANCE',
      'NATIONALITE',
      'DIPLOME',
      'FILIERE',
      'SPECIALITE',
      'MENTION',
      'MOYENNE',
      'DATE_JURY',
      'SESSION',
      'ETABLISSEMENT',
      'STATUT',
      'CODE_VERIFICATION',
      'HASH_SCELLEMENT',
      'DATE_SCELLEMENT',
      'URL_VERIFICATION',
    ];

    const formatDate = (date: Date | null) => {
      if (!date) return '';
      return new Date(date).toLocaleDateString('fr-FR');
    };

    const formatStatus = (status: string) => {
      const labels: Record<string, string> = {
        DRAFT: 'Brouillon',
        PENDING: 'En attente',
        SIGNED: 'Signé',
        PUBLISHED: 'Publié',
        REVOKED: 'Révoqué',
      };
      return labels[status] || status;
    };

    const rows = diplomas.map((d, index) => {
      const additionalData = d.additionalData as any || {};
      return [
        index + 1,
        d.studentMatricule,
        d.studentLastName || d.studentName,
        d.studentFirstName || '',
        additionalData.genre || '',
        formatDate(d.dateOfBirth),
        d.placeOfBirth || '',
        d.nationality || 'Camerounaise',
        d.degreeType,
        d.fieldOfStudy,
        d.specialization || '',
        d.mention || '',
        d.gpa?.toString() || '',
        formatDate(d.graduationDate),
        additionalData.session || '',
        d.tenant?.name || '',
        formatStatus(d.status),
        d.verificationCode || '',
        d.sealHash || '',
        formatDate(d.sealedAt),
        d.verificationUrl || '',
      ];
    });

    // Create CSV content
    const csvContent = [
      headers.join(';'),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';')),
    ].join('\n');

    // Add BOM for Excel compatibility
    const bom = '\uFEFF';
    const csvWithBom = bom + csvContent;

    // Return as file
    return new NextResponse(csvWithBom, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="diplomes_export_${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });

  } catch (error: any) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'export' },
      { status: 500 }
    );
  }
}
