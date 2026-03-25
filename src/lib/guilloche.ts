/**
 * Guilloche Pattern Generator
 * Creates complex security patterns for diploma borders
 */

export interface GuillocheConfig {
  width: number;
  height: number;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor?: string;
  complexity: number;
  amplitude: number;
  frequency: number;
  layers: number;
  pattern: 'oval' | 'rectangular' | 'circular' | 'wave' | 'rosette';
}

const DEFAULT_CONFIG: GuillocheConfig = {
  width: 297,
  height: 210,
  primaryColor: '#c9a227',
  secondaryColor: '#1e3a5f',
  backgroundColor: 'transparent',
  complexity: 5,
  amplitude: 2,
  frequency: 50,
  layers: 3,
  pattern: 'oval',
};

/**
 * Generate SVG path for guilloche pattern
 */
function generateGuillochePath(
  config: GuillocheConfig,
  layerIndex: number
): string {
  const { width, height, complexity, amplitude, frequency, pattern } = config;
  const centerX = width / 2;
  const centerY = height / 2;
  const phase = (layerIndex * Math.PI) / config.layers;
  
  let path = '';
  
  switch (pattern) {
    case 'oval':
      path = generateOvalGuilloche(centerX, centerY, width, height, complexity, amplitude, frequency, phase, layerIndex);
      break;
    case 'rectangular':
      path = generateRectangularGuilloche(width, height, complexity, amplitude, frequency, phase, layerIndex);
      break;
    case 'circular':
      path = generateCircularGuilloche(centerX, centerY, Math.min(width, height) / 2 - 10, complexity, amplitude, frequency, phase, layerIndex);
      break;
    case 'wave':
      path = generateWaveGuilloche(width, height, complexity, amplitude, frequency, phase, layerIndex);
      break;
    case 'rosette':
      path = generateRosetteGuilloche(centerX, centerY, Math.min(width, height) / 3, complexity, amplitude, frequency, phase, layerIndex);
      break;
  }
  
  return path;
}

/**
 * Oval guilloche pattern (ideal for diploma borders)
 */
function generateOvalGuilloche(
  cx: number, cy: number, 
  width: number, height: number,
  complexity: number, amplitude: number, frequency: number,
  phase: number, layer: number
): string {
  const rx = width / 2 - 15 - layer * 3;
  const ry = height / 2 - 10 - layer * 2;
  
  let path = '';
  const steps = 360;
  
  for (let i = 0; i <= steps; i++) {
    const angle = (i * 2 * Math.PI) / steps;
    
    // Guilloche modulation
    const modulation = amplitude * Math.sin(frequency * angle + phase) * 
                       Math.cos(complexity * angle - phase);
    
    const x = cx + (rx + modulation) * Math.cos(angle);
    const y = cy + (ry + modulation * 0.6) * Math.sin(angle);
    
    if (i === 0) {
      path += `M ${x.toFixed(2)} ${y.toFixed(2)} `;
    } else {
      path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
    }
  }
  
  path += 'Z';
  return path;
}

/**
 * Rectangular guilloche pattern
 */
