import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/settings - Get application settings
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Get application settings from SystemConfig
    const appLogoConfig = await db.systemConfig.findUnique({
      where: { key: 'app_logo' }
    });

    const appNameConfig = await db.systemConfig.findUnique({
      where: { key: 'app_name' }
    });

    const appTaglineConfig = await db.systemConfig.findUnique({
      where: { key: 'app_tagline' }
    });

    return NextResponse.json({
      appLogo: appLogoConfig?.value as string || null,
      appName: (appNameConfig?.value as string) || 'DiplomaSecure Pro',
      appTagline: (appTaglineConfig?.value as string) || 'Plateforme de Certification Académique',
    });
  } catch (error) {
    console.error('Get settings error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des paramètres' },
      { status: 500 }
    );
  }
}

// PUT /api/settings - Update application settings
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Only SUPER_ADMIN and SYSTEM_OWNER can update application settings
    if (!hasRequiredRole(user.role, 'SYSTEM_OWNER')) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { appLogo, appName, appTagline } = body;

    // Update each setting using upsert
    const updates = [];

    if (appLogo !== undefined) {
      updates.push(
        db.systemConfig.upsert({
          where: { key: 'app_logo' },
          update: { value: appLogo, updatedBy: user.id },
          create: { key: 'app_logo', value: appLogo, updatedBy: user.id }
        })
      );
    }

    if (appName !== undefined) {
      updates.push(
        db.systemConfig.upsert({
          where: { key: 'app_name' },
          update: { value: appName, updatedBy: user.id },
          create: { key: 'app_name', value: appName, updatedBy: user.id }
        })
      );
    }

    if (appTagline !== undefined) {
      updates.push(
        db.systemConfig.upsert({
          where: { key: 'app_tagline' },
          update: { value: appTagline, updatedBy: user.id },
          create: { key: 'app_tagline', value: appTagline, updatedBy: user.id }
        })
      );
    }

    await Promise.all(updates);

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'UPDATE',
        entityType: 'SYSTEM_CONFIG',
        details: { updatedFields: Object.keys(body) },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Paramètres mis à jour avec succès'
    });
  } catch (error) {
    console.error('Update settings error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour des paramètres' },
      { status: 500 }
    );
  }
}
