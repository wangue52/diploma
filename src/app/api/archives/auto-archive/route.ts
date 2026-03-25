import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasRequiredRole } from '@/lib/auth';
import { 
  checkAndArchiveExpiredYears, 
  getArchivingStatus
} from '@/lib/auto-archive';

/**
 * GET /api/archives/auto-archive
 * Get archiving status - how many years need archiving
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }
    
    const status = await getArchivingStatus();
    
    return NextResponse.json(status);
  } catch (error) {
    console.error('Error getting archiving status:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du statut d\'archivage' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/archives/auto-archive
 * Trigger automatic archiving of expired academic years
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }
    
    // Only admins can trigger auto-archiving
    const allowedRoles = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'RECTOR', 'DIRECTOR', 'INSTITUTION_ADMIN'];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      );
    }
    
    const results = await checkAndArchiveExpiredYears();
    
    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;
    
    return NextResponse.json({
      success: true,
      message: `${successCount} année(s) scolaire(s) archivée(s) automatiquement`,
      results,
      summary: {
        total: results.length,
        succeeded: successCount,
        failed: failCount
      }
    });
  } catch (error) {
    console.error('Error during auto-archive:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'archivage automatique' },
      { status: 500 }
    );
  }
}
