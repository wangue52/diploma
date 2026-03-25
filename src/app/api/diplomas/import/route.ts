import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPermission } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateSealHash, generateVerificationCode } from '@/lib/crypto';
import * as XLSX from 'xlsx';

// 📋 Mapping des colonnes Excel vers les champs Diplôme
// INFORMATIONS PERSONNELLES
const COLUMN_MAPPING: Record<string, string> = {
  'N': 'order',
  'NOM': 'studentName',
  'GENRE': 'gender',
  'MATRICULE': 'studentMatricule',
  'DATE_NAIS': 'dateOfBirth',
  'DATE_NAISSANCE': 'dateOfBirth',
  'LIEU_NAIS': 'placeOfBirth',
  'LIEU_NAISSANCE': 'placeOfBirth',
  'NATIONALITE': 'nationality',
  
  // 📊 NOTES PAR CYCLE
  // Cycle Licence (3 ans)
  'L1': 'noteL1',
  'NOTE_L1': 'noteL1',
  'L2': 'noteL2',
  'NOTE_L2': 'noteL2',
  'L3': 'noteL3',
  'NOTE_L3': 'noteL3',
  // Cycle Master (2 ans)
  'M1': 'noteM1',
  'NOTE_M1': 'noteM1',
  'M2': 'noteM2',
  'NOTE_M2': 'noteM2',
  // Cycle Doctorat (3 ans)
  'D1': 'noteD1',
  'NOTE_D1': 'noteD1',
  'D2': 'noteD2',
  'NOTE_D2': 'noteD2',
  'D3': 'noteD3',
  'NOTE_D3': 'noteD3',
  
  // 📜 INFORMATIONS DIPLÔME
  'MOYENNE': 'average',
  'MENTION': 'mention',
  'MENTION_A_NTREE': 'entryMention',
  'MENTION_ENTREE': 'entryMention',
  'ENTREE': 'entryYear',
  'ANNEE_ENTREE': 'entryYear',
  'TYPE_DIPLOME': 'degreeType',
  'DIPLOME': 'degreeType',
  'DIPLOME_A': 'degreeTypeOther',
  'FILIERE': 'fieldOfStudy',
  'SPECIALITE': 'specialization',
  'OPTION': 'option',
  'DATE_JURY': 'graduationDate',
  'SESSION': 'session',
  'ETABLISSEMENT': 'establishment',
  'ETABLISSEMENT_A': 'establishmentOther',
  'GPA': 'gpa',
  'CREDITS': 'credits',
  'OBSERVATIONS': 'observations',
};

// Parse date from various formats
function parseDate(value: string | number | null | undefined): Date | null {
  if (!value) return null;
  
  // If it's an Excel serial date number
  if (typeof value === 'number') {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
    return isNaN(date.getTime()) ? null : date;
  }
  
  const strValue = String(value).trim();
  if (!strValue) return null;
  
  // Try various date formats
  const formats = [
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // DD/MM/YYYY
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/, // YYYY-MM-DD
    /^(\d{1,2})-(\d{1,2})-(\d{4})$/, // DD-MM-YYYY
  ];
  
  for (const format of formats) {
    const match = strValue.match(format);
    if (match) {
      let day: number, month: number, year: number;
      
      if (format === formats[1]) {
        year = parseInt(match[1]);
        month = parseInt(match[2]) - 1;
        day = parseInt(match[3]);
      } else {
        day = parseInt(match[1]);
        month = parseInt(match[2]) - 1;
        year = parseInt(match[3]);
      }
      
      const date = new Date(year, month, day);
      return isNaN(date.getTime()) ? null : date;
    }
  }
  
  const parsed = new Date(strValue);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }
  
  return null;
}

