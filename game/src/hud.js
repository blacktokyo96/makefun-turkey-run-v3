// HUD overlay: score, feathers, 4-stage progress bar, toasts, title and end cards.
import { STAGES } from './config.js';

export function createHUD(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function panel(x, y, w, h, alpha = 0.55) {
    ctx.fillStyle = `rgba(20, 10, 5, ${alpha})`;
    roundRect(x, y, w, h, 12);
    ctx.fill();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(str, x, y, size, color, align = 'left', weight = 'bold') {
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size / 8);
    ctx.strokeStyle = 'rgba(30, 12, 2, 0.9)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  // A feather, not a corn kernel: cream vane, dark shaft down the middle,
  // red-brown tip. Gold-only ovals read as corn at thumbnail size.
  function feather(x, y, s, lost) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    ctx.fillStyle = lost ? 'rgba(150, 130, 95, 0.35)' : '#f5e6c8';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.30, s * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lost ? 'rgba(90, 70, 40, 0.4)' : '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.lineTo(0, s * 0.62);
    ctx.stroke();
    ctx.fillStyle = lost ? 'rgba(90, 60, 30, 0.35)' : '#c22e1e';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.42, s * 0.15, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawProgress(view) {
    const W = canvas.width;
    const w = Math.min(560, W * 0.55);
    const x0 = (W - w) / 2;
    const y = 16;
    panel(x0 - 12, y - 6, w + 24, 46, 0.5);
    const segW = w / STAGES.length;
    STAGES.forEach((s, i) => {
      const sx = x0 + i * segW;
      ctx.fillStyle = view.stageIndex === i ? '#ffcf3d' : 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(sx + 2, y + 22, segW - 4, 8);
      text(s.short, sx + segW / 2, y + 10, view.stageIndex === i ? 15 : 12,
        view.stageIndex === i ? '#ffcf3d' : '#ffffff', 'center');
    });
    const px = x0 + Math.min(1, view.progress) * w;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, y + 26, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c22e1e';
    ctx.beginPath();
    ctx.arc(px, y + 26, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScore(view) {
    panel(14, 12, 218, 76, 0.55);
    text('SCORE', 28, 32, 14, '#ffcf3d');
    text(String(view.score).padStart(6, '0'), 28, 60, 30, '#ffffff');
    if (view.combo > 1) {
      panel(14, 96, 150, 34, 0.55);
      text(`COMBO x${view.combo}`, 28, 113, 17, '#ffcf3d');
    }
  }

  function drawLives(view) {
    const x = canvas.width - 24;
    panel(x - 126, 12, 126, 44, 0.55);
    for (let i = 0; i < 3; i++) {
      feather(x - 100 + i * 38, 34, 15, i >= view.lives);
    }
  }

  function drawStageTag(view) {
    text(view.stageName, canvas.width / 2, 74, 20, '#ffffff', 'center');
    text(view.farmerLabel, canvas.width / 2, 98, 15,
      view.farmerLabel === 'CHASING' ? '#ff5a2a' : '#ffcf3d', 'center');
  }

  function drawToast(view) {
    if (!view.toast || view.toastTimer <= 0) return;
    const a = Math.min(1, view.toastTimer * 2);
    ctx.globalAlpha = a;
    text(view.toast, canvas.width / 2, canvas.height * 0.3, 44, view.toastColor || '#ffcf3d', 'center');
    ctx.globalAlpha = 1;
  }

  function drawFlash(view) {
    if (!view.flash || view.flashTimer <= 0) return;
    const a = Math.min(1, view.flashTimer * 1.5);
    ctx.globalAlpha = a;
    text(view.flash, canvas.width / 2, canvas.height * 0.42, 64, view.flashColor || '#ff2211', 'center');
    ctx.globalAlpha = 1;
  }

  function drawPrompt(view) {
    if (!view.prompt) return;
    panel(canvas.width / 2 - 170, canvas.height - 120, 340, 52, 0.6);
    text(view.prompt, canvas.width / 2, canvas.height - 94, 22, '#ffffff', 'center');
  }

  function drawTitle(view) {
    // Light dim: the live 3D title scene stays readable under the text.
    ctx.fillStyle = 'rgba(20, 8, 20, 0.25)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2;
    text('WISHBONE', cx, canvas.height * 0.22, 84, '#ffcf3d', 'center');
    text('GETAWAY', cx, canvas.height * 0.22 + 84, 84, '#ffffff', 'center');
    text('Pip the turkey vs Grimsby the farmer', cx, canvas.height * 0.22 + 150, 24, '#ffe9b0', 'center');
    text('PATCH  ·  BARN  ·  KITCHEN  ·  DINING HALL  →  WOODS', cx, canvas.height * 0.22 + 190, 20, '#ffcf3d', 'center');
    const bw = 300, bh = 74;
    const bx = cx - bw / 2, by = canvas.height * 0.62;
    ctx.fillStyle = '#c22e1e';
    roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(bx + 4, by + 4, bw - 8, bh / 2 - 4, 10);
    ctx.fill();
    text('▶  START', cx, by + bh / 2, 34, '#ffffff', 'center');
    text('Arrows move  ·  SPACE jump  ·  SHIFT dash  ·  E hide  ·  Q decoy', cx, by + bh + 46, 18, '#ffffff', 'center');
    text('Dodge the oven. Dodge the knife. Do not become dinner.', cx, by + bh + 80, 18, '#ffe9b0', 'center');
  }

  function drawEnd(view) {
    ctx.fillStyle = 'rgba(20, 8, 20, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2 + (view.endShift || 0);
    if (view.mode === 'escaped') {
      text('ESCAPED!', cx, canvas.height * 0.24, 92, '#7ddc4a', 'center');
      text('Pip made it to the whispering woods.', cx, canvas.height * 0.24 + 78, 24, '#ffffff', 'center');
    } else {
      text('CAUGHT!', cx, canvas.height * 0.24, 92, '#ff4444', 'center');
      text('Grimsby serves dinner tonight.', cx, canvas.height * 0.24 + 78, 24, '#ffffff', 'center');
    }
    const t = view.tally;
    if (t) {
      const y0 = canvas.height * 0.42;
      panel(cx - 220, y0 - 30, 440, 220, 0.6);
      text(`RUN SCORE   ${t.run}`, cx, y0, 24, '#ffffff', 'center');
      if (t.escape) text(`ESCAPE BONUS   +${t.escape}`, cx, y0 + 36, 24, '#7ddc4a', 'center');
      text(`FEATHERS LEFT   ${t.feathers}  (+${t.featherBonus})`, cx, y0 + 72, 24, '#ffcf3d', 'center');
      text(`TIME BONUS   +${t.timeBonus}`, cx, y0 + 108, 24, '#ffcf3d', 'center');
      text(`TOTAL   ${t.total}`, cx, y0 + 152, 32, '#ffffff', 'center');
    }
    const by = canvas.height * 0.78;
    ctx.fillStyle = '#c22e1e';
    roundRect(cx - 130, by, 260, 60, 12);
    ctx.fill();
    text('R  RUN AGAIN', cx, by + 30, 26, '#ffffff', 'center');
  }

  return {
    draw(view) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (view.mode === 'title') { drawTitle(view); return; }
      if (view.mode === 'caught' || view.mode === 'escaped') { drawEnd(view); return; }
      if (view.lite) {
        drawScore(view);
        drawLives(view);
        drawStageTag(view);
      } else {
        drawScore(view);
        drawLives(view);
        drawProgress(view);
        drawStageTag(view);
        drawPrompt(view);
      }
      drawToast(view);
      drawFlash(view);
    },
  };
}