function generateRectangularGuilloche(
  width: number, height: number,
  complexity: number, amplitude: number, frequency: number,
  phase: number, layer: number
): string {
  const margin = 20 + layer * 3;
  let path = '';
  
  // Top edge
  for (let x = margin; x <= width - margin; x += 0.5) {
    const y = margin + amplitude * Math.sin(frequency * x / width * Math.PI * 2 + phase);
    if (x === margin) {
      path += `M ${x.toFixed(2)} ${y.toFixed(2)} `;
    } else {
      path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
    }
  }
  
  // Right edge
  for (let y = margin; y <= height - margin; y += 0.5) {
    const x = width - margin + amplitude * Math.sin(frequency * y / height * Math.PI * 2 + phase);
    path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  
  // Bottom edge
  for (let x = width - margin; x >= margin; x -= 0.5) {
    const y = height - margin + amplitude * Math.sin(frequency * x / width * Math.PI * 2 + phase);
    path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  
  // Left edge
  for (let y = height - margin; y >= margin; y -= 0.5) {
    const x = margin + amplitude * Math.sin(frequency * y / height * Math.PI * 2 + phase);
    path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  
  path += 'Z';
  return path;
}

/**
 * Circular guilloche pattern (for rosettes)
 */
function generateCircularGuilloche(
  cx: number, cy: number, radius: number,
  complexity: number, amplitude: number, frequency: number,
  phase: number, layer: number
): string {
  let path = '';
  const steps = 360;
  const r = radius - layer * 2;
  
  for (let i = 0; i <= steps; i++) {
    const angle = (i * 2 * Math.PI) / steps;
    
    // Complex modulation for security pattern
    const mod1 = amplitude * Math.sin(frequency * angle + phase);
    const mod2 = amplitude * 0.5 * Math.cos(complexity * angle - phase);
    const modulation = mod1 + mod2;
    
    const x = cx + (r + modulation) * Math.cos(angle);
    const y = cy + (r + modulation) * Math.sin(angle);
    
    if (i === 0) {
      path += `M ${x.toFixed(2)} ${y.toFixed(2)} `;
    } else {
      path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
    }
  }
  
  path += 'Z';
  return path;
}

/**
 * Wave guilloche pattern
 */
function generateWaveGuilloche(
  width: number, height: number,
  complexity: number, amplitude: number, frequency: number,
  phase: number, layer: number
): string {
  const yBase = 50 + layer * 20;
  let path = `M 0 ${yBase} `;
  
  for (let x = 0; x <= width; x += 0.5) {
    const y = yBase + 
      amplitude * Math.sin(frequency * x / width * Math.PI * 2 + phase) +
      amplitude * 0.5 * Math.cos(complexity * x / width * Math.PI * 2 - phase);
    path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  
  return path;
}

/**
 * Rosette guilloche pattern (central decorative element)
 */
function generateRosetteGuilloche(
  cx: number, cy: number, radius: number,
  complexity: number, amplitude: number, frequency: number,
  phase: number, layer: number
): string {
  let path = '';
  const steps = 360;
  const r = radius - layer * 5;
  const petals = complexity + 4;
  
  for (let i = 0; i <= steps; i++) {
    const angle = (i * 2 * Math.PI) / steps;
    
    // Create petal effect
    const petalEffect = amplitude * 3 * Math.abs(Math.sin(petals * angle));
    const waveEffect = amplitude * Math.sin(frequency * angle + phase);
    
    const currentRadius = r - petalEffect + waveEffect;
    
    const x = cx + currentRadius * Math.cos(angle);
    const y = cy + currentRadius * Math.sin(angle);
    
    if (i === 0) {
      path += `M ${x.toFixed(2)} ${y.toFixed(2)} `;
    } else {
      path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
    }
  }
  
  path += 'Z';
  return path;
}

/**
 * Generate complete guilloche SVG for diploma border
 */
export function generateGuillocheSVG(config: Partial<GuillocheConfig> = {}): string {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  const { width, height, primaryColor, secondaryColor, backgroundColor, layers, pattern } = finalConfig;
  
  // Generate paths for each layer
  const paths: string[] = [];
  const defs: string[] = [];
  
  // Create gradient for extra visual appeal
  defs.push(`
    <linearGradient id="guilloche-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primaryColor}" />
      <stop offset="50%" stop-color="${secondaryColor}" />
      <stop offset="100%" stop-color="${primaryColor}" />
    </linearGradient>
  `);
  
  for (let i = 0; i < layers; i++) {
    const path = generateGuillochePath(finalConfig, i);
    const opacity = 1 - (i * 0.15);
    const strokeWidth = 0.3 + (i * 0.1);
    const color = i % 2 === 0 ? primaryColor : secondaryColor;
    
    paths.push(`
      <path 
        d="${path}" 
        fill="none" 
        stroke="${color}" 
        stroke-width="${strokeWidth}" 
        opacity="${opacity}"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    `);
  }
  
  // Add corner ornaments
  const corners = generateCornerOrnaments(width, height, primaryColor, secondaryColor);
  
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}mm" height="${height}mm">
  <defs>
    ${defs.join('\n')}
  </defs>
  ${backgroundColor !== 'transparent' ? `<rect width="${width}" height="${height}" fill="${backgroundColor}"/>` : ''}
  <g class="guilloche-pattern">
    ${paths.join('\n')}
  </g>
  <g class="corner-ornaments">
    ${corners}
  </g>
</svg>`;
}

/**
 * Generate corner ornaments for the border
 */
function generateCornerOrnaments(
  width: number, height: number,
  primaryColor: string, secondaryColor: string
): string {
  const size = 15;
  const ornaments: string[] = [];
  
  // Corner positions
  const corners = [
    { x: 15, y: 15, rotate: 0 },
    { x: width - 15, y: 15, rotate: 90 },
    { x: 15, y: height - 15, rotate: -90 },
    { x: width - 15, y: height - 15, rotate: 180 },
  ];
  
  corners.forEach(corner => {
    ornaments.push(`
      <g transform="translate(${corner.x}, ${corner.y}) rotate(${corner.rotate})">
        <!-- Outer square -->
        <rect x="-${size/2}" y="-${size/2}" width="${size}" height="${size}" 
              fill="${primaryColor}" />
        <!-- Inner square -->
        <rect x="-${size/2 + 2}" y="-${size/2 + 2}" width="${size - 4}" height="${size - 4}" 
              fill="white" />
        <!-- Center square -->
        <rect x="-${size/2 + 4}" y="-${size/2 + 4}" width="${size - 8}" height="${size - 8}" 
              fill="${secondaryColor}" />
        <!-- Diamond accent -->
        <polygon points="0,-${size/4} ${size/4},0 0,${size/4} -${size/4},0" 
                 fill="${primaryColor}" />
      </g>
    `);
  });
  
  return ornaments.join('\n');
}

/**
 * Generate rosette SVG for center decoration
 */
export function generateRosetteSVG(
  size: number = 60,
  primaryColor: string = '#c9a227',
  secondaryColor: string = '#1e3a5f'
): string {
  const cx = size / 2;
  const cy = size / 2;
  
  // Generate multiple concentric rosette layers
  const layers: string[] = [];
  
  for (let layer = 0; layer < 5; layer++) {
    const radius = size / 2 - layer * 5;
    const petals = 8 + layer * 2;
    let path = '';
    
    for (let i = 0; i <= 360; i++) {
      const angle = (i * 2 * Math.PI) / 360;
      const petalMod = (layer % 2 === 0 ? 3 : -3) * Math.abs(Math.sin(petals * angle));
      const r = radius + petalMod;
      
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      
      if (i === 0) {
        path += `M ${x.toFixed(2)} ${y.toFixed(2)} `;
      } else {
        path += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
      }
    }
    path += 'Z';
    
    const color = layer % 2 === 0 ? primaryColor : secondaryColor;
    layers.push(`<path d="${path}" fill="none" stroke="${color}" stroke-width="0.5"/>`);
  }
  
  // Center circle
  layers.push(`<circle cx="${cx}" cy="${cy}" r="5" fill="${primaryColor}"/>`);
  
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}mm" height="${size}mm">
  ${layers.join('\n')}
</svg>`;
}

/**
 * Generate watermark pattern
 */
export function generateWatermarkSVG(
  width: number,
  height: number,
  text: string = 'DIPLOMA SECURE',
  opacity: number = 0.03
): string {
  const lines: string[] = [];
  const spacing = 25;
  const angle = -30;
  
  for (let y = -height; y < height * 2; y += spacing) {
    lines.push(`
      <text 
        x="${width / 2}" 
        y="${y}" 
        fill="#1e3a5f" 
        opacity="${opacity}"
        font-family="Arial, sans-serif"
        font-size="24"
        font-weight="bold"
        text-anchor="middle"
        transform="rotate(${angle}, ${width / 2}, ${y})"
      >${text}</text>
    `);
  }
  
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}mm" height="${height}mm">
  <defs>
    <pattern id="watermark" patternUnits="userSpaceOnUse" width="${width}" height="${height}">
      ${lines.join('\n')}
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#watermark)"/>
</svg>`;
}

/**
 * Generate micro-text security line
 */
export function generateMicroTextSVG(
  width: number,
  y: number,
  text: string = 'DIPLOMASECURE',
  fontSize: number = 2
): string {
  const repetitions = Math.ceil(width / (text.length * fontSize * 0.6));
  const fullText = text.repeat(repetitions);
  
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 5">
  <text 
    x="0" 
    y="${fontSize + 1}" 
    fill="#c9a227"
    font-family="monospace"
    font-size="${fontSize}"
    letter-spacing="0.5"
  >${fullText}</text>
</svg>`;
}

/**
 * Convert SVG to base64 data URL
 */
export function svgToDataUrl(svg: string): string {
  const encoded = Buffer.from(svg).toString('base64');
  return `data:image/svg+xml;base64,${encoded}`;
}
