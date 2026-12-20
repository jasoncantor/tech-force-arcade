import { useEffect, useRef } from 'react';
import { TECH_TIER_NAMES } from './data';
import type { AgencyId, DeficitGameState } from './types';

interface MapCanvasProps {
  stateRef: React.MutableRefObject<DeficitGameState>;
  onSelectAgency: (id: AgencyId) => void;
}

const AGENCY_ORDER: AgencyId[] = ['fda', 'irs', 'sba', 'si', 'doe', 'dod'];

export function MapCanvas({ stateRef, onSelectAgency }: MapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});

  // Preload all generated 16-bit pixel-art PNGs once
  useEffect(() => {
    const urls = [
      '/assets/map-bg.png',
      '/assets/bldg-irs.png',
      '/assets/bldg-fda.png',
      '/assets/bldg-sba.png',
      '/assets/bldg-doe.png',
      '/assets/bldg-dod.png',
      '/assets/bldg-si.png',
    ];
    for (const url of urls) {
      const img = new Image();
      img.src = url;
      imagesRef.current[url] = img;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const render = () => {
      const st = stateRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const t = performance.now() / 1000;

      ctx.clearRect(0, 0, w, h);

      // 1. Isometric 16-bit Washington D.C. Map Backdrop
      const bg = imagesRef.current['/assets/map-bg.png'];
      if (bg && bg.complete && bg.naturalWidth > 0) {
        ctx.drawImage(bg, 0, 0, w, h);
        // Subtle tactical darkening vignette so buildings & neon pipes pop
        ctx.fillStyle = st.brownoutActive
          ? `rgba(28, 10, 6, ${0.38 + Math.sin(t * 10) * 0.08})`
          : 'rgba(6, 10, 22, 0.34)';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = '#070b18';
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Default Legacy Bureaucracy Pipes (thin dashed lines)
      const legacyLinks: Array<[AgencyId, AgencyId]> = [
        ['irs', 'si'],
        ['fda', 'si'],
        ['sba', 'irs'],
        ['doe', 'si'],
        ['dod', 'irs'],
      ];
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      for (const [fromId, toId] of legacyLinks) {
        const a = st.agencies[fromId];
        const b = st.agencies[toId];
        ctx.beginPath();
        ctx.moveTo(a.nx * w, a.ny * h);
        ctx.lineTo(b.nx * w, b.ny * h);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      // 3. Inter-Agency High-Speed Fiber-Optic Bridges!
      for (const br of st.bridges) {
        const a = st.agencies[br.from];
        const b = st.agencies[br.to];
        const ax = a.nx * w;
        const ay = a.ny * h;
        const bx = b.nx * w;
        const by = b.ny * h;
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2 - 28;

        ctx.save();
        if (br.built) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = br.color;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(mx, my, bx, by);
          ctx.stroke();

          ctx.globalAlpha = 0.95;
          ctx.lineWidth = 3;
          ctx.stroke();

          // Animated marching energy dashes
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([8, 14]);
          ctx.lineDashOffset = -t * 60;
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 8]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(mx, my, bx, by);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      // 4. Physical Glowing Data/Permit/Token Packets Traveling Along Pipes
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const pk of st.packets) {
        const a = st.agencies[pk.from];
        const b = st.agencies[pk.to];
        const px = (a.nx + (b.nx - a.nx) * pk.t) * w;
        const py = (a.ny + (b.ny - a.ny) * pk.t) * h;

        const g = ctx.createRadialGradient(px, py, 0, px, py, pk.isToken ? 12 : 8);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, pk.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pk.isToken ? 12 : 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Isometric 16-bit Pixel-Art Federal Agency Buildings + Traffic Jams!
      for (const id of AGENCY_ORDER) {
        const a = st.agencies[id];
        const cx = a.nx * w;
        const cy = a.ny * h;
        const isSelected = st.selectedAgency === id;
        const isClogged = a.backlog > 60;

        // Ground Holographic Selection Pad
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy + 44, isSelected ? 78 : 66, isSelected ? 30 : 24, 0, 0, Math.PI * 2);
        ctx.fillStyle = isSelected
          ? `${a.accent}33`
          : isClogged
            ? 'rgba(239, 68, 68, 0.22)'
            : 'rgba(15, 23, 42, 0.55)';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#ffffff' : isClogged ? '#ef4444' : `${a.accent}99`;
        ctx.lineWidth = isSelected ? 2.8 : 1.5;
        ctx.stroke();
        ctx.restore();

        // Draw our crisp generated 16-bit Isometric Building PNG!
        const img = imagesRef.current[a.sprite];
        const bob = isSelected ? Math.sin(t * 5) * 3 : 0;
        if (img && img.complete && img.naturalWidth > 0) {
          const targetH = id === 'si' ? 148 : 132;
          const scale = targetH / img.naturalHeight;
          const drawW = img.naturalWidth * scale;
          const drawH = targetH;
          ctx.save();
          if (a.workToRule || st.brownoutActive) {
            ctx.filter = a.workToRule ? 'saturate(0.4)' : 'brightness(0.75)';
          }
          ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2 - 12 + bob, drawW, drawH);
          ctx.restore();
        }

        // Physical Red Traffic-Jam Packet Queue outside clogged buildings!
        const jamCount = Math.min(10, Math.floor(a.backlog / 10));
        for (let j = 0; j < jamCount; j++) {
          const angle = Math.PI * 0.72 + j * 0.19;
          const jx = cx + Math.cos(angle) * 74;
          const jy = cy + 38 + Math.sin(angle) * 26;
          ctx.fillStyle = a.backlog > 60 ? '#ef4444' : '#f59e0b';
          ctx.fillRect(jx - 4, jy - 4, 8, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(jx - 2, jy - 2, 3, 3);
        }

        // Crisp 16-bit Agency Nameplate + Tech Tier Pill below building
        const plateW = 148;
        const plateH = 38;
        const px = cx - plateW / 2;
        const py = cy + 50;

        ctx.fillStyle = 'rgba(6, 10, 22, 0.92)';
        ctx.beginPath();
        ctx.roundRect(px, py, plateW, plateH, 6);
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#ffffff' : isClogged ? '#ef4444' : `${a.accent}88`;
        ctx.lineWidth = isSelected ? 2 : 1.2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(a.shortName, cx, py + 15);

        const tierLabel =
          a.workToRule
            ? '⚠ WORK-TO-RULE!'
            : a.techTier === 0
              ? 'COBOL / FAX'
              : a.techTier === 1
                ? 'CLOUD APIs'
                : a.techTier === 2
                  ? `AI ${a.aiAutonomy}%`
                  : `AGENTIC ${a.aiAutonomy}%`;
        ctx.fillStyle = a.workToRule
          ? '#ef4444'
          : a.techTier === 0
            ? '#94a3b8'
            : a.accent;
        ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
        ctx.fillText(`${tierLabel} · JAM ${Math.round(a.backlog)}%`, cx, py + 30);

        // Mini backlog bar along bottom of plate
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px + 6, py + plateH - 4, plateW - 12, 3);
        ctx.fillStyle = a.backlog > 65 ? '#ef4444' : a.backlog > 35 ? '#f59e0b' : '#10b981';
        ctx.fillRect(px + 6, py + plateH - 4, ((plateW - 12) * a.backlog) / 100, 3);

        // Suppress unused warning for TECH_TIER_NAMES
        void TECH_TIER_NAMES;
      }

      // 6. Unaligned SI Glitch Overlay if nearing danger (<40% Alignment & >70% SI)
      if (st.siProgress > 65 && st.siAlignment < 45) {
        ctx.fillStyle = `rgba(239, 68, 68, ${0.06 + Math.abs(Math.sin(t * 14)) * 0.1})`;
        ctx.fillRect(0, 0, w, h);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [stateRef]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) / rect.width;
    const my = (e.clientY - rect.top) / rect.height;

    let closest: AgencyId | null = null;
    let bestDist = 0.14;
    for (const id of AGENCY_ORDER) {
      const a = stateRef.current.agencies[id];
      const d = Math.hypot(mx - a.nx, my - a.ny);
      if (d < bestDist) {
        bestDist = d;
        closest = id;
      }
    }
    if (closest) onSelectAgency(closest);
  };

  return (
    <canvas
      ref={canvasRef}
      width={1024}
      height={640}
      onClick={handleClick}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        display: 'block',
        cursor: 'pointer',
      }}
    />
  );
}
