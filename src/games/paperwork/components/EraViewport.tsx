import { useEffect, useRef } from 'react';
import type { ClickerState } from '../game/engine';
import { formatNum, getFormsPerSec } from '../game/engine';

interface Props {
  stateRef: React.MutableRefObject<ClickerState>;
}

const ERA_INFO: Record<number, { code: string; title: string; subtitle: string; bg: string }> = {
  1: {
    code: 'ERA I',
    title: 'WASHINGTON D.C. MAINFRAME',
    subtitle: 'Modernizing 1974 COBOL, fax machines & triplicate paperwork',
    bg: '/assets/stage-dc.png',
  },
  2: {
    code: 'ERA II',
    title: 'PLANET EARTH & DEFICIT ZERO',
    subtitle: 'AI compute, gigawatt fusion grid & 195-nation modernization',
    bg: '/assets/stage-earth.png',
  },
  3: {
    code: 'ERA III',
    title: 'SOLAR SYSTEM & ALIEN BUREAUCRACIES',
    subtitle: 'Self-replicating probes vs. galactic permit fleets',
    bg: '/assets/stage-solar.png',
  },
  4: {
    code: 'ERA IV',
    title: 'UNIVERSAL SINGULARITY',
    subtitle: '100 billion galaxies connected via zero-latency APIs',
    bg: '/assets/stage-galaxy.png',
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

    const particles = Array.from({ length: 36 }, (_, i) => ({
      x: Math.random() * 960,
      y: 22 + Math.random() * 116,
      vx: 35 + (i % 7) * 16,
      vy: (Math.random() - 0.5) * 14,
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

          const bg = imgsRef.current[s.era];
          if (bg && bg.complete && bg.naturalWidth > 0) {
            ctx.drawImage(bg, 0, 0, W, H);
            ctx.fillStyle = 'rgba(14, 14, 14, 0.22)';
            ctx.fillRect(0, 0, W, H);
          } else {
            ctx.fillStyle = '#141414';
            ctx.fillRect(0, 0, W, H);
          }

          const fps = getFormsPerSec(s);
          const speedMult =
            s.era === 1
              ? Math.min(3.5, 0.7 + Math.log10(Math.max(1, fps + 1)))
              : s.era === 2
                ? 1.8
                : 1.4 + s.probeSpeed * 0.25;

          const activeCount =
            s.era === 1
              ? Math.min(36, 5 + Math.floor(Math.log10(Math.max(1, s.totalForms + 1)) * 5))
              : s.era === 2
                ? 24
                : Math.min(36, 10 + Math.floor(Math.log10(Math.max(1, s.probes + 1)) * 6));

          for (let i = 0; i < activeCount; i++) {
            const p = particles[i];
            p.x += p.vx * speedMult * dt;
            p.y += p.vy * dt;
            if (p.x > W + 10) p.x = -10;
            if (p.y < 18 || p.y > H - 18) p.vy *= -1;

            const isEnemy = s.era >= 3 && p.kind === 'enemy' && (s.drifters > 5 || s.activeEncounter !== null);
            ctx.fillStyle = isEnemy ? '#c8372d' : '#faf8f3';
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size + 2, p.size);
          }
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
    <div className="form-sheet" style={{ padding: 0, marginBottom: 14 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '7px 12px',
          borderBottom: '1.5px solid #141414',
          background: '#eae5da',
          fontSize: 11,
          fontWeight: 700,
        }}
      >
        <span>
          <span style={{ color: '#c8372d' }}>{info.code}</span> · {info.title}
        </span>
        <span>
          {s.era === 1 && `BACKLOG ${formatNum(s.backlogCleared)} · DEMAND ${s.demandPct}%`}
          {s.era === 2 && `EARTH ${s.earthModernizedPct.toFixed(1)}% · DEBT $${s.debtTrillions.toFixed(2)}T`}
          {s.era === 3 && `SOLAR ${s.solarExploredPct.toFixed(1)}% · PROBES ${formatNum(s.probes)}`}
          {s.era === 4 && `UNIVERSE ${s.universeExploredPct.toFixed(2)}% · WORLDS ${s.alienPlanetsModernized}`}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={960}
        height={146}
        style={{
          width: '100%',
          height: 146,
          display: 'block',
          objectFit: 'cover',
          imageRendering: 'pixelated',
        }}
      />
    </div>
  );
}
