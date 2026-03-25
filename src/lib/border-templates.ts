// Border Templates for Diploma PDF Generation
// Based on the diploma border selector HTML

export type BorderStyle = 
  | 'classique' 
  | 'royale' 
  | 'art-deco' 
  | 'florale' 
  | 'festonne' 
  | 'perle' 
  | 'ondule' 
  | 'chainette';

export interface BorderOptions {
  color: string;
  thickWidth: number;
  thinWidth: number;
}

// Generate SVG for each border style
export function generateBorderSVG(
  style: BorderStyle, 
  options: BorderOptions
): string {
  const { color, thickWidth, thinWidth } = options;
  
  switch (style) {
    case 'classique':
      return generateClassiqueBorder(color, thickWidth, thinWidth);
    case 'royale':
      return generateRoyaleBorder(color, thickWidth, thinWidth);
    case 'art-deco':
      return generateArtDecoBorder(color, thickWidth, thinWidth);
    case 'florale':
      return generateFloraleBorder(color, thickWidth, thinWidth);
    case 'festonne':
      return generateFestonneBorder(color, thickWidth, thinWidth);
    case 'perle':
      return generatePerleBorder(color, thickWidth, thinWidth);
    case 'ondule':
      return generateOnduleBorder(color, thickWidth, thinWidth);
    case 'chainette':
      return generateChainetteBorder(color, thickWidth, thinWidth);
    default:
      return generateClassiqueBorder(color, thickWidth, thinWidth);
  }
}

// Classique: Double line with beveled corners
function generateClassiqueBorder(color: string, tk: number, tn: number): string {
  return `
    <rect x="8" y="8" width="1034" height="734" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <rect x="16" y="16" width="1018" height="718" fill="none" stroke="${color}" stroke-width="${tn}" stroke-dasharray="6,4"/>
    <rect x="22" y="22" width="1006" height="706" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <line x1="8" y1="68" x2="68" y2="8" stroke="${color}" stroke-width="${tn}"/>
    <line x1="982" y1="8" x2="1042" y2="68" stroke="${color}" stroke-width="${tn}"/>
    <line x1="8" y1="682" x2="68" y2="742" stroke="${color}" stroke-width="${tn}"/>
    <line x1="982" y1="742" x2="1042" y2="682" stroke="${color}" stroke-width="${tn}"/>
  `;
}

// Royale: Triple line with ornaments at corners
function generateRoyaleBorder(color: string, tk: number, tn: number): string {
  return `
    <rect x="6" y="6" width="1038" height="738" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <rect x="14" y="14" width="1022" height="722" fill="none" stroke="${color}" stroke-width="${tn}"/>
    <rect x="20" y="20" width="1010" height="710" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <circle cx="20" cy="20" r="${tk * 3.5}" fill="${color}"/>
    <circle cx="1030" cy="20" r="${tk * 3.5}" fill="${color}"/>
    <circle cx="20" cy="730" r="${tk * 3.5}" fill="${color}"/>
    <circle cx="1030" cy="730" r="${tk * 3.5}" fill="${color}"/>
    <circle cx="525" cy="6" r="${tk * 2}" fill="${color}"/>
    <circle cx="525" cy="744" r="${tk * 2}" fill="${color}"/>
    <circle cx="6" cy="375" r="${tk * 2}" fill="${color}"/>
    <circle cx="1044" cy="375" r="${tk * 2}" fill="${color}"/>
  `;
}

// Art Déco: Geometric, sharp angles
function generateArtDecoBorder(color: string, tk: number, tn: number): string {
  return `
    <rect x="8" y="8" width="1034" height="734" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <rect x="18" y="18" width="1014" height="714" fill="none" stroke="${color}" stroke-width="${tn}" stroke-dasharray="3,8"/>
    <line x1="8" y1="80" x2="80" y2="8" stroke="${color}" stroke-width="${tk}"/>
    <line x1="970" y1="8" x2="1042" y2="80" stroke="${color}" stroke-width="${tk}"/>
    <line x1="8" y1="670" x2="80" y2="742" stroke="${color}" stroke-width="${tk}"/>
    <line x1="970" y1="742" x2="1042" y2="670" stroke="${color}" stroke-width="${tk}"/>
    <rect x="8" y="8" width="72" height="4" fill="${color}"/>
    <rect x="970" y="8" width="72" height="4" fill="${color}"/>
    <rect x="8" y="738" width="72" height="4" fill="${color}"/>
    <rect x="970" y="738" width="72" height="4" fill="${color}"/>
    <rect x="8" y="8" width="4" height="72" fill="${color}"/>
    <rect x="1038" y="8" width="4" height="72" fill="${color}"/>
    <rect x="8" y="670" width="4" height="72" fill="${color}"/>
    <rect x="1038" y="670" width="4" height="72" fill="${color}"/>
  `;
}