// Parse a row of data
function parseRow(row: Record<string, any>, headers: string[]): Partial<DiplomaImportData> {
  const data: Partial<DiplomaImportData> = {};
  
  for (const header of headers) {
    const normalizedHeader = header.toUpperCase().replace(/\s+/g, '_');
    const fieldName = COLUMN_MAPPING[normalizedHeader] || COLUMN_MAPPING[header];
    
    if (!fieldName) continue;
    
    const value = row[header];
    
    switch (fieldName) {
      case 'dateOfBirth':
      case 'graduationDate':
        data[fieldName] = parseDate(value);
        break;
      case 'average':
      case 'gpa':
      // Notes Licence
      case 'noteL1':
      case 'noteL2':
      case 'noteL3':
      // Notes Master
      case 'noteM1':
      case 'noteM2':
      // Notes Doctorat
      case 'noteD1':
      case 'noteD2':
      case 'noteD3':
        data[fieldName] = value ? parseFloat(String(value).replace(',', '.')) : null;
        break;
      case 'entryYear':
      case 'credits':
        data[fieldName] = value ? parseInt(String(value)) : null;
        break;
      default:
        data[fieldName] = value ? String(value).trim() : null;
    }
  }
  
  return data;
}

interface DiplomaImportData {
  studentMatricule: string;
  studentName: string;
  gender?: string;
  dateOfBirth?: Date | null;
  placeOfBirth?: string;
  nationality?: string;
  fieldOfStudy: string;
  specialization?: string;
  option?: string;
  degreeType: string;
  degreeTypeOther?: string;
  mention?: string;
  entryMention?: string;
  average?: number | null;
  // Notes Licence
  noteL1?: number | null;
  noteL2?: number | null;
  noteL3?: number | null;
  // Notes Master
  noteM1?: number | null;
  noteM2?: number | null;
  // Notes Doctorat
  noteD1?: number | null;
  noteD2?: number | null;
  noteD3?: number | null;
  // Autres
  entryYear?: number | null;
  session?: string;
  establishment?: string;
  establishmentOther?: string;
  graduationDate?: Date | null;
  gpa?: number | null;
  credits?: number | null;
  observations?: string;
}

