import type { ClickerState } from './engine';
import { formatMoney, formatNum } from './engine';

export function downloadDossierPng(s: ClickerState, timeStr: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep retro navy backdrop
  const bg = ctx.createLinearGradient(0, 0, 960, 540);
  bg.addColorStop(0, '#070d1f');
  bg.addColorStop(1, '#120b2a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 540);

  // Subtle retro grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 960; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 540);
    ctx.stroke();
  }
  for (let y = 0; y < 540; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(960, y);
    ctx.stroke();
  }

  // Outer 16-bit frame
  ctx.strokeStyle = s.ending === 'VOGON_PAPERCLIPS' ? '#c084fc' : '#34d399';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, 916, 496);

  // Header
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('U.S. TECH FORCE // UNIVERSAL PAPERWORK RUN DOSSIER', 48, 66);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(
    s.ending === 'VOGON_PAPERCLIPS'
      ? 'VOGON PAPERCLIP SINGULARITY'
      : 'YOU SHOULD APPLY TO U.S. TECH FORCE',
    48,
    114
  );

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(
    `ERA ${s.era} REACHED  ·  RUN TIME ${timeStr}  ·  NG+${s.prestigeCount}`,
    48,
    150
  );

  // 6 Stat Cards
  const cards: [string, string, string][] = [
    ['FORMS MODERNIZED', formatNum(s.totalForms), '#f8fafc'],
    ['TREASURY FUNDS', formatMoney(s.totalFundsEarned), '#34d399'],
    ['STRATEGIC YOMI', formatNum(s.yomi), '#c084fc'],
    ['NATIONAL DEBT', s.debtZeroed ? '$0.00 (ZEROED!)' : `$${s.debtTrillions.toFixed(2)}T`, '#34d399'],
    ['VON NEUMANN PROBES', formatNum(s.probes), '#facc15'],
    ['UNIVERSE EXPLORED', `${s.universeExploredPct.toFixed(1)}% (100B GALAXIES)`, '#38bdf8'],
  ];

  cards.forEach(([label, val, color], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 48 + col * 294;
    const y = 186 + row * 112;

    ctx.fillStyle = '#091022';
    ctx.fillRect(x, y, 276, 92);
    ctx.strokeStyle = '#2a3a66';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 276, 92);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(label, x + 16, y + 30);

    ctx.fillStyle = color;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(val, x + 16, y + 68);
  });

  // Footer CTA
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(48, 430, 864, 62);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 430, 864, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('APPLY FOR A 2-YEAR TOUR AT HTTPS://TECHFORCE.GOV', 132, 469);

  const link = document.createElement('a');
  link.download = `universal-paperwork-dossier-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