// Florale: Floral patterns at corners
function generateFloraleBorder(color: string, tk: number, tn: number): string {
  return `
    <rect x="6" y="6" width="1038" height="738" fill="none" stroke="${color}" stroke-width="${tn}"/>
    <rect x="14" y="14" width="1022" height="722" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <text x="14" y="52" font-size="40" fill="${color}" opacity="0.85">✿</text>
    <text x="986" y="52" font-size="40" fill="${color}" opacity="0.85">✿</text>
    <text x="14" y="742" font-size="40" fill="${color}" opacity="0.85">✿</text>
    <text x="986" y="742" font-size="40" fill="${color}" opacity="0.85">✿</text>
    <text x="493" y="30" font-size="20" fill="${color}" opacity="0.6">❧ ✦ ❧</text>
    <text x="493" y="740" font-size="20" fill="${color}" opacity="0.6">❧ ✦ ❧</text>
    <text x="20" y="390" font-size="18" fill="${color}" opacity="0.5" transform="rotate(90,20,390)">❧ ✦ ❧</text>
    <text x="1030" y="390" font-size="18" fill="${color}" opacity="0.5" transform="rotate(-90,1030,390)">❧ ✦ ❧</text>
  `;
}

// Festonné: Scalloped border with half-circles
function generateFestonneBorder(color: string, tk: number, tn: number): string {
  let top = '';
  let bottom = '';
  let left = '';
  let right = '';
  const sc = 14;
  
  for (let x = 8; x < 1042; x += sc * 2) {
    top += `<path d="M${x},8 Q${x + sc},0 ${x + sc * 2},8" fill="none" stroke="${color}" stroke-width="${tn}"/>`;
    bottom += `<path d="M${x},742 Q${x + sc},750 ${x + sc * 2},742" fill="none" stroke="${color}" stroke-width="${tn}"/>`;
  }
  
  for (let y = 8; y < 742; y += sc * 2) {
    left += `<path d="M8,${y} Q0,${y + sc} 8,${y + sc * 2}" fill="none" stroke="${color}" stroke-width="${tn}"/>`;
    right += `<path d="M1042,${y} Q1050,${y + sc} 1042,${y + sc * 2}" fill="none" stroke="${color}" stroke-width="${tn}"/>`;
  }
  
  return `${top}${bottom}${left}${right}
    <rect x="22" y="22" width="1006" height="706" fill="none" stroke="${color}" stroke-width="${tk}"/>`;
}

// Perlée: Row of regular pearls
function generatePerleBorder(color: string, tk: number, tn: number): string {
  let dots = '';
  const r = tk * 1.2;
  const gap = 12;
  
  for (let x = 8; x <= 1042; x += gap) {
    dots += `<circle cx="${x}" cy="8" r="${r}" fill="${color}"/>`;
    dots += `<circle cx="${x}" cy="742" r="${r}" fill="${color}"/>`;
  }
  
  for (let y = 8; y <= 742; y += gap) {
    dots += `<circle cx="8" cy="${y}" r="${r}" fill="${color}"/>`;
    dots += `<circle cx="1042" cy="${y}" r="${r}" fill="${color}"/>`;
  }
  
  return `${dots}<rect x="20" y="20" width="1010" height="710" fill="none" stroke="${color}" stroke-width="${tk}"/>`;
}

