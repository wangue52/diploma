import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission } from '@/lib/auth';
import { db } from '@/lib/db';
import { jsPDF } from 'jspdf';
import { generateRandomPassword, hashPassword } from '@/lib/crypto';

interface UserCredential {
  id: string;
  name: string;
  email: string;
  role: string;
  password: string;
  tenant?: {
    name: string;
  } | null;
}

// POST /api/users/export-credentials - Export user credentials as PDF
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Only admins can export credentials
    if (!hasPermission(user.role, 'user:update')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const body = await request.json();
    const { userIds, generateNewPasswords } = body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ error: 'Aucun utilisateur sélectionné' }, { status: 400 });
    }

    // Get users
    const users = await db.user.findMany({
      where: {
        id: { in: userIds }
      },
      include: {
        tenant: {
          select: { name: true }
        }
      }
    });

    if (users.length === 0) {
      return NextResponse.json({ error: 'Aucun utilisateur trouvé' }, { status: 404 });
    }

    // Generate passwords for each user
    const credentials: UserCredential[] = [];

    for (const u of users) {
      let password = '';
      
      if (generateNewPasswords) {
        // Generate new password and update in DB
        password = generateRandomPassword(12);
        const passwordHash = await hashPassword(password);
        await db.user.update({
          where: { id: u.id },
          data: { passwordHash }
        });
      } else {
        // Generate a temporary password for display (user must change it)
        password = generateRandomPassword(12);
        const passwordHash = await hashPassword(password);
        await db.user.update({
          where: { id: u.id },
          data: { passwordHash }
        });
      }

      credentials.push({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        password,
        tenant: u.tenant
      });
    }

    // Get application settings for header
    const appNameConfig = await db.systemConfig.findUnique({
      where: { key: 'app_name' }
    });
    const appLogoConfig = await db.systemConfig.findUnique({
      where: { key: 'app_logo' }
    });

    const appName = (appNameConfig?.value as string) || 'DiplomaSecure Pro';
    const appLogo = appLogoConfig?.value as string || null;

    // Generate PDF
    const pdfBuffer = await generateCredentialsPDF(credentials, appName, appLogo, user.name);

    // Log action
    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'EXPORT_CREDENTIALS',
        entityType: 'USER',
        details: { 
          userCount: users.length,
          generateNewPasswords 
        },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      }
    });

    // Return PDF
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="identifiants-utilisateurs-${new Date().toISOString().split('T')[0]}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Export credentials error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'export des identifiants' },
      { status: 500 }
    );
  }
}

