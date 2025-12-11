import * as THREE from 'three';
import { TALISMAN_TEXTURE_TEXTS, ArrayStyle } from '../types';

// Generate a procedural texture for the magic circle rings
export const createRuneTexture = (style: string): THREE.CanvasTexture => {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  
  // Helper to draw concentric rings
  const drawRing = (r: number, width: number, alpha: number = 1.0) => {
      ctx.beginPath();
      ctx.arc(size/2, size/2, r, 0, Math.PI * 2);
      ctx.lineWidth = width;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.stroke();
  };

  // Main Rings
  drawRing(size/2 - 20, 10);
  drawRing(size/2 - 40, 2);
  drawRing(size/2 - 120, 4);
  drawRing(size/2 - 130, 1);
  drawRing(size/2 - 250, 2);
  
  // Decorative Geometry (Hexagon/Octagon)
  ctx.save();
  ctx.translate(size/2, size/2);
  ctx.beginPath();
  const sides = 8;
  const polyRadius = size/2 - 80;
  for (let i = 0; i <= sides; i++) {
      const theta = (i / sides) * Math.PI * 2;
      const x = Math.cos(theta) * polyRadius;
      const y = Math.sin(theta) * polyRadius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.stroke();
  ctx.restore();

  // Draw Runes - Outer Ring
  ctx.save();
  ctx.translate(size/2, size/2);
  const outerRuneCount = 16;
  const outerRadius = size/2 - 75;
  
  ctx.font = 'bold 60px "Ma Shan Zheng", serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const symbols = ['乾', '坤', '震', '巽', '坎', '离', '艮', '兑', '天', '地', '人', '道', '法', '术', '阴', '阳'];
  const cyberSymbols = ['01', 'A9', 'FF', 'B2', 'C4', 'E1', '88', 'X0', 'Z1', 'Y9', 'L4', 'OP', 'V2', 'R5', 'K9', 'J1'];
  const ancientSymbols = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ', 'ᛈ', 'ᛇ', 'ᛉ', 'ᛊ'];

  for (let i = 0; i < outerRuneCount; i++) {
    const angle = (i / outerRuneCount) * Math.PI * 2;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(0, -outerRadius);
    let text = symbols[i % symbols.length];
    if (style === ArrayStyle.CYBER) text = cyberSymbols[i % cyberSymbols.length];
    if (style === ArrayStyle.ANCIENT) text = ancientSymbols[i % ancientSymbols.length];
    
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Draw Runes - Inner Ring
  ctx.save();
  ctx.translate(size/2, size/2);
  const innerRuneCount = 8;
  const innerRadius = size/2 - 190;
  
  ctx.font = 'bold 80px "Cinzel", serif'; 
  
  for (let i = 0; i < innerRuneCount; i++) {
    const angle = (i / innerRuneCount) * Math.PI * 2 + (Math.PI / innerRuneCount);
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(0, -innerRadius);
    ctx.rotate(Math.PI / 2); // Rotate text to align with ring
    let text = '||';
    if (style === ArrayStyle.CYBER) text = '::';
    if (style === ArrayStyle.ANCIENT) text = '†';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

// Generate Triangle Texture
export const createTriangleTexture = (style: string): THREE.CanvasTexture => {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  
  const cx = size / 2;
  const cy = size / 2 + 50; // Offset slightly down
  const radius = size / 2 - 50;
  
  // Calculate Triangle Vertices
  const vertices = [];
  for (let i = 0; i < 3; i++) {
      const theta = -Math.PI/2 + (i * Math.PI * 2) / 3;
      vertices.push({
          x: cx + Math.cos(theta) * radius,
          y: cy + Math.sin(theta) * radius
      });
  }

  // Draw Main Triangle
  ctx.beginPath();
  ctx.moveTo(vertices[0].x, vertices[0].y);
  ctx.lineTo(vertices[1].x, vertices[1].y);
  ctx.lineTo(vertices[2].x, vertices[2].y);
  ctx.closePath();
  ctx.lineWidth = 15;
  ctx.strokeStyle = 'rgba(255, 255, 255, 1.0)';
  ctx.stroke();
  
  // Inner Triangle
  ctx.beginPath();
  const innerR = radius * 0.7;
  for (let i = 0; i < 3; i++) {
      const theta = -Math.PI/2 + (i * Math.PI * 2) / 3;
      const x = cx + Math.cos(theta) * innerR;
      const y = cy + Math.sin(theta) * innerR;
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.stroke();

  // Runes along the edges
  ctx.font = 'bold 60px "Ma Shan Zheng", serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  const runeText = style === ArrayStyle.TAOIST ? '临兵斗者皆阵列前行' : 'ABCDE12345XYZ';

  // Draw text along edge 1 (Right side)
  // Logic: Interpolate between vertex 0 and 1, draw char
  const drawEdgeText = (v1: any, v2: any, chars: string[]) => {
      const count = chars.length;
      for (let i = 1; i < count; i++) {
          const t = i / count;
          const x = v1.x + (v2.x - v1.x) * t;
          const y = v1.y + (v2.y - v1.y) * t;
          ctx.fillText(chars[i], x, y);
      }
  };

  const corners = ['天', '地', '人'];
  const sides = ['道', '法', '术'];
  
  vertices.forEach((v, i) => {
      ctx.font = 'bold 100px "Ma Shan Zheng", serif';
      ctx.fillText(corners[i], v.x, v.y);
      
      const nextV = vertices[(i+1)%3];
      const midX = (v.x + nextV.x)/2;
      const midY = (v.y + nextV.y)/2;
      ctx.font = 'bold 80px "Ma Shan Zheng", serif';
      ctx.fillText(sides[i], midX, midY);
  });
  
  // Center Circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.3, 0, Math.PI*2);
  ctx.lineWidth = 4;
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

// Generate Halo Texture
export const createHaloTexture = (style: ArrayStyle): THREE.CanvasTexture => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  
  const cx = size/2;
  const cy = size/2;

  // Clear
  ctx.clearRect(0, 0, size, size);

  // 1. Radial Glow
  const gradient = ctx.createRadialGradient(cx, cy, size * 0.2, cx, cy, size * 0.5);
  // Gold/Holy colors
  gradient.addColorStop(0, 'rgba(255, 215, 0, 0.0)');
  gradient.addColorStop(0.5, 'rgba(255, 223, 100, 0.8)'); 
  gradient.addColorStop(0.8, 'rgba(255, 180, 0, 0.4)');
  gradient.addColorStop(1, 'rgba(255, 140, 0, 0.0)');
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // 2. Rays
  ctx.strokeStyle = 'rgba(255, 250, 200, 0.6)';
  ctx.lineWidth = 4;
  const rays = 24;
  
  for(let i=0; i<rays; i++) {
      const angle = (i/rays) * Math.PI * 2;
      const rInner = size * 0.3;
      const rOuter = size * 0.48;
      
      // Short ray
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle)*rInner, cy + Math.sin(angle)*rInner);
      ctx.lineTo(cx + Math.cos(angle)*rOuter, cy + Math.sin(angle)*rOuter);
      ctx.stroke();
  }

  // 3. Thin rings
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.35, 0, Math.PI*2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.4, 0, Math.PI*2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 215, 0, 0.5)';
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

// Generate Talisman Texture based on Style and Variant
export const createTalismanTexture = (style: ArrayStyle, variant: number = 0): THREE.CanvasTexture => {
  const width = 512; // Higher res for larger talismans
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Map variant to visual style group (0-2) for borders
  const visualVariant = variant % 3;

  // -- 1. Background Layer --
  if (style === ArrayStyle.TAOIST) {
    // Aged Yellow Paper
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#f0e6c8'); // Lighter top
    gradient.addColorStop(0.5, '#e0d0a0');
    gradient.addColorStop(1, '#c0b080'); // Darker bottom
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    
    // Noise/Fibers
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#654321';
    for(let i=0; i<8000; i++) {
       ctx.fillRect(Math.random()*width, Math.random()*height, 2, Math.random()*5);
    }
    ctx.globalAlpha = 1.0;
  } else if (style === ArrayStyle.CYBER) {
    // Dark Holographic
    ctx.fillStyle = '#050a10';
    ctx.fillRect(0, 0, width, height);
    
    // Grid
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.2;
    const gridSize = 64;
    for(let i=0; i<width/gridSize; i++) {
        ctx.beginPath(); ctx.moveTo(i*gridSize, 0); ctx.lineTo(i*gridSize, height); ctx.stroke();
    }
    for(let i=0; i<height/gridSize; i++) {
        ctx.beginPath(); ctx.moveTo(0, i*gridSize); ctx.lineTo(width, i*gridSize); ctx.stroke();
    }
    ctx.globalAlpha = 1.0;
  } else if (style === ArrayStyle.ANCIENT) {
    // Dark Leather/Stone
    ctx.fillStyle = '#2a1a1a';
    ctx.fillRect(0, 0, width, height);
    
    // Grunge
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#000000';
    for(let i=0; i<500; i++) {
        const s = Math.random() * 50;
        ctx.beginPath(); 
        ctx.arc(Math.random()*width, Math.random()*height, s, 0, Math.PI*2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }

  // -- 2. Borders & Structure --
  if (style === ArrayStyle.TAOIST) {
    ctx.strokeStyle = '#a83232'; 
    ctx.lineWidth = 15;
    const pad = 25;
    
    if (visualVariant === 0) {
        // Standard double border
        ctx.strokeRect(pad, pad, width-pad*2, height-pad*2);
        ctx.lineWidth = 5;
        ctx.strokeRect(pad+15, pad+15, width-(pad+15)*2, height-(pad+15)*2);
    } else if (visualVariant === 1) {
        // Cloud corners
        ctx.strokeRect(pad, pad, width-pad*2, height-pad*2);
        ctx.fillStyle = '#a83232';
        [0, 1].forEach(x => [0, 1].forEach(y => {
            ctx.beginPath();
            ctx.arc(x*width, y*height, 80, 0, Math.PI*2);
            ctx.fill();
        }));
    } else {
        // Jagged lightning border
        ctx.beginPath();
        ctx.moveTo(pad, pad);
        for(let i=0; i<20; i++) ctx.lineTo(pad + (i%2)*20, pad + (height/20)*i);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(width-pad, pad);
        for(let i=0; i<20; i++) ctx.lineTo(width-pad - (i%2)*20, pad + (height/20)*i);
        ctx.stroke();
    }
  } else if (style === ArrayStyle.CYBER) {
     ctx.strokeStyle = visualVariant === 0 ? '#00ffff' : (visualVariant === 1 ? '#ff00ff' : '#ffff00');
     ctx.shadowColor = ctx.strokeStyle;
     ctx.shadowBlur = 15;
     ctx.lineWidth = 8;
     
     // Tech corners
     const len = 100;
     const pad = 20;
     
     ctx.beginPath();
     // Top Left
     ctx.moveTo(pad, pad + len); ctx.lineTo(pad, pad); ctx.lineTo(pad + len, pad);
     // Top Right
     ctx.moveTo(width-pad-len, pad); ctx.lineTo(width-pad, pad); ctx.lineTo(width-pad, pad+len);
     // Bottom Left
     ctx.moveTo(pad, height-pad-len); ctx.lineTo(pad, height-pad); ctx.lineTo(pad+len, height-pad);
     // Bottom Right
     ctx.moveTo(width-pad-len, height-pad); ctx.lineTo(width-pad, height-pad); ctx.lineTo(width-pad, height-pad-len);
     ctx.stroke();
     
     ctx.shadowBlur = 0;
  } else if (style === ArrayStyle.ANCIENT) {
      // Gold/White Runes
      ctx.strokeStyle = '#d4af37'; // Gold
      ctx.lineWidth = 10;
      const pad = 40;
      
      // Celtic knot simplified
      ctx.beginPath();
      ctx.moveTo(pad, pad);
      ctx.lineTo(width-pad, pad);
      ctx.lineTo(width-pad, height-pad);
      ctx.lineTo(pad, height-pad);
      ctx.closePath();
      ctx.stroke();
      
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad-10, pad-10, width-(pad-10)*2, height-(pad-10)*2);
  }

  // -- 3. Main Content / Text --
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (style === ArrayStyle.TAOIST) {
    ctx.shadowColor = '#8b0000';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#cc2222';
    
    // Header Symbol
    ctx.font = '80px serif';
    const headers = ['☯', '⚡', '☁'];
    ctx.fillText(headers[visualVariant % 3], width/2, 100);

    // Main Text
    const text = TALISMAN_TEXTURE_TEXTS[variant % TALISMAN_TEXTURE_TEXTS.length];
    
    // Determine font size based on length
    if (text.length > 4) {
        ctx.font = 'bold 120px "Ma Shan Zheng", serif';
    } else {
        ctx.font = 'bold 160px "Ma Shan Zheng", serif';
    }
    
    // Vertical Text drawing
    const chars = text.split('');
    const lineHeight = text.length > 4 ? 120 : 160;
    const startY = (height - (chars.length * lineHeight)) / 2 + 50;
    
    chars.forEach((char, i) => {
        ctx.fillText(char, width/2, startY + i * lineHeight);
    });
    
    // Bottom Seal
    ctx.strokeStyle = '#cc2222';
    ctx.lineWidth = 8;
    ctx.strokeRect(width/2 - 60, height - 150, 120, 120);
    ctx.font = '60px serif';
    ctx.fillText('印', width/2, height - 90);

  } else if (style === ArrayStyle.CYBER) {
    ctx.fillStyle = visualVariant === 0 ? '#00ffff' : (visualVariant === 1 ? '#ff00ff' : '#ffff00');
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    
    // Header
    ctx.font = '60px monospace';
    ctx.fillText(['SYS.ROOT', 'DAEMON', 'PROTOCOL'][visualVariant], width/2, 100);
    
    // Central graphic
    if (visualVariant === 0) {
        // Barcode
        ctx.fillStyle = '#ffffff';
        for(let i=0; i<20; i++) {
            ctx.fillRect(100 + i*15 + Math.random()*10, 300, 5 + Math.random()*10, 400);
        }
    } else if (visualVariant === 1) {
        // Data Stream
        ctx.font = '40px monospace';
        for(let i=0; i<10; i++) {
             ctx.fillText(Math.random().toString(16).substring(2, 10).toUpperCase(), width/2, 300 + i*50);
        }
    } else {
        // QR-ish
        ctx.fillStyle = '#ffffff';
        for(let i=0; i<8; i++) {
            for(let j=0; j<8; j++) {
                if(Math.random()>0.5) ctx.fillRect(156 + i*25, 350 + j*25, 20, 20);
            }
        }
    }

  } else if (style === ArrayStyle.ANCIENT) {
      ctx.fillStyle = '#ff3333'; // Blood red or glowing white
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 15;
      
      // Header
      ctx.font = '80px serif';
      ctx.fillText(['👁', '☽', '⛧'][visualVariant], width/2, 120);
      
      // Runes
      ctx.fillStyle = '#ffffff';
      ctx.font = '120px serif';
      const runeText = visualVariant === 0 ? 'ᚠᚢᚦ' : (visualVariant === 1 ? 'ᚨᚱᚲ' : 'ᚷᚹᚺ');
      
      const chars = runeText.split('');
      const startY = 400;
      chars.forEach((char, i) => {
          ctx.fillText(char, width/2, startY + i * 140);
      });
      
      // Bottom
      ctx.strokeStyle = '#ff3333';
      ctx.beginPath();
      ctx.arc(width/2, height-150, 60, 0, Math.PI*2);
      ctx.stroke();
  }
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

// Keep existing rain texture
export const createDigitalRainTexture = (): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  ctx.font = '24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  const cols = 8;
  const rows = 8;
  const cellW = size / cols;
  const cellH = size / rows;

  const chars = ['0', '1', 'A', 'B', 'F', 'X', 'Z', '9'];

  for(let y=0; y<rows; y++) {
    for(let x=0; x<cols; x++) {
       ctx.fillStyle = `rgba(0, 255, 200, ${Math.random() * 0.5 + 0.5})`;
       const char = chars[Math.floor(Math.random() * chars.length)];
       ctx.fillText(char, x * cellW + cellW/2, y * cellH + cellH/2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
};

export const createSoftParticleTexture = (): THREE.CanvasTexture => {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  
  const grad = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.2, 'rgba(255,255,255,0.8)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.2)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,size,size);
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}