// Ondulée: Continuous sinusoidal line
function generateOnduleBorder(color: string, tk: number, tn: number): string {
  const amp = 6;
  const wl = 20;
  
  let topPath = `M8,14`;
  let btmPath = `M8,736`;
  let leftPath = `M14,8`;
  let rightPath = `M1036,8`;
  
  for (let x = 8; x < 1042; x += wl) {
    topPath += ` Q${x + wl / 2},${14 - amp} ${x + wl},14`;
    btmPath += ` Q${x + wl / 2},${736 + amp} ${x + wl},736`;
  }
  
  for (let y = 8; y < 742; y += wl) {
    leftPath += ` Q${14 - amp},${y + wl / 2} 14,${y + wl}`;
    rightPath += ` Q${1036 + amp},${y + wl / 2} 1036,${y + wl}`;
  }
  
  return `
    <path d="${topPath}" fill="none" stroke="${color}" stroke-width="${tn}"/>
    <path d="${btmPath}" fill="none" stroke="${color}" stroke-width="${tn}"/>
    <path d="${leftPath}" fill="none" stroke="${color}" stroke-width="${tn}"/>
    <path d="${rightPath}" fill="none" stroke="${color}" stroke-width="${tn}"/>
    <rect x="22" y="22" width="1006" height="706" fill="none" stroke="${color}" stroke-width="${tk}"/>
  `;
}

// Chaînette: Interlaced links
function generateChainetteBorder(color: string, tk: number, tn: number): string {
  return `
    <rect x="8" y="8" width="1034" height="734" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <line x1="8" y1="16" x2="1042" y2="16" stroke="${color}" stroke-width="${tn}" stroke-dasharray="8,3,2,3"/>
    <line x1="8" y1="734" x2="1042" y2="734" stroke="${color}" stroke-width="${tn}" stroke-dasharray="8,3,2,3"/>
    <line x1="16" y1="8" x2="16" y2="742" stroke="${color}" stroke-width="${tn}" stroke-dasharray="8,3,2,3"/>
    <line x1="1034" y1="8" x2="1034" y2="742" stroke="${color}" stroke-width="${tn}" stroke-dasharray="8,3,2,3"/>
    <rect x="24" y="24" width="1002" height="702" fill="none" stroke="${color}" stroke-width="${tk}"/>
    <circle cx="8" cy="8" r="${tk * 2}" fill="${color}"/>
    <circle cx="1042" cy="8" r="${tk * 2}" fill="${color}"/>
    <circle cx="8" cy="742" r="${tk * 2}" fill="${color}"/>
    <circle cx="1042" cy="742" r="${tk * 2}" fill="${color}"/>
  `;
}

// Get border style display name
export function getBorderName(style: BorderStyle): string {
  const names: Record<BorderStyle, string> = {
    'classique': 'Classique',
    'royale': 'Royale',
    'art-deco': 'Art Déco',
    'florale': 'Florale',
    'festonne': 'Festonné',
    'perle': 'Perlée',
    'ondule': 'Ondulée',
    'chainette': 'Chaînette',
  };
  return names[style];
}

// Get border style description
export function getBorderDescription(style: BorderStyle): string {
  const descriptions: Record<BorderStyle, string> = {
    'classique': 'Filet double avec coins biseautés',
    'royale': 'Triple filet avec ornements aux coins',
    'art-deco': 'Géométrique, angles droits nets',
    'florale': 'Motifs floraux aux coins',
    'festonne': 'Bordure festonnée avec demi-cercles',
    'perle': 'Rangée de perles régulières',
    'ondule': 'Ligne sinusoïdale continue',
    'chainette': 'Maillons entrelacés',
  };
  return descriptions[style];
}

// Available border colors
export const BORDER_COLORS = [
  { name: 'Bordeaux', value: '#8B1A1A' },
  { name: 'Bleu Marine', value: '#1a3a6e' },
  { name: 'Vert Forêt', value: '#1a6e2e' },
  { name: 'Olive', value: '#6e6e1a' },
  { name: 'Violet', value: '#5a1a6e' },
  { name: 'Bleu Roi', value: '#1a5a6e' },
  { name: 'Noir', value: '#000000' },
  { name: 'Or', value: '#8B6914' },
  { name: 'Marron', value: '#8B4513' },
];