async function generateCredentialsPDF(
  credentials: UserCredential[],
  appName: string,
  appLogo: string | null,
  exportedBy: string
): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 20;

  // Role labels
  const roleLabels: Record<string, string> = {
    'SUPER_ADMIN': 'Super Administrateur',
    'SYSTEM_OWNER': 'Propriétaire Système',
    'RECTOR': 'Recteur',
    'DIRECTOR': 'Directeur',
    'INSTITUTION_ADMIN': 'Admin Institution',
    'USER_MANAGER': 'Gestionnaire Utilisateurs',
    'OFFICIAL_SIGNATORY': 'Signataire Officiel',
    'VIEWER': 'Lecteur',
  };

  let yPos = 20;

  // ==================== HEADER ====================
  
  // Background header
  doc.setFillColor(30, 58, 95);
  doc.rect(0, 0, pageWidth, 45, 'F');

  // Logo or icon
  if (appLogo) {
    try {
      doc.addImage(appLogo, 'PNG', 20, 10, 25, 25);
    } catch {
      // Draw placeholder if logo fails
      doc.setFillColor(255, 255, 255);
      doc.circle(32, 22, 12, 'F');
      doc.setFontSize(16);
      doc.setTextColor(30, 58, 95);
      doc.text('🎓', 32, 25, { align: 'center' });
    }
  } else {
    // Default icon
    doc.setFillColor(255, 255, 255);
    doc.circle(32, 22, 12, 'F');
    doc.setFontSize(20);
    doc.setTextColor(30, 58, 95);
    doc.text('🎓', 32, 26, { align: 'center' });
  }

  // App name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(appName, 60, 22);

  // Subtitle
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Identifiants de connexion utilisateurs', 60, 32);

  // Date
  doc.setFontSize(8);
  doc.text(`Exporté le ${new Date().toLocaleDateString('fr-FR', { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })}`, 60, 40);

  yPos = 55;

  // ==================== WARNING BANNER ====================
  
  doc.setFillColor(255, 243, 205);
  doc.rect(marginX, yPos, pageWidth - 2 * marginX, 15, 'F');
  doc.setDrawColor(255, 193, 7);
  doc.setLineWidth(0.5);
  doc.rect(marginX, yPos, pageWidth - 2 * marginX, 15);

  doc.setFontSize(9);
  doc.setTextColor(133, 100, 4);
  doc.text('⚠️ DOCUMENT CONFIDENTIEL - À conserver précieusement - Ne pas partager', pageWidth / 2, yPos + 9, { align: 'center' });

  yPos = 80;

  // ==================== CREDENTIALS TABLE ====================

  // Table header
  const colWidths = [50, 55, 35, 40]; // Nom, Email, Rôle, Mot de passe
  const startX = marginX;

  doc.setFillColor(240, 240, 240);
  doc.rect(startX, yPos, colWidths.reduce((a, b) => a + b, 0), 8, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(50, 50, 50);

  let colX = startX;
  doc.text('Nom', colX + 2, yPos + 5);
  colX += colWidths[0];
  doc.text('Email', colX + 2, yPos + 5);
  colX += colWidths[1];
  doc.text('Rôle', colX + 2, yPos + 5);
  colX += colWidths[2];
  doc.text('Mot de passe', colX + 2, yPos + 5);

  yPos += 12;

  // Table rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  for (let i = 0; i < credentials.length; i++) {
    const cred = credentials[i];
    
    // Check if we need a new page
    if (yPos > pageHeight - 40) {
      doc.addPage();
      yPos = 20;
      
      // Repeat header on new page
      doc.setFillColor(240, 240, 240);
      doc.rect(startX, yPos, colWidths.reduce((a, b) => a + b, 0), 8, 'F');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(50, 50, 50);
      
      colX = startX;
      doc.text('Nom', colX + 2, yPos + 5);
      colX += colWidths[0];
      doc.text('Email', colX + 2, yPos + 5);
      colX += colWidths[1];
      doc.text('Rôle', colX + 2, yPos + 5);
      colX += colWidths[2];
      doc.text('Mot de passe', colX + 2, yPos + 5);
      
      yPos += 12;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
    }

    // Alternate row background
    if (i % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(startX, yPos - 3, colWidths.reduce((a, b) => a + b, 0), 10, 'F');
    }

    // Row data
    doc.setTextColor(50, 50, 50);
    
    colX = startX;
    
    // Name (truncate if needed)
    const name = cred.name.length > 22 ? cred.name.substring(0, 22) + '...' : cred.name;
    doc.text(name, colX + 2, yPos + 4);
    colX += colWidths[0];
    
    // Email (truncate if needed)
    const email = cred.email.length > 25 ? cred.email.substring(0, 25) + '...' : cred.email;
    doc.text(email, colX + 2, yPos + 4);
    colX += colWidths[1];
    
    // Role
    const role = roleLabels[cred.role] || cred.role;
    doc.text(role.length > 15 ? role.substring(0, 15) + '...' : role, colX + 2, yPos + 4);
    colX += colWidths[2];
    
    // Password (highlighted)
    doc.setFillColor(30, 58, 95);
    doc.setTextColor(255, 255, 255);
    doc.rect(colX, yPos, 38, 6, 'F');
    doc.setFont('courier', 'normal');
    doc.text(cred.password, colX + 2, yPos + 4);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(50, 50, 50);

    yPos += 10;
  }

  yPos += 10;

  // ==================== SUMMARY ====================
  
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(marginX, yPos, pageWidth - marginX, yPos);
  
  yPos += 8;
  
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  doc.text(`Total: ${credentials.length} utilisateur(s)`, marginX, yPos);
  doc.text(`Exporté par: ${exportedBy}`, pageWidth - marginX, yPos, { align: 'right' });

  // ==================== FOOTER ====================
  
  const footerY = pageHeight - 15;
  
  doc.setDrawColor(30, 58, 95);
  doc.setLineWidth(0.5);
  doc.line(marginX, footerY - 5, pageWidth - marginX, footerY - 5);
  
  doc.setFontSize(7);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `${appName} - Plateforme de Certification Académique - Document généré automatiquement`,
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );

  return Buffer.from(doc.output('arraybuffer'));
}
