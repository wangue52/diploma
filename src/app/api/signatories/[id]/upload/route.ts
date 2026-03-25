import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasRequiredRole } from '@/lib/auth';
import { db } from '@/lib/db';

// POST /api/signatories/[id]/upload - Upload signature/seal image
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { id } = await params;

    // Check if signatory exists
    const signatory = await db.signatory.findUnique({ where: { id } });
    if (!signatory) {
      return NextResponse.json({ error: 'Signataire introuvable' }, { status: 404 });
    }

    // Check access - user must be the linked user or an admin
    const isLinkedUser = signatory.userId === user.id;
    const isAdmin = hasRequiredRole(user.role, 'RECTOR') || hasRequiredRole(user.role, 'SYSTEM_OWNER');
    const isSameTenant = user.tenantId === signatory.tenantId;

    if (!isLinkedUser && !isAdmin) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    if (!isLinkedUser && !isSameTenant) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const imageType = formData.get('type') as string; // 'signature', 'stamp', or 'seal'

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    if (!['signature', 'stamp', 'seal'].includes(imageType)) {
      return NextResponse.json({ error: 'Type d\'image invalide' }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Format de fichier non supporté. Utilisez PNG, JPEG, GIF ou WebP' },
        { status: 400 }
      );
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Le fichier est trop volumineux. Maximum 2 Mo' },
        { status: 400 }
      );
    }

    // Convert to base64
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;

    // Update signatory
    const updateData: any = {};
    updateData[`${imageType}Image`] = base64;

    const updatedSignatory = await db.signatory.update({
      where: { id },
      data: updateData,
    });

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: signatory.tenantId,
        userId: user.id,
        action: 'UPLOAD_SIGNATORY_IMAGE',
        entityType: 'SIGNATORY',
        entityId: id,
        details: { imageType, fileName: file.name },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({ 
      success: true,
      signatory: {
        id: updatedSignatory.id,
        name: updatedSignatory.name,
        [`${imageType}Image`]: base64.substring(0, 100) + '...' // Return truncated for confirmation
      }
    });
  } catch (error) {
    console.error('Upload signatory image error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du téléchargement de l\'image' },
      { status: 500 }
    );
  }
}
