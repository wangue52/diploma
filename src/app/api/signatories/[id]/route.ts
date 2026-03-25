import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/signatories/[id] - Get signatory details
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

    const signatory = await db.signatory.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true, isActive: true }
        },
        _count: {
          select: { signatures: true }
        }
      }
    });

    if (!signatory) {
      return NextResponse.json({ error: 'Signataire introuvable' }, { status: 404 });
    }

    return NextResponse.json({ signatory });
  } catch (error) {
    console.error('Get signatory error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du signataire' },
      { status: 500 }
    );
  }
}

// PUT /api/signatories/[id] - Update signatory profile
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'signatory:update') && !hasRequiredRole(user.role, 'RECTOR')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    // Check if signatory exists
    const existingSignatory = await db.signatory.findUnique({ 
      where: { id },
      include: { user: true }
    });
    
    if (!existingSignatory) {
      return NextResponse.json({ error: 'Signataire introuvable' }, { status: 404 });
    }

    const {
      title,
      signatureImage,
      stampImage,
      sealImage,
      position,
      order,
      isActive,
      canSignBatch,
      requirePassword,
    } = body;

    // Build update data
    const updateData: any = {};
    if (title) updateData.title = title;
    if (signatureImage !== undefined) updateData.signatureImage = signatureImage;
    if (stampImage !== undefined) updateData.stampImage = stampImage;
    if (sealImage !== undefined) updateData.sealImage = sealImage;
    if (position !== undefined) updateData.position = position;
    if (order !== undefined) updateData.order = order;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (canSignBatch !== undefined) updateData.canSignBatch = canSignBatch;
    if (requirePassword !== undefined) updateData.requirePassword = requirePassword;

    const signatory = await db.signatory.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'UPDATE_SIGNATORY',
        entityType: 'SIGNATORY',
        entityId: id,
        oldValue: { title: existingSignatory.title },
        newValue: updateData,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ signatory });
  } catch (error) {
    console.error('Update signatory error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour du signataire' },
      { status: 500 }
    );
  }
}

// DELETE /api/signatories/[id] - Delete signatory profile
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'signatory:delete') && !hasRequiredRole(user.role, 'RECTOR')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const { id } = await params;

    // Check if signatory exists
    const signatory = await db.signatory.findUnique({ 
      where: { id },
      include: { 
        user: true,
        _count: { select: { signatures: true } } 
      }
    });
    
    if (!signatory) {
      return NextResponse.json({ error: 'Signataire introuvable' }, { status: 404 });
    }

    // Check if signatory has signed diplomas
    if (signatory._count.signatures > 0) {
      return NextResponse.json(
        { error: 'Ce signataire a déjà signé des diplômes et ne peut pas être supprimé' },
        { status: 400 }
      );
    }

    await db.signatory.delete({ where: { id } });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'DELETE_SIGNATORY',
        entityType: 'SIGNATORY',
        entityId: id,
        oldValue: { title: signatory.title, userName: signatory.user?.name },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete signatory error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression du signataire' },
      { status: 500 }
    );
  }
}