// POST /api/diplomas/import - Import diplomas from Excel/CSV
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!hasPermission(user.role, 'diploma:create')) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const degreeType = formData.get('degreeType') as string; // Type de diplôme OBLIGATOIRE
    const tenantId = formData.get('tenantId') as string || user.tenantId;
    let academicYearId = formData.get('academicYearId') as string || null;
    let classLevelId = formData.get('classLevelId') as string || null;
    const autoSeal = formData.get('autoSeal') === 'true';

    // Valider le type de diplôme
    if (!degreeType || !['Licence', 'Master', 'Doctorat'].includes(degreeType)) {
      return NextResponse.json({ 
        error: 'Type de diplôme manquant ou invalide. Veuillez sélectionner Licence, Master ou Doctorat.' 
      }, { status: 400 });
    }

    // Nettoyer les chaînes vides
    if (academicYearId === '' || academicYearId === 'null' || academicYearId === 'undefined') {
      academicYearId = null;
    }
    if (classLevelId === '' || classLevelId === 'null' || classLevelId === 'undefined') {
      classLevelId = null;
    }

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    // Validate academic year if provided
    if (academicYearId) {
      const academicYear = await db.academicYear.findUnique({
        where: { id: academicYearId },
      });
      if (!academicYear) {
        return NextResponse.json({ 
          error: 'Année scolaire invalide. Veuillez d\'abord créer une année scolaire dans la section "Années scolaires" ou laisser ce champ vide.' 
        }, { status: 400 });
      }
      // Vérifier que l'année scolaire appartient au bon tenant (sauf pour SUPER_ADMIN)
      if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER') {
        if (academicYear.tenantId !== tenantId) {
          return NextResponse.json({ 
            error: 'Année scolaire invalide pour cette organisation. Veuillez sélectionner une année scolaire correspondant à votre établissement.' 
          }, { status: 400 });
        }
      }
    }

    // Validate class level if provided
    if (classLevelId && classLevelId.trim() !== '') {
      const classLevel = await db.classLevel.findUnique({
        where: { id: classLevelId },
      });
      if (!classLevel) {
        return NextResponse.json({ error: 'Classe/Niveau invalide. Veuillez sélectionner une classe existante ou laisser vide.' }, { status: 400 });
      }
      // Vérifier que la classe appartient au bon tenant (sauf pour SUPER_ADMIN)
      if (user.role !== 'SUPER_ADMIN' && user.role !== 'SYSTEM_OWNER') {
        if (classLevel.tenantId !== tenantId) {
          return NextResponse.json({ error: 'Classe/Niveau invalide pour cette organisation' }, { status: 400 });
        }
      }
    }

    // Check tenant quota
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      include: { _count: { select: { diplomas: true } } },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant introuvable' }, { status: 404 });
    }

    // Read file content
    const fileBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(fileBuffer);
    
    // Parse Excel file using xlsx library
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON
    const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { 
      raw: false,
      dateNF: 'yyyy-mm-dd'
    });
    
    if (jsonData.length === 0) {
      return NextResponse.json({ error: 'Fichier vide ou format invalide' }, { status: 400 });
    }

    // Get headers from first row
    const headers = Object.keys(jsonData[0]);
    
    const results = {
      success: [] as any[],
      errors: [] as any[],
      duplicates: [] as any[],
    };

    for (let i = 0; i < jsonData.length; i++) {
      const rowData = jsonData[i];
      
      try {
        // Parse row
        const diplomaData = parseRow(rowData, headers);
        
        // Validate required fields
        if (!diplomaData.studentMatricule) {
          results.errors.push({
            row: i + 2, // +2 because Excel rows start at 1 and we have header
            error: 'Matricule manquant',
            data: rowData,
          });
          continue;
        }

        if (!diplomaData.studentName) {
          results.errors.push({
            row: i + 2,
            error: 'Nom manquant',
            data: rowData,
          });
          continue;
        }

        // Check for duplicate matricule
        const existing = await db.diploma.findFirst({
          where: {
            tenantId,
            studentMatricule: diplomaData.studentMatricule,
          },
        });

        if (existing) {
          results.duplicates.push({
            row: i + 2,
            matricule: diplomaData.studentMatricule,
            existingId: existing.id,
          });
          continue;
        }

        // Generate verification code
        const verificationCode = generateVerificationCode();
        
        // Create diploma with new fields
        const diploma = await db.diploma.create({
          data: {
            tenantId,
            studentMatricule: diplomaData.studentMatricule,
            studentName: diplomaData.studentName,
            studentFirstName: diplomaData.studentName.split(' ')[0] || '',
            studentLastName: diplomaData.studentName.split(' ').slice(1).join(' ') || '',
            gender: diplomaData.gender,
            dateOfBirth: diplomaData.dateOfBirth,
            placeOfBirth: diplomaData.placeOfBirth,
            nationality: diplomaData.nationality || 'Camerounaise',
            // Notes Licence
            noteL1: diplomaData.noteL1,
            noteL2: diplomaData.noteL2,
            noteL3: diplomaData.noteL3,
            // Notes Master
            noteM1: diplomaData.noteM1,
            noteM2: diplomaData.noteM2,
            // Notes Doctorat
            noteD1: diplomaData.noteD1,
            noteD2: diplomaData.noteD2,
            noteD3: diplomaData.noteD3,
            // Résultats
            average: diplomaData.average,
            entryMention: diplomaData.entryMention,
            entryYear: diplomaData.entryYear,
            // Diplôme - Utiliser le degreeType du formulaire
            degreeType: degreeType,
            degreeTypeOther: diplomaData.degreeTypeOther,
            fieldOfStudy: diplomaData.fieldOfStudy || 'Non spécifié',
            specialization: diplomaData.specialization,
            option: diplomaData.option,
            establishment: diplomaData.establishment,
            establishmentOther: diplomaData.establishmentOther,
            graduationDate: diplomaData.graduationDate,
            session: diplomaData.session,
            mention: diplomaData.mention,
            gpa: diplomaData.gpa || diplomaData.average,
            credits: diplomaData.credits,
            observations: diplomaData.observations,
            // Contexte académique
            academicYearId: academicYearId || null,
            classLevelId: classLevelId || null,
            verificationCode,
            status: autoSeal ? 'SIGNED' : 'DRAFT',
          },
        });

        // Auto seal if requested
        if (autoSeal) {
          const sealHash = generateSealHash({
            matricule: diploma.studentMatricule,
            studentName: diploma.studentName,
            degreeType: diploma.degreeType,
            fieldOfStudy: diploma.fieldOfStudy,
            graduationDate: diploma.graduationDate || new Date(),
            institutionId: tenantId,
          });

          await db.diploma.update({
            where: { id: diploma.id },
            data: {
              sealHash,
              sealedAt: new Date(),
              sealedBy: user.id,
              sealAlgorithm: 'SHA-256',
              verificationUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/verify/${sealHash}`,
            },
          });
        }

        results.success.push({
          row: i + 2,
          id: diploma.id,
          matricule: diploma.studentMatricule,
          name: diploma.studentName,
        });

      } catch (error: any) {
        results.errors.push({
          row: i + 2,
          error: error.message || 'Erreur de traitement',
        });
      }
    }

    // Log import action
    await db.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: 'IMPORT_DIPLOMAS',
        entityType: 'DIPLOMA',
        details: {
          file: file.name,
          degreeType: degreeType,
          totalRows: jsonData.length,
          success: results.success.length,
          errors: results.errors.length,
          duplicates: results.duplicates.length,
        },
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      summary: {
        total: jsonData.length,
        imported: results.success.length,
        errors: results.errors.length,
        duplicates: results.duplicates.length,
      },
      details: results,
    });

  } catch (error: any) {
    console.error('Import error:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'import' },
      { status: 500 }
    );
  }
}

// GET /api/diplomas/import/template - Download Excel template
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const degreeType = searchParams.get('degreeType') || 'Licence'; // Licence, Master, Doctorat

    // Get tenant info for customization
    const tenant = await db.tenant.findUnique({
      where: { id: user.tenantId },
    });

    // Get active signatories for this tenant
    const signatories = await db.signatory.findMany({
      where: {
        isActive: true,
        user: {
          tenantId: user.tenantId,
        },
      },
      select: {
        id: true,
        title: true,
        user: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    // 🎯 Déterminer les colonnes de notes selon le type de diplôme
    let noteColumns: string[] = [];
    let sampleNotes: string[][] = [];
    let cycleInfo = '';

    if (degreeType === 'Licence') {
      noteColumns = ['L1', 'L2', 'L3'];
      cycleInfo = 'Cycle Licence (3 ans)';
      sampleNotes = [
        ['12.50', '13.00', '14.50'],
        ['14.00', '15.00', '16.00'],
        ['16.00', '17.00', '18.00'],
      ];
    } else if (degreeType === 'Master') {
      noteColumns = ['M1', 'M2'];
      cycleInfo = 'Cycle Master (2 ans)';
      sampleNotes = [
        ['13.50', '14.00'],
        ['15.00', '15.50'],
        ['17.00', '17.50'],
      ];
    } else if (degreeType === 'Doctorat') {
      noteColumns = ['D1', 'D2', 'D3'];
      cycleInfo = 'Cycle Doctorat (3 ans)';
      sampleNotes = [
        ['14.00', '15.00', '16.00'],
        ['16.00', '17.00', '17.50'],
        ['17.00', '18.00', '18.50'],
      ];
    }

    // Create main data sheet with headers
    const dataHeaders = [
      'N',
      'NOM *',
      'GENRE (M/F)',
      'MATRICULE *',
      'DATE_NAISSANCE (JJ/MM/AAAA)',
      'LIEU_NAISSANCE',
      'NATIONALITE',
      ...noteColumns,
      'MOYENNE *',
      'MENTION',
      'MENTION_ENTREE',
      'ANNEE_ENTREE',
      'TYPE_DIPLOME *',
      'FILIERE *',
      'SPECIALITE',
      'OPTION',
      'DATE_JURY (JJ/MM/AAAA)',
      'SESSION',
      'ETABLISSEMENT',
      'GPA',
      'CREDITS',
      'OBSERVATIONS',
    ];

    // Sample data rows with examples
    const sampleData = [
      [
        '1',
        'NKOLO MVOGO Jean Pierre',
        'M',
        '21A12345',
        '15/03/1999',
        'Yaoundé',
        'Camerounaise',
        ...sampleNotes[0],
        degreeType === 'Master' ? '13.75' : (degreeType === 'Doctorat' ? '15.00' : '13.33'),
        degreeType === 'Master' ? 'Assez Bien' : (degreeType === 'Doctorat' ? 'Bien' : 'Assez Bien'),
        'Bien',
        '2021',
        degreeType,
        'Informatique',
        'Génie Logiciel',
        'Systèmes Distribués',
        '26/06/2024',
        'Normale 2024',
        'Université de Yaoundé I',
        degreeType === 'Master' ? '3.50' : (degreeType === 'Doctorat' ? '3.80' : '3.30'),
        degreeType === 'Master' ? '120' : (degreeType === 'Doctorat' ? '180' : '180'),
        '',
      ],
      [
        '2',
        'MBANG EUSSA Marie Claire',
        'F',
        '21A12346',
        '20/05/2000',
        'Douala',
        'Camerounaise',
        ...sampleNotes[1],
        degreeType === 'Master' ? '15.25' : (degreeType === 'Doctorat' ? '17.17' : '15.00'),
        'Bien',
        'Assez Bien',
        '2021',
        degreeType,
        'Sciences Économiques',
        'Économie Appliquée',
        'Monnaie et Finance',
        '28/06/2024',
        'Normale 2024',
        'Université de Douala',
        degreeType === 'Master' ? '3.80' : (degreeType === 'Doctorat' ? '4.00' : '3.70'),
        degreeType === 'Master' ? '120' : (degreeType === 'Doctorat' ? '180' : '180'),
        '',
      ],
      [
        '3',
        'ATANGANA ONDOUA Paul Henri',
        'M',
        '21A12347',
        '10/08/1998',
        'Bafoussam',
        'Camerounaise',
        ...sampleNotes[2],
        degreeType === 'Master' ? '17.25' : (degreeType === 'Doctorat' ? '17.83' : '17.00'),
        'Très Bien',
        'Bien',
        '2020',
        degreeType,
        'Sciences Juridiques',
        'Droit Public',
        'Droit Constitutionnel',
        '30/06/2024',
        'Normale 2024',
        'Université de Dschang',
        '4.00',
        degreeType === 'Master' ? '120' : (degreeType === 'Doctorat' ? '180' : '180'),
        'Mention Excellence',
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet([dataHeaders, ...sampleData]);

    // Set column widths
    ws['!cols'] = dataHeaders.map((h) => ({
      wch: Math.max(h.length, 12)
    }));

    // Create Instructions sheet
    const instructionsData = [
      [`=== TEMPLATE D'IMPORT DES DIPLÔMES ${degreeType.toUpperCase()} - DIPLOMASECURE PRO ===`],
      [''],
      ['Ministère de l\'Enseignement Supérieur du Cameroun'],
      ['Plateforme de Certification Académique'],
      [''],
      [`=== ${cycleInfo} ===`],
      [''],
      ['Ce fichier Excel doit être rempli par chaque établissement et retourné au Rectorat.'],
      [''],
      ['COLONNES OBLIGATOIRES (marquées avec *) :'],
      ['  - NOM : Nom complet de l\'étudiant en MAJUSCULES'],
      ['  - MATRICULE : Matricule officiel de l\'étudiant'],
      ['  - MOYENNE : Moyenne générale sur 20'],
      [`  - TYPE_DIPLOME : ${degreeType}`],
      ['  - FILIERE : Domaine d\'études (ex: Informatique, Droit, Médecine)'],
      [''],
      ['COLONNES DE NOTES POUR CE CYCLE :'],
      ...noteColumns.map(col => [`  - ${col} : Note sur 20`]),
      [''],
      ['FORMATS ACCEPTÉS :'],
      ['  - Dates : JJ/MM/AAAA (ex: 15/03/1999)'],
      ['  - Notes : Nombre décimal avec point ou virgule (ex: 14.50 ou 14,50)'],
      ['  - Genre : M (Masculin) ou F (Féminin)'],
      ['  - Nationalité : En toutes lettres (ex: Camerounaise)'],
      [''],
      ['MENTIONS POSSIBLES :'],
      ['  - Passable (10-12)'],
      ['  - Assez Bien (12-14)'],
      ['  - Bien (14-16)'],
      ['  - Très Bien (16-18)'],
      ['  - Excellent (18-20)'],
      [''],
      ['=== SIGNATAIRES DISPONIBLES POUR VOTRE ÉTABLISSEMENT ==='],
      [''],
    ];

    // Add signatories list
    if (signatories && signatories.length > 0) {
      instructionsData.push(['Les signataires suivants sont disponibles pour votre établissement :']);
      instructionsData.push(['']);
      signatories.forEach((s, i) => {
        instructionsData.push([`  ${i + 1}. ${s.user?.name || 'N/A'} - ${s.title}`]);
      });
    } else {
      instructionsData.push(['Aucun signataire configuré. Veuillez contacter l\'administrateur.']);
    }

    instructionsData.push(['']);
    instructionsData.push(['=== CONTACT ET SUPPORT ===']);
    instructionsData.push(['']);
    instructionsData.push(['Pour toute question, contactez :']);
    instructionsData.push(['  - Email : support@minesup.cm']);
    instructionsData.push(['  - Tél : (+237) 222 23 45 67']);
    instructionsData.push(['']);
    instructionsData.push(['Envoyer le fichier rempli à : import@minesup.cm']);
    instructionsData.push(['']);
    instructionsData.push(['=== INFORMATIONS ÉTABLISSEMENT ===']);
    instructionsData.push(['']);
    instructionsData.push([`Établissement : ${tenant?.name || 'Non défini'}`]);
    instructionsData.push([`Email contact : ${tenant?.contactEmail || 'Non défini'}`]);
    instructionsData.push([`Type de diplôme : ${degreeType}`]);
    instructionsData.push([`Date d'export : ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`]);

    const wsInstructions = XLSX.utils.aoa_to_sheet(instructionsData);
    wsInstructions['!cols'] = [{ wch: 80 }];

    // Create Mentions reference sheet
    const mentionsData = [
      ['=== RÉFÉRENTIEL DES MENTIONS ==='],
      [''],
      ['MENTION', 'MOYENNE MIN', 'MOYENNE MAX', 'GRADE'],
      ['Passable', '10.00', '11.99', 'C / Average'],
      ['Assez Bien', '12.00', '13.99', 'B / Good'],
      ['Bien', '14.00', '15.99', 'B+ / Very Good'],
      ['Très Bien', '16.00', '17.99', 'A / Excellent'],
      ['Excellent', '18.00', '20.00', 'A+ / Outstanding'],
    ];
    const wsMentions = XLSX.utils.aoa_to_sheet(mentionsData);
    wsMentions['!cols'] = [{ wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 }];

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Données ${degreeType}`);
    XLSX.utils.book_append_sheet(wb, wsInstructions, 'Instructions');
    XLSX.utils.book_append_sheet(wb, wsMentions, 'Référentiel Mentions');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    // Generate filename with tenant name and date
    const dateStr = new Date().toISOString().split('T')[0];
    const tenantSlug = tenant?.slug || 'etablissement';
    const filename = `template_${degreeType.toLowerCase()}_${tenantSlug}_${dateStr}.xlsx`;

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error: any) {
    console.error('Template generation error:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la génération du template' },
      { status: 500 }
    );
  }
}
