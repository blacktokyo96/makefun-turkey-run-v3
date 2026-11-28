// Canvas-painted textures: barn signs, oven tags and big readable labels.
import * as THREE from 'three';

export function makeTextTexture(lines, opts = {}) {
  const w = opts.w || 512;
  const h = opts.h || 256;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = opts.bg || '#f5e6c8';
  ctx.fillRect(0, 0, w, h);
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = opts.borderWidth || 10;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  }
  ctx.fillStyle = opts.fg || '#5a2d12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const n = lines.length;
  lines.forEach((line, i) => {
    let size = opts.size || 64;
    ctx.font = `bold ${size}px Arial, sans-serif`;
    const maxW = w - (opts.pad || 32) * 2;
    while (ctx.measureText(line).width > maxW && size > 18) {
      size -= 4;
      ctx.font = `bold ${size}px Arial, sans-serif`;
    }
    ctx.fillText(line, w / 2, (h * (i + 0.5)) / n);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeLabelSprite(text, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = opts.w || 512;
  canvas.height = opts.h || 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = `bold ${opts.size || 72}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = opts.stroke || '#3a1503';
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = opts.fg || '#ffcf3d';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(opts.scaleX || 6, opts.scaleY || 1.5, 1);
  return sprite;
}
