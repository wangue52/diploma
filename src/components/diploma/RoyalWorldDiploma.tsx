"use client";

import React, { useMemo } from "react";

interface RoyalDiplomaProps {
  // Student Information
  studentName: string;
  studentFirstName?: string;
  studentLastName?: string;
  studentMatricule: string;
  dateOfBirth?: string;
  placeOfBirth?: string;
  nationality?: string;
  
  // Diploma Information
  degree: string;
  fieldOfStudy: string;
  specialization?: string;
  mention: string;
  gpa?: number;
  credits?: number;
  graduationDate: string;
  
  // Institution Information
  institutionName: string;
  institutionType?: string;
  rectorName: string;
  rectorTitle?: string;
  ministerName?: string;
  ministerTitle?: string;
  
  // Security Features
  sealHash?: string;
  verificationCode?: string;
  verificationUrl?: string;
  qrCodeData?: string;
  serialNumber?: string;
  
  // Template Customization
  templateStyle?: 'ROYAL' | 'RENAISSANCE' | 'MODERNE' | 'PRESTIGE';
  primaryColor?: string;
  accentColor?: string;
  showQrCode?: boolean;
  showWatermark?: boolean;
}

export default function RoyalWorldDiploma({
  studentName,
  studentFirstName,
  studentLastName,
  studentMatricule,
  dateOfBirth,
  placeOfBirth,
  nationality = "Camerounaise",
  degree,
  fieldOfStudy,
  specialization,
  mention,
  gpa,
  credits,
  graduationDate,
  institutionName,
  institutionType = "Université",
  rectorName,
  rectorTitle = "Recteur",
  ministerName,
  ministerTitle = "Ministre de l'Enseignement Supérieur",
  sealHash,
  verificationCode,
  verificationUrl,
  qrCodeData,
  serialNumber,
  templateStyle = 'ROYAL',
  primaryColor = "#1e3a5f",
  accentColor = "#c9a227",
  showQrCode = true,
  showWatermark = true,
}: RoyalDiplomaProps) {
  
  // Generate serial number if not provided
  const generatedSerial = useMemo(() => {
    if (serialNumber) return serialNumber;
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `DS-${timestamp}-${random}`;
  }, [serialNumber]);

  // Generate verification code if not provided
  const generatedVerificationCode = useMemo(() => {
    if (verificationCode) return verificationCode;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'DS-';
    for (let i = 0; i < 12; i++) {
      if (i > 0 && i % 4 === 0) code += '-';
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }, [verificationCode]);

  // Format date in French
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  // Full student name
  const fullStudentName = studentFirstName && studentLastName 
    ? `${studentFirstName} ${studentLastName.toUpperCase()}`
    : studentName;

  // Generate QR code SVG (simplified)
  const qrCodeSvg = useMemo(() => {
    if (!showQrCode) return null;
    const size = 80;
    const modules = 21;
    const moduleSize = size / modules;
    
    // Create a pattern based on hash of data
    const hashData = (qrCodeData || sealHash || generatedSerial).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`;
    svg += `<rect width="${size}" height="${size}" fill="white"/>`;
    
    // Position patterns (corners)
    const drawPositionPattern = (x: number, y: number) => {
      for (let i = 0; i < 7; i++) {
        for (let j = 0; j < 7; j++) {
          const isOuter = i === 0 || i === 6 || j === 0 || j === 6;
          const isInner = i >= 2 && i <= 4 && j >= 2 && j <= 4;
          if (isOuter || isInner) {
            svg += `<rect x="${(x + i) * moduleSize}" y="${(y + j) * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="#1e3a5f"/>`;
          }
        }
      }
    };
    
    drawPositionPattern(0, 0);
    drawPositionPattern(modules - 7, 0);
    drawPositionPattern(0, modules - 7);
    
    // Data modules
    for (let i = 0; i < modules; i++) {
      for (let j = 0; j < modules; j++) {
        if ((i < 8 && j < 8) || (i > modules - 9 && j < 8) || (i < 8 && j > modules - 9)) continue;
        const shouldFill = ((hashData + i * j) % 3) === 0;
        if (shouldFill) {
          svg += `<rect x="${i * moduleSize}" y="${j * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="#1e3a5f"/>`;
        }
      }
    }
    
    svg += '</svg>';
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }, [showQrCode, qrCodeData, sealHash, generatedSerial]);

  return (
    <div className="flex flex-col items-center bg-neutral-100 p-8 print:p-0 print:bg-white">
      <svg
        width="794"
        height="1123"
        viewBox="0 0 2480 3508"
        xmlns="http://www.w3.org/2000/svg"
        className="shadow-2xl print:shadow-none"
      >
        <defs>
          {/* Paper texture - realistic grain */}
          <filter id="paperTexture">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.04"
              numOctaves="5"
              stitchTiles="stitch"
              result="noise"
            />
            <feDiffuseLighting in="noise" lightingColor="#fdf8e7" surfaceScale="2" result="light">
              <feDistantLight azimuth="45" elevation="60" />
            </feDiffuseLighting>
            <feBlend mode="multiply" in="SourceGraphic" in2="light" />
          </filter>

          {/* Fine paper grain overlay */}
          <filter id="fineGrain">
            <feTurbulence type="turbulence" baseFrequency="0.7" numOctaves="3" result="noise" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.03" />
            </feComponentTransfer>
          </filter>

          {/* Paper gradient - ivory to cream */}
          <linearGradient id="paperGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fdfbf5" />
            <stop offset="30%" stopColor="#f9f3e3" />
            <stop offset="70%" stopColor="#f5ead6" />
            <stop offset="100%" stopColor="#f0e4cc" />
          </linearGradient>

          {/* Gold gradient - rich metallic */}
          <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d4a84b" />
            <stop offset="25%" stopColor="#f7e08a" />
            <stop offset="50%" stopColor="#c9a227" />
            <stop offset="75%" stopColor="#f7e08a" />
            <stop offset="100%" stopColor="#8f6b29" />
          </linearGradient>

          {/* Gold gradient for text */}
          <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f7e08a" />
            <stop offset="50%" stopColor="#c9a227" />
            <stop offset="100%" stopColor="#8f6b29" />
          </linearGradient>

          {/* Dark blue gradient */}
          <linearGradient id="darkBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#0f2438" />
          </linearGradient>

          {/* Red wax seal gradient - 3D effect */}
          <radialGradient id="wax" cx="40%" cy="40%">
            <stop offset="0%" stopColor="#e63946" />
            <stop offset="40%" stopColor="#c62828" />
            <stop offset="70%" stopColor="#8b0000" />
            <stop offset="100%" stopColor="#4a0000" />
          </radialGradient>

          {/* Emboss filter for relief effect */}
          <filter id="emboss" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="blur" />
            <feOffset in="blur" dx="2" dy="2" result="offsetBlur" />
            <feSpecularLighting in="blur" surfaceScale="5" specularConstant="1" specularExponent="20" lightingColor="#ffffff" result="specOut">
              <fePointLight x="-5000" y="-10000" z="20000" />
            </feSpecularLighting>
            <feComposite in="specOut" in2="SourceAlpha" operator="in" result="specOut" />
            <feComposite in="SourceGraphic" in2="specOut" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
          </filter>

          {/* Shadow filter */}
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="8" floodOpacity="0.3" />
          </filter>

          {/* Inner shadow for seal */}
          <filter id="innerShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="10" result="blur" />
            <feOffset in="blur" dx="5" dy="5" result="offsetBlur" />
            <feComposite in="SourceGraphic" in2="offsetBlur" operator="over" />
          </filter>

          {/* Watermark pattern */}
          <pattern id="watermark" x="0" y="0" width="400" height="400" patternUnits="userSpaceOnUse">
            <text x="200" y="200" textAnchor="middle" fontSize="40" fontFamily="serif" fill="#e8e0d0" opacity="0.3" transform="rotate(-30 200 200)">
              OFFICIEL
            </text>
          </pattern>

          {/* Decorative pattern for border */}
          <pattern id="decorativeBorder" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
            <circle cx="30" cy="30" r="2" fill="#c9a227" opacity="0.5" />
            <path d="M0 30 Q15 15 30 30 Q45 45 60 30" stroke="#c9a227" strokeWidth="1" fill="none" opacity="0.3" />
          </pattern>
        </defs>

        {/* Paper background */}
        <rect width="2480" height="3508" fill="url(#paperGrad)" />
        <rect width="2480" height="3508" filter="url(#fineGrain)" opacity="0.4" />
        
        {/* Watermark */}
        {showWatermark && (
          <rect width="2480" height="3508" fill="url(#watermark)" opacity="0.15" />
        )}

        {/* ==================== COMPLEX BORDERS ==================== */}
        
        {/* Outer decorative border */}
        <rect x="40" y="40" width="2400" height="3428" fill="none" stroke="url(#gold)" strokeWidth="8" />
        
        {/* Second border with pattern */}
        <rect x="55" y="55" width="2370" height="3398" fill="none" stroke="#b8964b" strokeWidth="2" />
        <rect x="55" y="55" width="2370" height="3398" fill="url(#decorativeBorder)" opacity="0.3" />
        
        {/* Third border - main frame */}
        <rect x="75" y="75" width="2330" height="3358" fill="none" stroke="url(#gold)" strokeWidth="15" />
        
        {/* Inner border */}
        <rect x="100" y="100" width="2280" height="3308" fill="none" stroke="#b8964b" strokeWidth="3" />
        
        {/* Corner decorative squares */}
        {[1, 2, 3, 4].map((corner) => {
          const positions = [
            { x: 75, y: 75 },
            { x: 2330 + 75 - 40, y: 75 },
            { x: 75, y: 3358 + 75 - 40 },
            { x: 2330 + 75 - 40, y: 3358 + 75 - 40 }
          ];
          const pos = positions[corner - 1];
          return (
            <g key={corner}>
              <rect x={pos.x} y={pos.y} width="40" height="40" fill="url(#gold)" />
              <rect x={pos.x + 5} y={pos.y + 5} width="30" height="30" fill="none" stroke="#fff" strokeWidth="1" opacity="0.5" />
            </g>
          );
        })}

        {/* ==================== FLORAL DECORATIONS ==================== */}
        
        {/* Top center floral decoration */}
        <g transform="translate(1240, 150)" opacity="0.9">
          {/* Central rosette */}
          <circle cx="0" cy="0" r="60" fill="none" stroke="url(#gold)" strokeWidth="4" />
          <circle cx="0" cy="0" r="45" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <circle cx="0" cy="0" r="30" fill="url(#gold)" opacity="0.3" />
          
          {/* Petals around rosette */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <ellipse cx="0" cy="-80" rx="15" ry="30" fill="none" stroke="url(#gold)" strokeWidth="2" />
              <ellipse cx="0" cy="-80" rx="8" ry="20" fill="url(#gold)" opacity="0.2" />
            </g>
          ))}
        </g>

        {/* Top left corner floral */}
        <g transform="translate(180, 180)" opacity="0.85">
          <path d="M0 0 Q-30 -60 0 -120 Q30 -60 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <path d="M0 0 Q-60 -30 -120 0 Q-60 30 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <circle cx="0" cy="0" r="20" fill="url(#gold)" opacity="0.3" />
          {/* Leaves */}
          <path d="M-40 -40 Q-60 -20 -40 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
          <path d="M-80 -40 Q-100 -20 -80 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
          <path d="M-40 -80 Q-60 -60 -40 -40" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
        </g>

        {/* Top right corner floral */}
        <g transform="translate(2300, 180) scale(-1, 1)" opacity="0.85">
          <path d="M0 0 Q-30 -60 0 -120 Q30 -60 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <path d="M0 0 Q-60 -30 -120 0 Q-60 30 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <circle cx="0" cy="0" r="20" fill="url(#gold)" opacity="0.3" />
          <path d="M-40 -40 Q-60 -20 -40 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
          <path d="M-80 -40 Q-100 -20 -80 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
          <path d="M-40 -80 Q-60 -60 -40 -40" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
        </g>

        {/* Bottom left corner floral */}
        <g transform="translate(180, 3328)" opacity="0.85">
          <path d="M0 0 Q-30 60 0 120 Q30 60 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <path d="M0 0 Q-60 30 -120 0 Q-60 -30 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <circle cx="0" cy="0" r="20" fill="url(#gold)" opacity="0.3" />
          <path d="M-40 40 Q-60 20 -40 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
          <path d="M-80 40 Q-100 20 -80 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
        </g>

        {/* Bottom right corner floral */}
        <g transform="translate(2300, 3328) scale(-1, 1)" opacity="0.85">
          <path d="M0 0 Q-30 60 0 120 Q30 60 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <path d="M0 0 Q-60 30 -120 0 Q-60 -30 0 0" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <circle cx="0" cy="0" r="20" fill="url(#gold)" opacity="0.3" />
          <path d="M-40 40 Q-60 20 -40 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
          <path d="M-80 40 Q-100 20 -80 0" fill="none" stroke="url(#gold)" strokeWidth="1.5" />
        </g>

        {/* Side decorative lines */}
        <g stroke="url(#gold)" strokeWidth="2" opacity="0.6">
          {/* Left side */}
          <path d="M120 400 Q80 500 120 600" fill="none" />
          <path d="M120 700 Q80 800 120 900" fill="none" />
          <path d="M120 2600 Q80 2700 120 2800" fill="none" />
          <path d="M120 2900 Q80 3000 120 3100" fill="none" />
          
          {/* Right side */}
          <path d="M2360 400 Q2400 500 2360 600" fill="none" />
          <path d="M2360 700 Q2400 800 2360 900" fill="none" />
          <path d="M2360 2600 Q2400 2700 2360 2800" fill="none" />
          <path d="M2360 2900 Q2400 3000 2360 3100" fill="none" />
        </g>

        {/* ==================== HEADER SECTION ==================== */}
        
        {/* Republic header */}
        <text x="1240" y="380" textAnchor="middle" fontSize="70" fontFamily="serif" fill="#1e3a5f" fontWeight="bold">
          RÉPUBLIQUE DU CAMEROUN
        </text>
        <text x="1240" y="430" textAnchor="middle" fontSize="45" fontFamily="serif" fill="#1e3a5f" fontStyle="italic">
          Paix – Travail – Patrie
        </text>
        
        {/* Ministry name */}
        <text x="1240" y="520" textAnchor="middle" fontSize="60" fontFamily="serif" fill="#1e3a5f">
          MINISTÈRE DE L'ENSEIGNEMENT SUPÉRIEUR
        </text>

        {/* Separator line */}
        <line x1="400" y1="560" x2="2080" y2="560" stroke="url(#gold)" strokeWidth="3" />
        <circle cx="400" cy="560" r="6" fill="url(#gold)" />
        <circle cx="2080" cy="560" r="6" fill="url(#gold)" />
        <circle cx="1240" cy="560" r="10" fill="url(#gold)" />

        {/* Institution name */}
        <text x="1240" y="680" textAnchor="middle" fontSize="90" fontFamily="serif" fill="#1e3a5f" fontWeight="bold">
          {institutionName.toUpperCase()}
        </text>
        
        {institutionType && (
          <text x="1240" y="750" textAnchor="middle" fontSize="50" fontFamily="serif" fill="#5c4a1f">
            {institutionType}
          </text>
        )}

        {/* Central emblem / rosette */}
        <g transform="translate(1240, 950)">
          <circle cx="0" cy="0" r="100" fill="none" stroke="url(#gold)" strokeWidth="6" />
          <circle cx="0" cy="0" r="80" fill="none" stroke="url(#gold)" strokeWidth="3" />
          <circle cx="0" cy="0" r="60" fill="none" stroke="url(#gold)" strokeWidth="2" />
          <circle cx="0" cy="0" r="40" fill="url(#gold)" opacity="0.2" />
          
          {/* Radiating lines */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
            <line
              key={angle}
              x1={Math.cos(angle * Math.PI / 180) * 110}
              y1={Math.sin(angle * Math.PI / 180) * 110}
              x2={Math.cos(angle * Math.PI / 180) * 130}
              y2={Math.sin(angle * Math.PI / 180) * 130}
              stroke="url(#gold)"
              strokeWidth="2"
            />
          ))}
        </g>

        {/* ==================== DIPLOMA TITLE ==================== */}
        
        <text x="1240" y="1200" textAnchor="middle" fontSize="120" fontFamily="serif" fill="url(#goldText)" fontWeight="bold" filter="url(#emboss)">
          DIPLOME
        </text>
        
        <text x="1240" y="1320" textAnchor="middle" fontSize="70" fontFamily="serif" fill="#1e3a5f">
          {degree.toUpperCase()}
        </text>

        {/* Decorative separator */}
        <g transform="translate(1240, 1380)">
          <line x1="-300" y1="0" x2="-50" y2="0" stroke="url(#gold)" strokeWidth="2" />
          <line x1="50" y1="0" x2="300" y2="0" stroke="url(#gold)" strokeWidth="2" />
          <path d="M-50 0 L0 -15 L50 0 L0 15 Z" fill="url(#gold)" />
        </g>

        {/* ==================== CERTIFICATE TEXT ==================== */}
        
        <text x="1240" y="1520" textAnchor="middle" fontSize="55" fontFamily="serif" fill="#333">
          Le présent diplôme certifie que
        </text>

        {/* Student name - prominent */}
        <text x="1240" y="1680" textAnchor="middle" fontSize="140" fontFamily="cursive" fill="#1e3a5f" filter="url(#shadow)">
          {fullStudentName}
        </text>

        {/* Matricule */}
        <text x="1240" y="1780" textAnchor="middle" fontSize="45" fontFamily="serif" fill="#666">
          Matricule: {studentMatricule}
        </text>

        {/* Birth info */}
        {(dateOfBirth || placeOfBirth) && (
          <text x="1240" y="1860" textAnchor="middle" fontSize="45" fontFamily="serif" fill="#666">
            Né(e) {dateOfBirth && `le ${formatDate(dateOfBirth)}`}{placeOfBirth && ` à ${placeOfBirth}`}
            {nationality && ` – Nationalité: ${nationality}`}
          </text>
        )}

        {/* Degree info */}
        <text x="1240" y="1980" textAnchor="middle" fontSize="55" fontFamily="serif" fill="#333">
          A satisfait aux exigences académiques pour l'obtention du diplôme de
        </text>

        <text x="1240" y="2100" textAnchor="middle" fontSize="80" fontFamily="serif" fill="#1e3a5f" fontWeight="bold">
          {degree}
        </text>

        {/* Field of study */}
        <text x="1240" y="2200" textAnchor="middle" fontSize="60" fontFamily="serif" fill="#333">
          {fieldOfStudy}
          {specialization && ` – Spécialité: ${specialization}`}
        </text>

        {/* Mention */}
        {mention && (
          <g>
            <rect x="940" y="2320" width="600" height="80" rx="10" fill="url(#gold)" opacity="0.15" />
            <text x="1240" y="2380" textAnchor="middle" fontSize="60" fontFamily="serif" fill="#7a0000" fontWeight="bold">
              Mention: {mention}
            </text>
          </g>
        )}

        {/* GPA and credits */}
        {(gpa || credits) && (
          <text x="1240" y="2500" textAnchor="middle" fontSize="45" fontFamily="serif" fill="#666">
            {gpa && `Moyenne: ${gpa}/20`}
            {gpa && credits && ' – '}
            {credits && `Crédits: ${credits}`}
          </text>
        )}

        {/* ==================== SIGNATURES SECTION ==================== */}
        
        {/* Date */}
        <text x="500" y="2800" fontSize="50" fontFamily="serif" fill="#3b2a0a">
          Délivré le {formatDate(graduationDate)}
        </text>

        {/* Rector signature */}
        <g transform="translate(1850, 2800)">
          <line x1="-150" y1="30" x2="150" y2="30" stroke="#1e3a5f" strokeWidth="2" />
          <text x="0" y="0" textAnchor="middle" fontSize="60" fontFamily="cursive" fill="#1e3a5f">
            {rectorName}
          </text>
          <text x="0" y="80" textAnchor="middle" fontSize="40" fontFamily="serif" fill="#666">
            {rectorTitle}
          </text>
        </g>

        {/* Minister signature (if provided) */}
        {ministerName && (
          <g transform="translate(500, 2800)">
            <line x1="-150" y1="30" x2="150" y2="30" stroke="#1e3a5f" strokeWidth="2" />
            <text x="0" y="0" textAnchor="middle" fontSize="50" fontFamily="cursive" fill="#1e3a5f">
              {ministerName}
            </text>
            <text x="0" y="80" textAnchor="middle" fontSize="35" fontFamily="serif" fill="#666">
              {ministerTitle}
            </text>
          </g>
        )}

        {/* ==================== SECURITY FEATURES ==================== */}
        
        {/* Wax seal - 3D embossed effect */}
        <g transform="translate(600, 2900)">
          {/* Outer glow */}
          <circle cx="0" cy="0" r="180" fill="#c62828" opacity="0.2" filter="url(#shadow)" />
          
          {/* Main seal */}
          <circle cx="0" cy="0" r="150" fill="url(#wax)" filter="url(#innerShadow)" />
          
          {/* Inner ring */}
          <circle cx="0" cy="0" r="120" fill="none" stroke="#f7e08a" strokeWidth="3" opacity="0.5" />
          
          {/* Center text */}
          <text x="0" y="-20" textAnchor="middle" fontSize="35" fontFamily="serif" fill="#f7e08a" fontWeight="bold">
            SCEAU
          </text>
          <text x="0" y="20" textAnchor="middle" fontSize="35" fontFamily="serif" fill="#f7e08a" fontWeight="bold">
            OFFICIEL
          </text>
          
          {/* Decorative ring */}
          <circle cx="0" cy="0" r="80" fill="none" stroke="#f7e08a" strokeWidth="1" opacity="0.3" />
        </g>

        {/* QR Code */}
        {showQrCode && qrCodeSvg && (
          <g transform="translate(1800, 2850)">
            <rect x="-10" y="-10" width="100" height="100" fill="white" stroke="#ddd" strokeWidth="1" />
            <image href={qrCodeSvg} x="0" y="0" width="80" height="80" />
          </g>
        )}

        {/* Verification code */}
        <g transform="translate(1240, 3100)">
          <rect x="-300" y="-30" width="600" height="60" fill="#f5f5f5" rx="5" />
          <text x="0" y="10" textAnchor="middle" fontSize="35" fontFamily="monospace" fill="#1e3a5f">
            Code: {generatedVerificationCode}
          </text>
        </g>

        {/* Serial number */}
        <text x="1240" y="3220" textAnchor="middle" fontSize="30" fontFamily="monospace" fill="#999">
          N° Série: {generatedSerial}
        </text>

        {/* Hash (partial) */}
        {sealHash && (
          <text x="1240" y="3280" textAnchor="middle" fontSize="25" fontFamily="monospace" fill="#bbb">
            Hash: {sealHash.substring(0, 32)}...
          </text>
        )}

        {/* Verification URL */}
        {verificationUrl && (
          <text x="1240" y="3350" textAnchor="middle" fontSize="30" fontFamily="serif" fill="#0066cc">
            Vérifier: {verificationUrl.replace('https://', '')}
          </text>
        )}

        {/* ==================== FOOTER ==================== */}
        
        <text x="1240" y="3450" textAnchor="middle" fontSize="35" fontFamily="serif" fill="#999">
          Document officiel – {institutionName} – {new Date().getFullYear()}
        </text>
      </svg>

      {/* Print button (hidden when printing) */}
      <div className="mt-8 flex gap-4 print:hidden">
        <button
          onClick={() => window.print()}
          className="px-8 py-4 bg-[#1e3a5f] text-white rounded-lg font-medium hover:bg-[#0f2438] transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Imprimer / PDF
        </button>
      </div>
    </div>
  );
}
