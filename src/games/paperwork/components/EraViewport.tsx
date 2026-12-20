import { useEffect, useRef } from 'react';
import type { ClickerState } from '../game/engine';
import { formatNum, getFormsPerSec } from '../game/engine';

interface Props {
  stateRef: React.MutableRefObject<ClickerState>;
}

const ERA_INFO: Record<number, { title: string; subtitle: string; bg: string; badge: string }> = {
  1: {
    title: 'ERA I // WASHINGTON D.C. MAINFRAME',
    subtitle: 'Modernizing 1970s COBOL, Fax Machines & Triplicate Paperwork',
    bg: '/assets/stage-dc.png',
    badge: 'FEDERAL HQ',
  },
  2: {
    title: 'ERA II // PLANET EARTH & DEFICIT ZERO',
    subtitle: 'AI Compute, Gigawatt Fusion Grid & 195-Nation Digital Modernization',
    bg: '/assets/stage-earth.png',
    badge: 'GLOBAL GRID',
  },
  3: {
    title: 'ERA III // SOLAR SYSTEM & ALIEN BUREAUCRACIES',
    subtitle: 'Self-Replicating Tech Force Probes vs. Galactic Permit Fleets',
    bg: '/assets/stage-solar.png',
    badge: 'SOL SECTOR',
  },
  4: {
    title: 'ERA IV // UNIVERSAL SINGULARITY',
    subtitle: '100 Billion Galaxies Connected via Zero-Latency Tech Force APIs',
    bg: '/assets/stage-galaxy.png',
    badge: 'COSMOS',
  },
};

