import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser, getCurrentUser, logoutUser, createInitialAdmin, createDemoTenants, setAuthCookie } from '@/lib/auth';
import { db } from '@/lib/db';

// POST /api/auth/login
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    console.log('Login attempt for:', email);

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email et mot de passe requis' },
        { status: 400 }
      );
    }

    const result = await authenticateUser(email, password);

    console.log('Authentication result:', { success: result.success, hasToken: !!result.sessionToken });

    if (!result.success || !result.user || !result.sessionToken) {
      return NextResponse.json(
        { error: result.error || 'Identifiants invalides' },
        { status: 401 }
      );
    }

    const user = result.user;

    // Set the session cookie - THIS WAS MISSING!
    await setAuthCookie(result.sessionToken);
    console.log('Session cookie set for user:', user.email);

    // Log the login action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'LOGIN',
        entityType: 'USER',
        entityId: user.id,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    const response = NextResponse.json({ user, success: true });
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la connexion' },
      { status: 500 }
    );
  }
}

// GET /api/auth/me
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      );
    }

    // Get full user data with tenant
    const fullUser = await db.user.findUnique({
      where: { id: user.id },
      include: {
        tenant: {
          include: {
            parent: true,
            children: true,
          },
        },
      },
    });

    return NextResponse.json({ user: fullUser });
  } catch (error) {
    console.error('Get current user error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de l\'utilisateur' },
      { status: 500 }
    );
  }
}

// DELETE /api/auth/logout
export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    if (user) {
      // Log the logout action
      await db.auditLog.create({
        data: {
          tenantId: user.tenantId,
          userId: user.id,
          action: 'LOGOUT',
          entityType: 'USER',
          entityId: user.id,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
        },
      });
    }

    await logoutUser();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la déconnexion' },
      { status: 500 }
    );
  }
}

// POST /api/auth/init - Initialize system
export async function PUT(request: NextRequest) {
  try {
    await createInitialAdmin();
    await createDemoTenants();
    return NextResponse.json({ success: true, message: 'Système initialisé' });
  } catch (error) {
    console.error('Init error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'initialisation' },
      { status: 500 }
    );
  }
}
