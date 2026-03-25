import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { Diploma, Tenant, Signatory } from '@prisma/client';

interface DiplomaPDFData {
  diploma: Diploma;
  tenant: Tenant;
  signatories?: Signatory[];
  verificationUrl?: string;
  qrCodeBase64?: string;
}

// Template styles
const TEMPLATES = {
  RENAISSANCE: {
    primaryColor: '#1a1a4e',
    secondaryColor: '#c9a227',
    bgColor: '#faf8f5',
    fontFamily: 'times',
  },
  MODERNE: {
    primaryColor: '#2c3e50',
    secondaryColor: '#3498db',
    bgColor: '#ffffff',
    fontFamily: 'helvetica',
  },
  PRESTIGE: {
    primaryColor: '#0a3d62',
    secondaryColor: '#b33939',
    bgColor: '#f8f6f4',
    fontFamily: 'times',
  },
  ROYAL: {
    primaryColor: '#1e3a5f',
    secondaryColor: '#c9a227',
    bgColor: '#fdfbf5',
    fontFamily: 'times',
  },
};

export async function generateDiplomaPDF(data: DiplomaPDFData): Promise<Buffer> {
  const { diploma, tenant, signatories = [], verificationUrl, qrCodeBase64 } = data;
  
  // Create new PDF document (A4 landscape: 297mm x 210mm)
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const template = TEMPLATES.ROYAL;
  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const centerX = pageWidth / 2;
  const marginX = 20;

  // ==================== BACKGROUND ====================
  
  // Gradient background (ivory to cream)
  doc.setFillColor(253, 251, 245);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  
  // Add subtle texture effect
  for (let i = 0; i < 800; i++) {
    const x = Math.random() * pageWidth;
    const y = Math.random() * pageHeight;
    doc.setFillColor(245, 240, 230);
    doc.circle(x, y, 0.08, 'F');
  }

  // ==================== COMPLEX BORDERS ====================
  
  // Outer gold border
  doc.setDrawColor(201, 162, 39);
  doc.setLineWidth(3);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
  
  // Second border
  doc.setDrawColor(184, 150, 75);
  doc.setLineWidth(0.5);
  doc.rect(12, 12, pageWidth - 24, pageHeight - 24);
  
  // Main frame
  doc.setDrawColor(201, 162, 39);
  doc.setLineWidth(5);
  doc.rect(15, 15, pageWidth - 30, pageHeight - 30);
  
  // Inner border
  doc.setDrawColor(184, 150, 75);
  doc.setLineWidth(0.5);
  doc.rect(18, 18, pageWidth - 36, pageHeight - 36);
  
  // Corner decorations (ornate corners)
  const cornerSize = 10;
  const corners = [
    { x: 15, y: 15 },
    { x: pageWidth - 15 - cornerSize, y: 15 },
    { x: 15, y: pageHeight - 15 - cornerSize },
    { x: pageWidth - 15 - cornerSize, y: pageHeight - 15 - cornerSize },
  ];
  
  corners.forEach(pos => {
    doc.setFillColor(201, 162, 39);
    doc.rect(pos.x, pos.y, cornerSize, cornerSize, 'F');
    // Inner detail
    doc.setFillColor(253, 251, 245);
    doc.rect(pos.x + 2, pos.y + 2, cornerSize - 4, cornerSize - 4, 'F');
    doc.setFillColor(201, 162, 39);
    doc.rect(pos.x + 4, pos.y + 4, cornerSize - 8, cornerSize - 8, 'F');
  });

  // ==================== HEADER SECTION - LEFT SIDE ====================
  
  // Republic header (left side)
  doc.setFont(template.fontFamily, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 58, 95);
  doc.text('RÉPUBLIQUE DU CAMEROUN', 35, 32);
  
  doc.setFontSize(8);
  doc.setFont(template.fontFamily, 'italic');
  doc.setTextColor(100, 100, 100);
  doc.text('Paix – Travail – Patrie', 35, 38);
  
  // Ministry
  doc.setFontSize(10);
  doc.setFont(template.fontFamily, 'normal');
  doc.setTextColor(30, 58, 95);
  doc.text('MINISTÈRE DE L\'ENSEIGNEMENT SUPÉRIEUR', 35, 46);

  // ==================== HEADER SECTION - RIGHT SIDE ====================
  
  // Institution name (right side)
  doc.setFontSize(12);
  doc.setFont(template.fontFamily, 'bold');
  doc.text(tenant.name.toUpperCase(), pageWidth - 35, 32, { align: 'right' });
  
  // Additional institution info
  if (tenant.description) {
    doc.setFontSize(8);
    doc.setFont(template.fontFamily, 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(tenant.description.substring(0, 50), pageWidth - 35, 38, { align: 'right' });
  }

  // ==================== CENTER HEADER SEPARATOR ====================
  
  // Decorative line under header
  doc.setDrawColor(201, 162, 39);
  doc.setLineWidth(1);
  doc.line(35, 52, pageWidth - 35, 52);
  
  // Central rosette
  const rosetteCenterX = centerX;
  const rosetteCenterY = 58;
  
  doc.setDrawColor(201, 162, 39);
  doc.setLineWidth(1.2);
  doc.circle(rosetteCenterX, rosetteCenterY, 10);
  doc.circle(rosetteCenterX, rosetteCenterY, 7);
  doc.circle(rosetteCenterX, rosetteCenterY, 4);
  
  // Radiating lines
  for (let i = 0; i < 8; i++) {
    const angle = (i * 45) * Math.PI / 180;
    const x1 = rosetteCenterX + Math.cos(angle) * 11;
    const y1 = rosetteCenterY + Math.sin(angle) * 11;
    const x2 = rosetteCenterX + Math.cos(angle) * 14;
    const y2 = rosetteCenterY + Math.sin(angle) * 14;
    doc.line(x1, y1, x2, y2);
  }

  // ==================== DIPLOMA TITLE ====================
  
  doc.setFontSize(28);
  doc.setFont(template.fontFamily, 'bold');
  doc.setTextColor(201, 162, 39);
  doc.text('DIPLOME', centerX, 82, { align: 'center' });
  
  doc.setFontSize(16);
  doc.setTextColor(30, 58, 95);
  doc.text(diploma.degreeType?.toUpperCase() || 'LICENCE', centerX, 94, { align: 'center' });

  // Decorative separator
  doc.setDrawColor(201, 162, 39);
  doc.setLineWidth(0.5);
  doc.line(centerX - 50, 98, centerX - 15, 98);
  doc.line(centerX + 15, 98, centerX + 50, 98);
  doc.circle(centerX, 98, 2, 'F');

  // ==================== CERTIFICATE TEXT ====================
  
  doc.setFontSize(10);
  doc.setFont(template.fontFamily, 'normal');
  doc.setTextColor(51, 51, 51);
  doc.text('Le présent diplôme certifie que', centerX, 110, { align: 'center' });

  // Student name - prominent
  doc.setFontSize(24);
  doc.setFont(template.fontFamily, 'bold');
  doc.setTextColor(30, 58, 95);
  const studentFullName = `${diploma.studentFirstName || ''} ${diploma.studentName}`.trim();
  doc.text(studentFullName.toUpperCase(), centerX, 126, { align: 'center' });

  // Matricule
  doc.setFontSize(9);
  doc.setFont(template.fontFamily, 'normal');
  doc.setTextColor(102, 102, 102);
  doc.text(`Matricule: ${diploma.studentMatricule}`, centerX, 134, { align: 'center' });

  // Birth info
  if (diploma.dateOfBirth || diploma.placeOfBirth) {
    let birthText = '';
    if (diploma.dateOfBirth) birthText += `Né(e) le ${formatDate(diploma.dateOfBirth)}`;
    if (diploma.placeOfBirth) birthText += ` à ${diploma.placeOfBirth}`;
    doc.text(birthText, centerX, 142, { align: 'center' });
  }

  // Degree info line
  doc.setFontSize(10);
  doc.setTextColor(51, 51, 51);
  doc.text('A satisfait aux exigences académiques et obtenu le diplôme de', centerX, 152, { align: 'center' });

  // Degree and field in one line (landscape optimized)
  doc.setFontSize(14);
  doc.setFont(template.fontFamily, 'bold');
  doc.setTextColor(30, 58, 95);
  let degreeLine = diploma.degreeType || 'Licence';
  if (diploma.fieldOfStudy) degreeLine += ` en ${diploma.fieldOfStudy}`;
  doc.text(degreeLine, centerX, 164, { align: 'center' });

  // Specialization
  if (diploma.specialization) {
    doc.setFontSize(12);
    doc.setFont(template.fontFamily, 'normal');
    doc.setTextColor(70, 70, 70);
    doc.text(`Spécialité: ${diploma.specialization}`, centerX, 172, { align: 'center' });
  }

  // Mention (highlighted)
  if (diploma.mention) {
    doc.setFontSize(12);
    doc.setFont(template.fontFamily, 'bold');
    doc.setTextColor(139, 0, 0);
    doc.text(`Mention: ${diploma.mention}`, centerX, 182, { align: 'center' });
  }

  // ==================== SIGNATURES SECTION - LANDSCAPE LAYOUT ====================
  
  const signatureY = pageHeight - 55;
  const signatureSpacing = 85;
  const signatureStartX = centerX - ((signatories.length - 1) * signatureSpacing) / 2;

  // Date (left side)
  doc.setFontSize(9);
  doc.setFont(template.fontFamily, 'normal');
  doc.setTextColor(59, 42, 10);
  const dateText = diploma.graduationDate 
    ? `Délivré le ${formatDate(diploma.graduationDate)}`
    : `Délivré le ${formatDate(new Date())}`;
  doc.text(dateText, 50, signatureY - 5);

  // Signatories
  signatories.forEach((signatory, index) => {
    const x = signatureStartX + index * signatureSpacing;
    
    // Signature line
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.3);
    doc.line(x - 30, signatureY, x + 30, signatureY);
    
    // Name and title
    doc.setFontSize(9);
    doc.setFont(template.fontFamily, 'bold');
    doc.setTextColor(30, 58, 95);
    doc.text(signatory.name, x, signatureY + 5, { align: 'center' });
    
    doc.setFontSize(8);
    doc.setFont(template.fontFamily, 'normal');
    doc.setTextColor(102, 102, 102);
    doc.text(signatory.title, x, signatureY + 10, { align: 'center' });
  });

  // ==================== SECURITY FEATURES ====================
  
  // Wax seal simulation (left side)
  const sealX = 55;
  const sealY = pageHeight - 80;
  const sealRadius = 15;
  
  // Outer glow
  doc.setFillColor(198, 40, 40);
  doc.circle(sealX, sealY, sealRadius + 2, 'F');
  
  // Main seal
  doc.setFillColor(139, 0, 0);
  doc.circle(sealX, sealY, sealRadius, 'F');
  
  // Inner ring
  doc.setDrawColor(247, 224, 138);
  doc.setLineWidth(0.4);
  doc.circle(sealX, sealY, sealRadius - 4);
  
  // Seal text
  doc.setFontSize(5);
  doc.setFont(template.fontFamily, 'bold');
  doc.setTextColor(247, 224, 138);
  doc.text('SCEAU', sealX, sealY - 1.5, { align: 'center' });
  doc.text('OFFICIEL', sealX, sealY + 3, { align: 'center' });

  // QR Code area (right side)
  const qrX = pageWidth - 55;
  const qrY = pageHeight - 80;
  
  if (qrCodeBase64) {
    try {
      doc.addImage(qrCodeBase64, 'PNG', qrX - 12, qrY - 12, 24, 24);
    } catch {
      drawQRPlaceholder(doc, qrX, qrY);
    }
  } else {
    drawQRPlaceholder(doc, qrX, qrY);
  }

  // ==================== FOOTER - VERIFICATION INFO ====================
  
  // Verification code
  if (diploma.verificationCode) {
    doc.setFontSize(8);
    doc.setFont('courier', 'normal');
    doc.setTextColor(30, 58, 95);
    doc.text(`Code de vérification: ${diploma.verificationCode}`, centerX, pageHeight - 32, { align: 'center' });
  }

  // Serial number and hash
  doc.setFontSize(7);
  doc.setTextColor(130, 130, 130);
  doc.text(`N°: ${diploma.id.substring(0, 8).toUpperCase()}`, centerX, pageHeight - 25, { align: 'center' });

  if (diploma.sealHash) {
    doc.text(`Hash: ${diploma.sealHash.substring(0, 20)}...`, centerX, pageHeight - 19, { align: 'center' });
  }

  // Verification URL
  if (verificationUrl) {
    doc.setFontSize(7);
    doc.setTextColor(0, 102, 180);
    doc.text(`Vérifier en ligne: ${verificationUrl.replace('https://', '')}`, centerX, pageHeight - 13, { align: 'center' });
  }

  // Footer line
  doc.setFontSize(7);
  doc.setFont(template.fontFamily, 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text(`Document officiel – ${tenant.name} – ${new Date().getFullYear()}`, centerX, pageHeight - 6, { align: 'center' });

  // Return as buffer
  return Buffer.from(doc.output('arraybuffer'));
}

// Helper function to draw QR placeholder
function drawQRPlaceholder(doc: jsPDF, qrX: number, qrY: number) {
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.rect(qrX - 12, qrY - 12, 24, 24);
  doc.setFontSize(5);
  doc.setTextColor(150, 150, 150);
  doc.text('QR Code', qrX, qrY, { align: 'center' });
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  const options: Intl.DateTimeFormatOptions = { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  };
  return new Intl.DateTimeFormat('fr-FR', options).format(d);
}

// Generate QR code data URL using the qrcode library
export async function generateQRCodeDataUrl(data: string): Promise<string> {
  try {
    const qrDataUrl = await QRCode.toDataURL(data, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      quality: 0.92,
      margin: 1,
      width: 200,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
    return qrDataUrl;
  } catch (error) {
    console.error('Error generating QR code:', error);
    // Fallback to placeholder
    return `data:text/plain;base64,${Buffer.from(data).toString('base64')}`;
  }
}
