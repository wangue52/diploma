import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';

// Student data interface for diploma
export interface StudentDiplomaData {
  N: number;
  NOM: string;
  GENRE: 'M' | 'F';
  MATRICULE: string;
  DATE_NAIS: string;
  LIEU_NAIS: string;
  L1?: number;
  L2?: number;
  L3?: number;
  M1?: number;
  M2?: number;
  D1?: number;
  D2?: number;
  D3?: number;
  MOYENNE?: number;
  MENTION: string;
  MENTION_A_NTREE?: string;
  ENTREE: number;
  FILIERE: string;
  SPECIALITE: string;
  OPTION?: string;
  DATE_JURY: string;
  SESSION: string;
  ETABLISSEMENT: string;
  ETABLISSEMENT_A?: string;
  DIPLOME: string;
  DIPLOME_A?: string;
}

// Calculate average based on cycle
export function calculateAverage(student: StudentDiplomaData): number {
  if (!student) {
    return 0;
  }
  const { L1, L2, L3, M1, M2, D1, D2, D3 } = student;
  
  // License (L1, L2, L3)
  const licenseGrades = [L1, L2, L3].filter(grade => grade !== undefined && grade !== null) as number[];
  if (licenseGrades.length > 0) {
    const sum = licenseGrades.reduce((acc, grade) => acc + grade, 0);
    return Math.round((sum / licenseGrades.length) * 100) / 100;
  }
  
  // Master (M1, M2)
  const masterGrades = [M1, M2].filter(grade => grade !== undefined && grade !== null) as number[];
  if (masterGrades.length > 0) {
    const sum = masterGrades.reduce((acc, grade) => acc + grade, 0);
    return Math.round((sum / masterGrades.length) * 100) / 100;
  }
  
  // Doctorat (D1, D2, D3)
  const doctoratGrades = [D1, D2, D3].filter(grade => grade !== undefined && grade !== null) as number[];
  if (doctoratGrades.length > 0) {
    const sum = doctoratGrades.reduce((acc, grade) => acc + grade, 0);
    return Math.round((sum / doctoratGrades.length) * 100) / 100;
  }
  
  return 0;
}

// Hash password using bcrypt (compatible with seed.ts)
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Verify password using bcrypt
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  // Check if it's a bcrypt hash (starts with $2a$, $2b$, or $2y$)
  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(password, storedHash);
  }
  
  // Fallback for legacy PBKDF2 hashes (if any exist)
  const [salt, hash] = storedHash.split(':');
  if (!salt || !hash) return false;
  
  const derivedKey = await new Promise<string>((resolve, reject) => {
    crypto.pbkdf2(password, salt, 100000, 64, 'sha512', (err, key) => {
      if (err) reject(err);
      else resolve(key.toString('hex'));
    });
  });
  
  return derivedKey === hash;
}

// Generate SHA-256 hash for diploma sealing
export function generateSealHash(data: {
  id?: string;
  matricule: string;
  studentName: string;
  studentFirstName?: string | null;
  dateOfBirth?: Date | string | null;
  degreeType: string;
  fieldOfStudy: string;
  graduationDate?: Date | string | null;
  institutionId?: string;
  tenantId?: string;
  mention?: string | null;
  timestamp?: Date;
}): string {
  const timestamp = data.timestamp || new Date();
  const gradDateStr = data.graduationDate 
    ? new Date(data.graduationDate).toISOString().split('T')[0] 
    : 'unknown';
  const dobStr = data.dateOfBirth 
    ? new Date(data.dateOfBirth).toISOString().split('T')[0] 
    : 'unknown';
  const sealData = [
    data.id || '',
    data.matricule,
    data.studentName,
    data.studentFirstName || '',
    dobStr,
    data.degreeType,
    data.fieldOfStudy,
    gradDateStr,
    data.institutionId || data.tenantId || '',
    data.mention || '',
    timestamp.toISOString(),
  ].join('|');
  
  return crypto.createHash('sha256').update(sealData).digest('hex');
}

// Generate unique verification code
export function generateVerificationCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'DS-'; // DiplomaSecure prefix
  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) code += '-';
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code; // Format: DS-XXXX-XXXX-XXXX
}

// Generate QR code as Base64 PNG image
export async function generateQRCodeBase64(data: string): Promise<string> {
  try {
    // Generate QR code as Data URL (base64 PNG)
    const dataUrl = await QRCode.toDataURL(data, {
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
    return dataUrl;
  } catch (error) {
    console.error('Error generating QR code:', error);
    // Fallback to simple placeholder
    return generateSimpleQRPattern(data);
  }
}

// Generate QR code as SVG string
export async function generateQRCodeSVG(data: string): Promise<string> {
  try {
    const svg = await QRCode.toString(data, {
      errorCorrectionLevel: 'M',
      type: 'svg',
      margin: 1,
      width: 200,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
    return svg;
  } catch (error) {
    console.error('Error generating QR code SVG:', error);
    return generateSimpleQRPattern(data);
  }
}

// Fallback simple QR pattern (used only if qrcode library fails)
function generateSimpleQRPattern(data: string): string {
  // Simple QR-like pattern (for demo purposes)
  // In production, use a proper QR code library
  const size = 200;
  const moduleCount = 25;
  const moduleSize = size / moduleCount;
  
  // Create a simple pattern based on hash of data
  const hash = crypto.createHash('md5').update(data).digest('hex');
  
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`;
  svg += `<rect width="${size}" height="${size}" fill="white"/>`;
  
  // Position patterns (corners)
  const drawPositionPattern = (x: number, y: number) => {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) {
        const isOuter = i === 0 || i === 6 || j === 0 || j === 6;
        const isInner = i >= 2 && i <= 4 && j >= 2 && j <= 4;
        if (isOuter || isInner) {
          svg += `<rect x="${(x + i) * moduleSize}" y="${(y + j) * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="black"/>`;
        }
      }
    }
  };
  
  drawPositionPattern(0, 0);
  drawPositionPattern(moduleCount - 7, 0);
  drawPositionPattern(0, moduleCount - 7);
  
  // Data modules (pseudo-random based on hash)
  for (let i = 0; i < moduleCount; i++) {
    for (let j = 0; j < moduleCount; j++) {
      // Skip position patterns
      if ((i < 8 && j < 8) || (i > moduleCount - 9 && j < 8) || (i < 8 && j > moduleCount - 9)) continue;
      
      const charIndex = (i * moduleCount + j) % hash.length;
      const shouldFill = parseInt(hash[charIndex], 16) % 2 === 0;
      
      if (shouldFill) {
        svg += `<rect x="${i * moduleSize}" y="${j * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="black"/>`;
      }
    }
  }
  
  svg += '</svg>';
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// Generate random token
export function generateToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

// Generate random password
export function generateRandomPassword(length: number = 12): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const special = '!@#$%&*';
  const allChars = lowercase + uppercase + numbers + special;
  
  let password = '';
  
  // Ensure at least one of each type
  password += lowercase.charAt(Math.floor(Math.random() * lowercase.length));
  password += uppercase.charAt(Math.floor(Math.random() * uppercase.length));
  password += numbers.charAt(Math.floor(Math.random() * numbers.length));
  password += special.charAt(Math.floor(Math.random() * special.length));
  
  // Fill the rest randomly
  for (let i = password.length; i < length; i++) {
    password += allChars.charAt(Math.floor(Math.random() * allChars.length));
  }
  
  // Shuffle the password
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

// Simple encryption for sensitive data (AES-256-GCM)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-encryption-key-change-in-production-32b';

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decrypt(encryptedData: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
  
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
