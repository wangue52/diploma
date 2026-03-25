import { chromium, type Browser, type Page } from 'playwright';
import type { Diploma, Tenant, Signatory } from '@prisma/client';
import { 
  generateDiplomaHTML as generateOfficialDiplomaHTML, 
  generateDiplomaSVG as generateOfficialDiplomaSVG,
  type DiplomaTemplateData 
} from './diploma-template';

interface DiplomaPDFData {
  diploma: Diploma;
  tenant: Tenant;
  signatories?: Signatory[];
  verificationUrl?: string;
  qrCodeBase64?: string;
  borderStyle?: string;
  borderColor?: string;
}

// Singleton browser instance
let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser) {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });
  }
  return browser;
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

/**
 * Generate PDF for a diploma using the official Cameroon template
 * Format: A4 Landscape (297mm x 210mm)
 */
export async function generateDiplomaPDF(data: DiplomaPDFData): Promise<Buffer> {
  const browserInstance = await getBrowser();
  const page = await browserInstance.newPage();
  
  try {
    // Prepare template data
    const templateData: DiplomaTemplateData = {
      diploma: data.diploma,
      tenant: data.tenant,
      signatories: data.signatories,
      verificationUrl: data.verificationUrl,
      qrCodeSvg: data.qrCodeBase64,
    };
    
    // Generate HTML from official template
    const html = generateOfficialDiplomaHTML(templateData);
    
    // Use domcontentloaded instead of networkidle to avoid waiting for external resources
    await page.setContent(html, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    
    // Wait a short time for any inline images to render
    await page.waitForTimeout(500);
    
    // Generate PDF (A4 landscape to match the diploma proportions)
    const pdfBuffer = await page.pdf({
      format: 'A4',
      landscape: true, // Landscape mode for 1050x750 aspect ratio
      printBackground: true,
      margin: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      },
      scale: 1,
    });
    
    return Buffer.from(pdfBuffer);
  } finally {
    await page.close();
  }
}

/**
 * Generate preview HTML for real-time display in browser
 */
export function generateDiplomaPreviewHTML(data: DiplomaPDFData): string {
  const templateData: DiplomaTemplateData = {
    diploma: data.diploma,
    tenant: data.tenant,
    signatories: data.signatories,
    verificationUrl: data.verificationUrl,
    qrCodeSvg: data.qrCodeBase64,
  };
  
  return generateOfficialDiplomaHTML(templateData);
}

/**
 * Generate SVG directly for embedding
 */
export function generateDiplomaSVG(data: DiplomaPDFData): string {
  const templateData: DiplomaTemplateData = {
    diploma: data.diploma,
    tenant: data.tenant,
    signatories: data.signatories,
    verificationUrl: data.verificationUrl,
    qrCodeSvg: data.qrCodeBase64,
  };
  
  return generateOfficialDiplomaSVG(templateData);
}