export function EraViewport({ stateRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgsRef = useRef<Record<number, HTMLImageElement>>({});

  useEffect(() => {
    [1, 2, 3, 4].forEach((era) => {
      const img = new Image();
      img.src = ERA_INFO[era].bg;
      imgsRef.current[era] = img;
    });

    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * 960,
      y: 25 + Math.random() * 140,
      vx: 35 + (i % 7) * 18,
      vy: (Math.random() - 0.5) * 16,
      size: i % 3 === 0 ? 4 : 3,
      kind: i % 5 === 0 ? 'enemy' : 'ally',
    }));

    let rafId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const s = stateRef.current;
          const W = canvas.width;
          const H = canvas.height;
          ctx.imageSmoothingEnabled = false;

          // Draw generated 16-bit pixel-art era backdrop
          const bg = imgsRef.current[s.era];
          if (bg && bg.complete && bg.naturalWidth > 0) {
            ctx.drawImage(bg, 0, 0, W, H);
            ctx.fillStyle = 'rgba(4, 8, 22, 0.36)';
            ctx.fillRect(0, 0, W, H);
          } else {
            ctx.fillStyle = '#070c1c';
            ctx.fillRect(0, 0, W, H);
          }

          // Live animated pixel-art entities matching current era!
          const fps = getFormsPerSec(s);
          const speedMult =
            s.era === 1
              ? Math.min(3.5, 0.7 + Math.log10(Math.max(1, fps + 1)))
              : s.era === 2
                ? 1.8
                : 1.4 + s.probeSpeed * 0.25;

          const activeCount =
            s.era === 1
              ? Math.min(42, 6 + Math.floor(Math.log10(Math.max(1, s.totalForms + 1)) * 6))
              : s.era === 2
                ? 28
                : Math.min(42, 12 + Math.floor(Math.log10(Math.max(1, s.probes + 1)) * 7));

          for (let i = 0; i < activeCount; i++) {
            const p = particles[i];
            p.x += p.vx * speedMult * dt;
            p.y += p.vy * dt;
            if (p.x > W + 10) p.x = -10;
            if (p.y < 24 || p.y > H - 26) p.vy *= -1;

            if (s.era === 1) {
              // Crisp pixel data packets flying COBOL -> Cloud
              ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#facc15';
              ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size + 3, p.size);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(Math.floor(p.x + p.size + 1), Math.floor(p.y), 2, p.size);
            } else if (s.era === 2) {
              // Global orbital data nodes & emerald surplus beams
              ctx.fillStyle = s.brownout ? '#f87171' : '#34d399';
              ctx.fillRect(Math.floor(p.x), Math.floor(p.y), 5, 3);
              ctx.fillStyle = 'rgba(56,189,248,0.45)';
              ctx.fillRect(Math.floor(p.x - 10), Math.floor(p.y + 1), 10, 1);
            } else {
              // Era 3 & 4: Golden Von Neumann Probes vs Red Paperwork Drifters!
              const isDrifter = p.kind === 'enemy' && (s.drifters > 5 || s.activeEncounter !== null);
              ctx.fillStyle = isDrifter ? '#f87171' : '#facc15';
              ctx.fillRect(Math.floor(p.x), Math.floor(p.y), isDrifter ? 6 : 5, isDrifter ? 5 : 3);
              ctx.fillStyle = isDrifter ? '#fca5a5' : '#38bdf8';
              ctx.fillRect(Math.floor(p.x - 7), Math.floor(p.y + 1), 7, 1);

              // Laser fire during Alien Encounters
              if (s.activeEncounter && i % 6 === 0) {
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(p.x + 5, p.y + 1);
                ctx.lineTo(p.x + 42, p.y + (Math.sin(now * 0.01 + i) * 14));
                ctx.stroke();
              }
            }
          }

          // Bottom gradient caption bar
          const grad = ctx.createLinearGradient(0, H - 46, 0, H);
          grad.addColorStop(0, 'rgba(5, 8, 20, 0)');
          grad.addColorStop(1, 'rgba(5, 8, 20, 0.92)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, H - 46, W, 46);
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [stateRef]);

  const s = stateRef.current;
  const info = ERA_INFO[s.era];

  return (
    <div
      className="pixel-panel"
      style={{
        padding: 0,
        overflow: 'hidden',
        position: 'relative',
        marginBottom: 12,
        borderColor: s.era === 4 ? '#c084fc' : s.era === 3 ? '#facc15' : '#38bdf8',
      }}
    >
      <canvas
        ref={canvasRef}
        width={960}
        height={176}
        style={{
          width: '100%',
          height: 168,
          display: 'block',
          objectFit: 'cover',
          imageRendering: 'pixelated',
        }}
      />
      <div className="crt-scanlines" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />

      {/* Era HUD Overlay */}
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: 10,
          right: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <span
          className="font-pixel"
          style={{
            fontSize: 8.5,
            background: 'rgba(5, 8, 20, 0.85)',
            border: '2px solid #38bdf8',
            color: '#facc15',
            padding: '4px 8px',
          }}
        >
          {info.title}
        </span>

        <span
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            background: 'rgba(5, 8, 20, 0.85)',
            border: '2px solid #334c82',
            color: '#34d399',
            padding: '3px 9px',
          }}
        >
          {s.era === 1 && `BACKLOG: ${formatNum(s.backlogCleared)} · DEMAND: ${s.demandPct}%`}
          {s.era === 2 && `EARTH MODERNIZED: ${s.earthModernizedPct.toFixed(1)}% · DEBT: $${s.debtTrillions.toFixed(2)}T`}
          {s.era === 3 && `SOLAR: ${s.solarExploredPct.toFixed(1)}% · PROBES: ${formatNum(s.probes)}`}
          {s.era === 4 && `UNIVERSE MODERNIZED: ${s.universeExploredPct.toFixed(2)}% · PLANETS: ${s.alienPlanetsModernized}`}
        </span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 7,
          left: 12,
          right: 12,
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 11,
          color: '#cbd5e1',
          pointerEvents: 'none',
          textShadow: '0 2px 2px #000',
        }}
      >
        <span>{info.subtitle}</span>
        {s.prestigeCount > 0 && (
          <span style={{ color: '#facc15', fontWeight: 800 }}>
            NG+{s.prestigeCount} ({s.prestigeMult.toFixed(2)}x)
          </span>
        )}
      </div>
    </div>
  );
}
