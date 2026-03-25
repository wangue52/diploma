"use client";

import React, { useMemo } from "react";

interface UniversityDiplomaProps {
  // Student Information
  studentName: string;
  dateOfBirth: string;
  placeOfBirth?: string;
  nationality?: string;
  studentMatricule: string;
  
  // Diploma Information
  degreeType: string;
  fieldOfStudy: string;
  specialization?: string;
  option?: string;
  mention?: string;
  gpa?: number;
  graduationDate: string;
  session?: string;
  diplomaNumber?: string;
  registrationNumber?: string;
  
  // Institution Information
  institutionName: string;
  institutionFullName?: string;
  facultyName?: string;
  year: string;
  
  // Security Features
  sealHash?: string;
  verificationCode?: string;
  qrCodeData?: string;
  
  // Signatories
  recteurName?: string;
  ministreName?: string;
}

export default function UniversityDiploma({
  studentName,
  dateOfBirth,
  placeOfBirth = "",
  nationality = "Camerounaise",
  studentMatricule,
  degreeType,
  fieldOfStudy,
  specialization,
  option,
  mention = "Passable",
  gpa,
  graduationDate,
  session = "Janvier 2024",
  diplomaNumber = "",
  registrationNumber = "",
  institutionName = "UNIVERSITÉ DE DSCHANG",
  institutionFullName = "The University of Dschang",
  facultyName = "FACULTÉ DES SCIENCES",
  year = "2024",
  sealHash,
  verificationCode,
  qrCodeData,
  recteurName = "Ahululo",
  ministreName = "Ministre",
}: UniversityDiplomaProps) {
  
  // Format date in French
  const formatDateFr = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 
                      'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
      return `${date.getDate().toString().padStart(2, '0')} ${months[date.getMonth()]} ${date.getFullYear()}`;
    } catch {
      return dateStr;
    }
  };

  // Format session
  const formatSession = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
                      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
      return `${months[date.getMonth()]} ${date.getFullYear()}`;
    } catch {
      return session;
    }
  };

  // Get English session
  const formatSessionEn = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const months = ['January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'];
      return `${months[date.getMonth()]} ${date.getFullYear()}`;
    } catch {
      return "January 2024";
    }
  };

  // Detect diploma type based on degree type and field of study
  const detectDiplomaType = (degreeType: string, fieldOfStudy: string): 'licence' | 'master' | 'doctorat' | 'technique' => {
    const degree = degreeType.toLowerCase();
    const field = fieldOfStudy.toLowerCase();
    
    if (degree.includes('doctorat') || degree.includes('phd') || degree.includes('doctorate')) {
      return 'doctorat';
    }
    
    if (degree.includes('master') || degree.includes('maitrise') || degree.includes('magistère')) {
      return 'master';
    }
    
    if (field.includes('technique') || field.includes('technologie') || field.includes('ingénierie') ||
        field.includes('informatique') || field.includes('électronique') || field.includes('mécanique')) {
      return 'technique';
    }
    
    return 'licence';
  };

  // Get grade from mention based on diploma type
  const getGrade = (mentionStr: string, diplomaType: 'licence' | 'master' | 'doctorat' | 'technique') => {
    const baseGrades: Record<string, string> = {
      'Passable': 'C / Average',
      'Assez Bien': 'B / Good',
      'Bien': 'B+ / Very Good',
      'Très Bien': 'A / Excellent',
      'Excellent': 'A+ / Outstanding',
    };
    
    // Adaptations spécifiques selon le type de diplôme
    const adaptedGrades: Record<string, Record<string, string>> = {
      'master': {
        'Passable': 'B- / Satisfactory',
        'Assez Bien': 'B / Good',
        'Bien': 'B+ / Very Good',
        'Très Bien': 'A- / Excellent',
        'Excellent': 'A+ / Outstanding',
      },
      'doctorat': {
        'Passable': 'Pass',
        'Assez Bien': 'Good',
        'Bien': 'Very Good',
        'Très Bien': 'Excellent',
        'Excellent': 'Summa Cum Laude',
      },
      'technique': {
        'Passable': 'Level 1 / Basic',
        'Assez Bien': 'Level 2 / Intermediate',
        'Bien': 'Level 3 / Advanced',
        'Très Bien': 'Level 4 / Expert',
        'Excellent': 'Level 5 / Master',
      }
    };
    
    const typeSpecific = adaptedGrades[diplomaType];
    if (typeSpecific && typeSpecific[mentionStr]) {
      return typeSpecific[mentionStr];
    }
    
    return baseGrades[mentionStr] || 'C / Average';
  };

  // Get English degree name
  const getDegreeEn = (degree: string) => {
    const degrees: Record<string, string> = {
      'Licence': "Bachelor's degree",
      'Master': "Master's degree",
      'Doctorat': "Doctorate",
    };
    return degrees[degree] || "Bachelor's degree";
  };

  // Détection automatique du type de diplôme
  const diplomaType = detectDiplomaType(degreeType, fieldOfStudy);
  
  // University abbreviation
  const univAbbr = institutionName.split(' ').map(w => w[0]).join('').substring(0, 4).toUpperCase();

  // Generate QR code SVG
  const qrCodeSvg = useMemo(() => {
    const data = qrCodeData || verificationCode || studentMatricule;
    const size = 80;
    const moduleSize = size / 25;
    
    const hash = data.split('').reduce((acc, char) => {
      return ((acc << 5) - acc + char.charCodeAt(0)) | 0;
    }, 0);
    
    let svg = '';
    
    // Position patterns
    const drawPositionPattern = (px: number, py: number) => {
      for (let i = 0; i < 7; i++) {
        for (let j = 0; j < 7; j++) {
          const isOuter = i === 0 || i === 6 || j === 0 || j === 6;
          const isInner = i >= 2 && i <= 4 && j >= 2 && j <= 4;
          if (isOuter || isInner) {
            svg += `<rect x="${(px + i) * moduleSize}" y="${(py + j) * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="#111"/>`;
          }
        }
      }
    };
    
    drawPositionPattern(0, 0);
    drawPositionPattern(18, 0);
    drawPositionPattern(0, 18);
    
    for (let i = 0; i < 25; i++) {
      for (let j = 0; j < 25; j++) {
        if ((i < 8 && j < 8) || (i > 16 && j < 8) || (i < 8 && j > 16)) continue;
        const shouldFill = ((hash >> ((i * 25 + j) % 32)) & 1) === 0;
        if (shouldFill) {
          svg += `<rect x="${i * moduleSize}" y="${j * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="#111"/>`;
        }
      }
    }
    
    return svg;
  }, [qrCodeData, verificationCode, studentMatricule]);

  const sessionFr = formatSession(graduationDate);
  const sessionEn = formatSessionEn(graduationDate);

  return (
    <div className="flex flex-col items-center bg-gray-100 p-4 print:p-0 print:bg-white">
      <svg
        viewBox="0 0 1050 750"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-4xl shadow-xl print:shadow-none bg-white"
        style={{ aspectRatio: '1050/750' }}
      >
        {/* ===== FOND BLANC ===== */}
        <rect width="1050" height="750" fill="white"/>

        {/* ===== BORDURE DÉCORATIVE EXTERNE ===== */}
        <rect x="8" y="8" width="1034" height="734" fill="none" stroke="#8B1A1A" strokeWidth="4"/>
        <rect x="16" y="16" width="1018" height="718" fill="none" stroke="#8B1A1A" strokeWidth="1.5" strokeDasharray="6,4"/>
        <rect x="22" y="22" width="1006" height="706" fill="none" stroke="#8B1A1A" strokeWidth="3"/>

        {/* Coins décoratifs */}
        <rect x="8" y="8" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>
        <rect x="982" y="8" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>
        <rect x="8" y="682" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>
        <rect x="982" y="682" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>

        {/* Lignes coins intérieurs */}
        <line x1="8" y1="68" x2="68" y2="8" stroke="#8B1A1A" strokeWidth="1.5"/>
        <line x1="982" y1="8" x2="1042" y2="68" stroke="#8B1A1A" strokeWidth="1.5"/>
        <line x1="8" y1="682" x2="68" y2="742" stroke="#8B1A1A" strokeWidth="1.5"/>
        <line x1="982" y1="742" x2="1042" y2="682" stroke="#8B1A1A" strokeWidth="1.5"/>

        {/* ===== EN-TÊTE GAUCHE (FRANÇAIS) ===== */}
        <text x="175" y="50" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">REPUBLIQUE DU CAMEROUN</text>
        <text x="175" y="62" textAnchor="middle" fontSize="8" fill="#000" fontStyle="italic">Paix- Travail- Patrie</text>
        <text x="175" y="74" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
        <text x="175" y="86" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">MINISTERE DE L&apos;ENSEIGNEMENT</text>
        <text x="175" y="97" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">SUPERIEUR</text>
        <text x="175" y="108" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
        <text x="175" y="120" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">{institutionName.toUpperCase()}</text>
        <text x="175" y="131" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
        <text x="175" y="143" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">{facultyName.toUpperCase()}</text>

        {/* ===== EN-TÊTE DROITE (ANGLAIS) ===== */}
        <text x="875" y="50" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">REPUBLIC OF CAMEROON</text>
        <text x="875" y="62" textAnchor="middle" fontSize="8" fill="#000" fontStyle="italic">Peace - Work - Fatherland</text>
        <text x="875" y="74" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
        <text x="875" y="86" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">THE MINISTRY OF HIGHER EDUCATION</text>
        <text x="875" y="97" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
        <text x="875" y="109" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">THE {institutionName.toUpperCase()}</text>
        <text x="875" y="120" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
        <text x="875" y="132" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">FACULTY OF SCIENCE</text>

        {/* ===== LOGO UNIVERSITÉ (centre) ===== */}
        <circle cx="525" cy="95" r="48" fill="none" stroke="#8B1A1A" strokeWidth="2"/>
        <circle cx="525" cy="95" r="44" fill="#f5f0e8" stroke="#8B1A1A" strokeWidth="1"/>
        <text x="525" y="82" textAnchor="middle" fontSize="9" fill="#8B1A1A" fontWeight="bold">UNIVERSITÉ</text>
        <text x="525" y="93" textAnchor="middle" fontSize="8" fill="#8B1A1A">DE {univAbbr}</text>
        <text x="525" y="106" textAnchor="middle" fontSize="22" fill="#8B1A1A">🎓</text>

        {/* Logo MINESUP droite */}
        <rect x="930" y="55" width="65" height="65" rx="5" fill="#f0f0f0" stroke="#999" strokeWidth="1"/>
        <text x="962" y="78" textAnchor="middle" fontSize="8" fill="#333" fontWeight="bold">MINESUP</text>
        <text x="962" y="108" textAnchor="middle" fontSize="22">🏛️</text>

        {/* ===== TITRE PRINCIPAL ===== */}
        <text x="525" y="185" textAnchor="middle" fontSize="30" fontWeight="bold" fill="#1a1a6e"
              fontFamily="'Palatino Linotype', Palatino, serif" fontStyle="italic">Diplôme de {degreeType}</text>
        <text x="525" y="215" textAnchor="middle" fontSize="26" fontWeight="bold" fill="#1a1a6e"
              fontFamily="'Palatino Linotype', Palatino, serif" fontStyle="italic">{getDegreeEn(degreeType)}</text>
        <line x1="200" y1="222" x2="850" y2="222" stroke="#8B1A1A" strokeWidth="1.5"/>

        {/* ===== TEXTE LÉGAL ===== */}
        <text x="45" y="240" fontSize="8" fill="#111">Vu la Loi n°2023/007 du 25 juillet 2023, portant orientation de l&apos;Enseignement Supérieur au Cameroun;</text>
        <text x="45" y="251" fontSize="8" fill="#111">Mindful of Law of n°2023/007 of 25 July 2023 on the orientation of Higher Education in Cameroon;</text>

        <text x="45" y="264" fontSize="8" fill="#111">Vu le Décret n°2012/433 du 01 octobre 2012 portant organisation du Ministère de l&apos;enseignement supérieur ;</text>
        <text x="45" y="275" fontSize="8" fill="#111">Mindful of Decree n°2012/433 of 01 October 2012 to organize the Ministry of Higher Education;</text>

        <text x="45" y="288" fontSize="8" fill="#111">VU le Décret n°93/029 du 19 janvier 1993 portant organisation administrative et académique de l&apos;Université de Dschang;</text>
        <text x="45" y="299" fontSize="8" fill="#111">Mindful of Decree n°93/029 of 19th January 1993 bearing on the administrative and academic organization of the University of Dschang;</text>

        <text x="45" y="312" fontSize="8" fill="#111">Vu l&apos;Arrêté n°18/00035/MINESUP/SG/DDES/DAJ du 29 janvier 2018 portant organisation du système Licence, Master, Doctorat/PhD</text>
        <text x="45" y="323" fontSize="8" fill="#111">(LMD) dans l&apos;enseignement supérieur camerounais ;</text>
        <text x="45" y="334" fontSize="8" fill="#111">Mindful of Order n°18/00035/MINESUP/SG/DDES/DAJ of 29 January 2018 to organise the Bachelor, Master, PhD (BMP) system in</text>
        <text x="45" y="345" fontSize="8" fill="#111">the Cameroon higher education ;</text>

        {/* Ligne délibérations */}
        <text x="45" y="362" fontSize="8.5" fill="#111">Vu les procès-verbaux des délibérations du jury de la session de</text>
        <text x="382" y="362" fontSize="10" fill="#000" fontStyle="italic" fontWeight="bold" fontFamily="'Brush Script MT', cursive">{sessionFr}</text>

        <text x="45" y="376" fontSize="8.5" fill="#111">Mindful of the official report of the deliberations of the Jury on</text>
        <text x="350" y="376" fontSize="10" fill="#000" fontStyle="italic" fontWeight="bold" fontFamily="'Brush Script MT', cursive">{sessionEn}</text>

        <line x1="45" y1="384" x2="650" y2="384" stroke="#555" strokeWidth="0.5"/>

        {/* Est délivré à */}
        <text x="45" y="400" fontSize="9" fill="#111">Est délivré à M./Mme/ Mlle :</text>
        <text x="45" y="413" fontSize="8.5" fill="#111" fontStyle="italic">Is conferred to Mr./Mrs./Miss :</text>

        {/* NOM COMPLET */}
        <text x="270" y="406" fontSize="22" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{studentName}</text>
        <line x1="265" y1="415" x2="780" y2="415" stroke="#333" strokeWidth="0.8"/>

        {/* Né(e) le */}
        <text x="45" y="433" fontSize="9" fill="#111">Né(e) le</text>
        <text x="45" y="445" fontSize="8.5" fill="#111" fontStyle="italic">Born on</text>

        {/* DATE NAISSANCE */}
        <text x="105" y="439" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{formatDateFr(dateOfBirth)}</text>
        <line x1="100" y1="448" x2="290" y2="448" stroke="#333" strokeWidth="0.8"/>

        <text x="300" y="433" fontSize="9" fill="#111">à/at</text>

        {/* LIEU NAISSANCE */}
        <text x="340" y="439" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{placeOfBirth}</text>
        <line x1="335" y1="448" x2="620" y2="448" stroke="#333" strokeWidth="0.8"/>

        {/* Diplôme délivré texte */}
        <text x="45" y="465" fontSize="9" fill="#111" fontStyle="italic">Le Diplôme de {degreeType}</text>
        <text x="45" y="478" fontSize="8.5" fill="#111" fontStyle="italic">The {getDegreeEn(degreeType)}</text>

        <line x1="45" y1="486" x2="750" y2="486" stroke="#555" strokeWidth="0.5"/>

        {/* Filière / Field */}
        <text x="45" y="503" fontSize="9" fill="#111">Filière/Field :</text>
        <text x="148" y="503" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{fieldOfStudy}</text>
        <line x1="144" y1="510" x2="500" y2="510" stroke="#333" strokeWidth="0.8"/>

        {/* Option / Major */}
        <text x="45" y="525" fontSize="9" fill="#111">Option/Major :</text>
        <text x="148" y="525" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{option || specialization}</text>
        <line x1="144" y1="533" x2="620" y2="533" stroke="#333" strokeWidth="0.8"/>

        {/* Texte bas */}
        <text x="300" y="555" textAnchor="middle" fontSize="8.5" fill="#111" fontStyle="italic">En foi de quoi le présent diplôme lui est délivré pour servir et valoir ce que de droit.</text>
        <text x="300" y="567" textAnchor="middle" fontSize="8" fill="#111" fontStyle="italic">In witness whereof this diploma is issued to serve as and where necessary.</text>

        {/* ===== ZONE DROITE ===== */}

        {/* Numéro diplôme */}
        <text x="800" y="248" fontSize="8" fill="#111">N°</text>
        <text x="815" y="248" fontSize="9" fontWeight="bold" fill="#000">{diplomaNumber || verificationCode || `${year}/${studentMatricule}`}</text>

        {/* QR Code */}
        <rect x="820" y="258" width="90" height="90" fill="#f9f9f9" stroke="#333" strokeWidth="1.5"/>
        <g transform="translate(825, 263)">
          <svg width="80" height="80" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
            {qrCodeSvg}
          </svg>
        </g>

        {/* Matricule */}
        <text x="790" y="430" fontSize="9" fill="#111">Matricule</text>
        <text x="790" y="442" fontSize="8.5" fill="#111" fontStyle="italic">Registration n°</text>
        <text x="790" y="460" fontSize="11" fontWeight="bold" fill="#000">{studentMatricule}</text>
        <line x1="788" y1="464" x2="1005" y2="464" stroke="#333" strokeWidth="0.8"/>

        {/* Mention */}
        <text x="790" y="503" fontSize="9" fill="#111">Mention n°</text>
        <text x="855" y="503" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{mention}</text>
        <line x1="853" y1="510" x2="1005" y2="510" stroke="#333" strokeWidth="0.8"/>

        {/* Grade */}
        <text x="790" y="527" fontSize="9" fill="#111">Grade :</text>
        <text x="840" y="527" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{getGrade(mention, diplomaType)}</text>
        <line x1="838" y1="534" x2="1005" y2="534" stroke="#333" strokeWidth="0.8"/>

        {/* Fait à Yaoundé */}
        <text x="790" y="555" fontSize="8.5" fill="#111">Fait à Yaoundé, le</text>
        <text x="790" y="567" fontSize="8" fill="#111" fontStyle="italic">Done in Yaoundé, on the</text>
        <text x="790" y="582" fontSize="10" fontWeight="bold" fill="#000">{formatDateFr(new Date().toISOString())}</text>

        {/* ===== SIGNATURES ===== */}

        {/* Signature Recteur (gauche) */}
        <text x="200" y="590" textAnchor="middle" fontSize="8" fill="#111">LE RECTEUR</text>
        <text x="200" y="600" textAnchor="middle" fontSize="8" fill="#111" fontStyle="italic">THE RECTOR</text>
        <text x="200" y="635" textAnchor="middle" fontSize="30" fill="#1a1a6e" fontFamily="'Brush Script MT', cursive" fontStyle="italic" opacity="0.6">{recteurName}</text>
        <line x1="130" y1="648" x2="280" y2="648" stroke="#333" strokeWidth="0.8"/>
        <text x="200" y="660" textAnchor="middle" fontSize="7.5" fill="#111">L&apos;IMPETRANT (E)</text>
        <text x="200" y="670" textAnchor="middle" fontSize="7.5" fill="#111" fontStyle="italic">THE BEARER</text>

        {/* Signature Ministre (droite) */}
        <text x="870" y="575" textAnchor="middle" fontSize="7.5" fill="#111">LE MINISTRE D&apos;ETAT, MINISTRE DE L&apos;ENSEIGNEMENT SUPERIEUR</text>
        <text x="870" y="585" textAnchor="middle" fontSize="7.5" fill="#111">CHANCELIER DES ORDRES ACADEMIQUES</text>
        <text x="870" y="595" textAnchor="middle" fontSize="7.5" fill="#111" fontStyle="italic">THE MINISTER OF STATE, MINISTER OF HIGHER EDUCATION,</text>
        <text x="870" y="605" textAnchor="middle" fontSize="7.5" fill="#111" fontStyle="italic">CHANCELLOR OF ACADEMIC ORDERS</text>
        <text x="870" y="638" textAnchor="middle" fontSize="28" fill="#1a1a6e" fontFamily="'Brush Script MT', cursive" fontStyle="italic" opacity="0.6">{ministreName}</text>
        <line x1="790" y1="648" x2="960" y2="648" stroke="#333" strokeWidth="0.8"/>

        {/* ===== FILIGRANE UNIVERSITE ===== */}
        <circle cx="525" cy="430" r="200" fill="none" stroke="#8B1A1A" strokeWidth="0.5" opacity="0.12"/>
        <circle cx="525" cy="430" r="190" fill="none" stroke="#8B1A1A" strokeWidth="0.3" opacity="0.1"/>
        <text x="525" y="445" textAnchor="middle" fontSize="42" fill="#8B1A1A" opacity="0.06" fontWeight="bold" transform="rotate(-30, 525, 430)">{institutionName.toUpperCase()}</text>

        {/* ===== TAMPON ROUGE ===== */}
        <circle cx="370" cy="490" r="55" fill="none" stroke="#cc0000" strokeWidth="2" opacity="0.4"/>
        <circle cx="370" cy="490" r="50" fill="none" stroke="#cc0000" strokeWidth="1" opacity="0.3"/>
        <text x="370" y="478" textAnchor="middle" fontSize="8" fill="#cc0000" opacity="0.5">{institutionName.toUpperCase()}</text>
        <text x="370" y="490" textAnchor="middle" fontSize="7" fill="#cc0000" opacity="0.5">{facultyName.toUpperCase()}</text>
        <text x="370" y="504" textAnchor="middle" fontSize="8" fill="#cc0000" opacity="0.5">OFFICIEL</text>
      </svg>

      {/* Action buttons */}
      <div className="mt-6 flex gap-4 print:hidden">
        <button
          onClick={() => window.print()}
          className="px-6 py-3 bg-[#1a1a2e] text-white rounded-lg font-medium hover:bg-[#0f0f1e] transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Imprimer
        </button>
      </div>
    </div>
  );
}
