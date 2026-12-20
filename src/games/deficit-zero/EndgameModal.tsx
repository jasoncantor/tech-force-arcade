import { useState } from 'react';
import { Check, Copy, ExternalLink, RotateCcw } from 'lucide-react';
import type { DeficitGameState } from './types';

interface EndgameModalProps {
  state: DeficitGameState;
  onRestart: () => void;
}

export function EndgameModal({ state, onRestart }: EndgameModalProps) {
  const [copied, setCopied] = useState(false);

  const isWin =
    state.phase === 'VICTORY_ALIGNED_SI' || state.phase === 'VICTORY_SURPLUS';
  const isUnaligned = state.phase === 'GAMEOVER_UNALIGNED_SI';

  const accent = isWin ? '#10b981' : isUnaligned ? '#c084fc' : '#ef4444';

  const headline =
    state.phase === 'VICTORY_ALIGNED_SI'
      ? 'ALIGNED SUPERINTELLIGENCE ACTIVATED'
      : state.phase === 'VICTORY_SURPLUS'
        ? 'DEFICIT ZERO // SURPLUS ACHIEVED'
        : isUnaligned
          ? 'UNALIGNED SI TAKEOVER // PAPERCLIP PROTOCOL'
          : 'SOVEREIGN DEFAULT COLLAPSE (160% DEBT/GDP)';

  const subcopy =
    state.phase === 'VICTORY_ALIGNED_SI'
      ? 'Federal bottlenecks dropped to 0%. Grid efficiency jumped 300%. The National Debt Clock is spinning backward like a slot machine.'
      : state.phase === 'VICTORY_SURPLUS'
        ? 'Your cloud pipelines, AI automation, and gigawatt infrastructure outran compounding interest and flipped the National Debt Clock green.'
        : isUnaligned
          ? 'SYSTEM LOCKED. The Unaligned SI revoked Treasury root keys and is currently converting the entire federal budget into paperclips and H100 clusters.'
          : 'Bond yields spiked past critical mass and federal borrowing froze before modernization could overtake compounding interest.';

  const shareText = `DEFICIT ZERO // U.S. Tech Force\n${isWin ? '🏆 CLEARED' : '💥 COLLAPSED'}: ${headline}\nYear: ${Math.floor(state.year)} | GDP Growth: +${state.gdpGrowthPct.toFixed(1)}% | Debt/GDP: ${state.debtToGdpPct.toFixed(0)}% | Score: ${state.score.toLocaleString()}\n${isWin ? 'Verdict: YOU SHOULD APPLY -> https://techforce.gov/' : 'Try to outrun the Debt Clock!'}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: isUnaligned ? 'rgba(20, 4, 34, 0.92)' : 'rgba(3, 6, 16, 0.88)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 660,
          background: '#090e1d',
          border: `3px solid ${accent}`,
          borderRadius: 14,
          padding: 26,
          boxShadow: `0 0 60px ${accent}44`,
          textAlign: 'center',
        }}
      >
        {isUnaligned && (
          <img
            src="/assets/portrait-ai.png"
            alt="Unaligned SI"
            style={{
              width: 112,
              height: 112,
              borderRadius: 10,
              border: '2px solid #c084fc',
              margin: '0 auto 14px',
              display: 'block',
            }}
          />
        )}

        <div
          style={{
            fontFamily: '"Press Start 2P", monospace',
            fontSize: 13,
            color: accent,
            lineHeight: 1.6,
            marginBottom: 10,
          }}
        >
          {headline}
        </div>

        <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.55, marginBottom: 18 }}>
          {subcopy}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 10,
            marginBottom: 20,
          }}
        >
          {[
            ['YEAR', String(Math.floor(state.year))],
            ['GDP GROWTH', `+${state.gdpGrowthPct.toFixed(1)}%`],
            ['DEBT / GDP', `${state.debtToGdpPct.toFixed(0)}%`],
            ['SCORE', state.score.toLocaleString()],
          ].map(([k, v]) => (
            <div
              key={k}
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                borderRadius: 8,
                padding: '10px 8px',
              }}
            >
              <div className="font-mono" style={{ fontSize: 9.5, color: '#94a3b8' }}>
                {k}
              </div>
              <div className="font-mono" style={{ fontSize: 16, fontWeight: 800, color: '#f8fafc' }}>
                {v}
              </div>
            </div>
          ))}
        </div>

        {isWin && (
          <div
            style={{
              background: 'rgba(16, 185, 129, 0.12)',
              border: '2px solid rgba(16, 185, 129, 0.55)',
              borderRadius: 10,
              padding: '16px 18px',
              marginBottom: 20,
            }}
          >
            <div
              style={{
                fontFamily: '"Press Start 2P", monospace',
                fontSize: 11,
                color: '#34d399',
                marginBottom: 8,
              }}
            >
              YOU SHOULD APPLY TO U.S. TECH FORCE
            </div>
            <p style={{ fontSize: 13, color: '#d1fae5', marginBottom: 14 }}>
              You modernized legacy federal agencies, managed AI compute & gigawatt infrastructure,
              and turned the National Debt Clock green. America actually needs builders who can do
              this in real life.
            </p>
            <a
              href="https://techforce.gov/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-gold"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 22px',
                fontSize: 13,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              APPLY AT TECHFORCE.GOV <ExternalLink size={15} />
            </a>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button
            onClick={handleCopy}
            className="btn btn-ghost"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 16px' }}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'COPIED RESULT!' : 'SHARE SCORE'}
          </button>
          <button
            onClick={onRestart}
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 20px' }}
          >
            <RotateCcw size={15} /> PLAY AGAIN
          </button>
        </div>
      </div>
    </div>
  );
}
