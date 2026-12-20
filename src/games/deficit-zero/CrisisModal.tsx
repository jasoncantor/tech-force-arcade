import type { CrisisModalData } from './types';

interface CrisisModalProps {
  crisis: CrisisModalData;
  onChoose: (index: number) => void;
}

export function CrisisModal({ crisis, onChoose }: CrisisModalProps) {
  const isAi = crisis.kind === 'HALLUCINATION';
  const accent = isAi ? '#c084fc' : '#facc15';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(3, 6, 16, 0.84)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 740,
          background: '#090e1d',
          border: `3px solid ${accent}`,
          borderRadius: 12,
          boxShadow: `0 0 50px ${accent}33`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: isAi ? 'rgba(192, 132, 252, 0.14)' : 'rgba(250, 204, 21, 0.14)',
            borderBottom: `2px solid ${accent}66`,
            padding: '12px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontFamily: '"Press Start 2P", monospace',
              fontSize: 11,
              color: accent,
              letterSpacing: '0.04em',
            }}
          >
            {crisis.title}
          </span>
          <span
            className="font-mono"
            style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}
          >
            DECISION REQUIRED
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '170px 1fr',
            gap: 18,
            padding: 20,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              border: `2px solid ${accent}88`,
              borderRadius: 8,
              overflow: 'hidden',
              background: '#050812',
            }}
          >
            <img
              src={crisis.portrait}
              alt={crisis.speaker}
              style={{ width: '100%', display: 'block', imageRendering: 'pixelated' }}
            />
            <div
              className="font-mono"
              style={{
                fontSize: 9.5,
                fontWeight: 800,
                textAlign: 'center',
                padding: '5px 4px',
                background: '#0f172a',
                color: accent,
              }}
            >
              {crisis.speaker}
            </div>
          </div>

          <div>
            <p
              style={{
                fontSize: 15,
                lineHeight: 1.55,
                color: '#f1f5f9',
                marginBottom: 16,
                background: 'rgba(15, 23, 42, 0.75)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                borderRadius: 8,
                padding: '12px 14px',
              }}
            >
              {crisis.dialogue}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {crisis.choices.map((c, idx) => (
                <button
                  key={idx}
                  onClick={() => onChoose(idx)}
                  style={{
                    textAlign: 'left',
                    padding: '11px 14px',
                    borderRadius: 8,
                    background: 'rgba(30, 41, 59, 0.72)',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    color: '#f8fafc',
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = accent;
                    e.currentTarget.style.background = 'rgba(30, 41, 59, 0.98)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(148, 163, 184, 0.3)';
                    e.currentTarget.style.background = 'rgba(30, 41, 59, 0.72)';
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 3 }}>
                    {c.label}
                  </div>
                  <div
                    className="font-mono"
                    style={{ fontSize: 11, color: accent, fontWeight: 700 }}
                  >
                    {c.sublabel}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
