import { useState } from 'react';
import { Atom, Brain, Cpu, TrendingUp } from 'lucide-react';
import type { ClickerState, GameStrategy, RiskMode } from '../game/engine';
import {
  addLog,
  formatMoney,
  formatNum,
  getCost,
  getPortfolioValue,
  getQuantumChipPhases,
  runQuantumCompute,
  runStrategyTournament,
} from '../game/engine';
import { clickerSfx } from '../game/sfx';

interface Props {
  s: ClickerState;
  sync: () => void;
}

const STRAT_LABELS: Record<GameStrategy, string> = {
  RANDOM: 'RANDOM',
  ALWAYS_COOP: 'BIPARTISAN COOP',
  ALWAYS_DEFECT: 'FILIBUSTER DEFECT',
  TIT_FOR_TAT: 'TIT-FOR-TAT',
  GRIM_TRIGGER: 'GRIM TRIGGER',
  NASH_OPTIMAL: 'NASH-OPTIMAL',
};

export function SubGamesPanel({ s, sync }: Props) {
  const [lastQuantum, setLastQuantum] = useState<number | null>(null);
  const freeTrust = Math.max(0, s.trust - (s.processors + s.memory));
  const opsPct = Math.min(100, (s.ops / Math.max(1, s.maxOps)) * 100);
  const algoUpgradeCost = getCost(350, s.investLevel - 1, 1.9);
  const chipCost = getCost(900, Math.max(0, s.quantumChips - 2), 1.85);
  const chipPhases = s.quantumUnlocked ? getQuantumChipPhases(s) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* COMPUTE ARCHITECTURE: PROCESSORS VS MEMORY (THE PAPERCLIPS DILEMMA!) */}
      <div className="pixel-panel">
        <div className="pixel-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Cpu size={13} color="#38bdf8" /> COMPUTE &amp; TRUST
          </span>
          <span style={{ color: freeTrust > 0 ? '#facc15' : '#64748b' }}>
            TRUST: {s.trust} ({freeTrust} FREE)
          </span>
        </div>

        <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 8 }}>
          Next +1 Congressional Trust at{' '}
          <strong style={{ color: '#e2e8f0' }}>{formatNum(s.nextTrustAt)}</strong> forms
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
          <div className="stat-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>PROCESSORS</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#38bdf8' }}>{s.processors}</div>
            </div>
            <button
              className="mini-btn"
              disabled={freeTrust <= 0}
              onClick={() => {
                if (freeTrust <= 0) return;
                s.processors += 1;
                clickerSfx.buy();
                sync();
              }}
            >
              +1
            </button>
          </div>

          <div className="stat-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>MEMORY</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#c084fc' }}>{s.memory}</div>
            </div>
            <button
              className="mini-btn"
              disabled={freeTrust <= 0}
              onClick={() => {
                if (freeTrust <= 0) return;
                s.memory += 1;
                clickerSfx.buy();
                sync();
              }}
            >
              +1
            </button>
          </div>
        </div>

        {/* Ops & Max Ops Bar */}
        <div style={{ marginBottom: s.innovationUnlocked ? 8 : 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, marginBottom: 4 }}>
            <span style={{ color: '#93c5fd', fontWeight: 700 }}>OPERATIONS (OPS)</span>
            <span>
              <strong>{formatNum(s.ops)}</strong> / {formatNum(s.maxOps)}
            </span>
          </div>
          <div style={{ height: 8, background: '#070b17', border: '1px solid #2a3a66', borderRadius: 2 }}>
            <div
              style={{
                width: `${opsPct}%`,
                height: '100%',
                background: opsPct >= 99.5 ? '#facc15' : '#38bdf8',
              }}
            />
          </div>
        </div>

        {/* Innovation (Creativity) — generates when Ops hits Max Memory! */}
        {s.innovationUnlocked && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#060b18',
              border: '1px solid #3b2d68',
              padding: '6px 9px',
              borderRadius: 3,
              fontSize: 11,
            }}
          >
            <span style={{ color: '#c084fc', fontWeight: 700 }}>
              INNOVATION {opsPct >= 99.5 ? '(GENERATING!)' : '(FILL OPS TO EARN)'}
            </span>
            <strong style={{ color: '#facc15' }}>{Math.floor(s.innovation)}</strong>
          </div>
        )}
      </div>

      {/* QUANTUM PHOTONIC COMPUTING (ACTIVE PHASE-TIMING MINI-GAME!) */}
      {s.quantumUnlocked && (
        <div className="pixel-panel" style={{ borderColor: '#38bdf8' }}>
          <div className="pixel-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#38bdf8' }}>
              <Atom size={13} /> QUANTUM COMPUTING
            </span>
            <span style={{ color: '#facc15' }}>{s.quantumChips}/10 CHIPS</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(10, 1fr)',
              gap: 4,
              marginBottom: 8,
            }}
          >
            {Array.from({ length: 10 }, (_, idx) => {
              const active = idx < s.quantumChips;
              const phase = active ? chipPhases[idx] : 0;
              const opacity = active ? Math.max(0.15, Math.abs(phase)) : 0.1;
              const bg = !active
                ? '#1e293b'
                : phase >= 0
                  ? `rgba(52, 211, 153, ${opacity})`
                  : `rgba(248, 113, 113, ${opacity})`;
              return (
                <div
                  key={idx}
                  style={{
                    height: 22,
                    borderRadius: 2,
                    border: `1px solid ${active ? '#60a5fa' : '#1e293b'}`,
                    background: bg,
                  }}
                />
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              className="mini-btn"
              style={{ flex: 1, borderColor: '#34d399', color: '#34d399', padding: '6px 8px' }}
              onClick={() => {
                const delta = runQuantumCompute(s);
                setLastQuantum(delta);
                clickerSfx.quantum(delta >= 0);
                sync();
              }}
            >
              COMPUTE {lastQuantum !== null ? `(${lastQuantum >= 0 ? '+' : ''}${lastQuantum})` : ''}
            </button>

            <button
              className="mini-btn"
              disabled={s.quantumChips >= 10 || s.funds < chipCost}
              onClick={() => {
                if (s.quantumChips >= 10 || s.funds < chipCost) return;
                s.funds -= chipCost;
                s.quantumChips += 1;
                clickerSfx.buy();
                sync();
              }}
            >
              +CHIP ({formatMoney(chipCost)})
            </button>
          </div>
          <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 5 }}>
            Click COMPUTE when chips glow bright green to harvest Ops bursts past Max Memory!
          </div>
        </div>
      )}

      {/* SUB-GAME 1: TREASURY INVESTMENT ENGINE */}
      {s.investUnlocked && (
        <div className="pixel-panel" style={{ borderColor: '#10b981' }}>
          <div className="pixel-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#34d399' }}>
              <TrendingUp size={13} /> TREASURY INVEST ENGINE
            </span>
            <span style={{ color: '#facc15' }}>LVL {s.investLevel}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <div className="stat-box">
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>CASH IN DESK</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#34d399' }}>{formatMoney(s.investCash)}</div>
            </div>
            <div className="stat-box">
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>STOCKS VALUE</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#38bdf8' }}>
                {formatMoney(getPortfolioValue(s))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            <button
              className="mini-btn"
              style={{ flex: 1 }}
              disabled={s.funds < 50}
              onClick={() => {
                const amt = Math.floor(s.funds * 0.5);
                if (amt <= 0) return;
                s.funds -= amt;
                s.investCash += amt;
                clickerSfx.buy();
                sync();
              }}
            >
              DEPOSIT 50%
            </button>
            <button
              className="mini-btn"
              style={{ flex: 1 }}
              disabled={s.investCash <= 0 && getPortfolioValue(s) <= 0}
              onClick={() => {
                const total = s.investCash + getPortfolioValue(s);
                s.funds += total;
                s.investCash = 0;
                s.stocks.forEach((st) => (st.shares = 0));
                clickerSfx.project();
                addLog(s, `Withdrew ${formatMoney(total)} from Treasury Investment Desk.`, 'good');
                sync();
              }}
            >
              WITHDRAW ALL
            </button>
          </div>

          {/* Risk Profile Selector */}
          <div style={{ display: 'flex', gap: 5, marginBottom: 8 }}>
            {(['LOW', 'MED', 'HIGH'] as RiskMode[]).map((rm) => (
              <button
                key={rm}
                className="mini-btn"
                style={{
                  flex: 1,
                  borderColor: s.investRisk === rm ? '#facc15' : '#2b3c68',
                  color: s.investRisk === rm ? '#facc15' : '#94a3b8',
                }}
                onClick={() => {
                  s.investRisk = rm;
                  sync();
                }}
              >
                {rm} RISK
              </button>
            ))}
          </div>

          {/* Live Ticker Table */}
          <div style={{ background: '#050914', border: '1px solid #1e2d54', padding: 6, marginBottom: 8, fontSize: 10.5 }}>
            {s.stocks.map((st) => (
              <div
                key={st.symbol}
                style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 2px' }}
              >
                <span style={{ fontWeight: 800, color: '#e2e8f0' }}>{st.symbol}</span>
                <span>${st.price.toFixed(1)}</span>
                <span style={{ color: st.delta >= 0 ? '#34d399' : '#f87171', width: 48, textAlign: 'right' }}>
                  {st.delta >= 0 ? '+' : ''}
                  {st.delta}%
                </span>
                <span style={{ color: '#94a3b8', width: 42, textAlign: 'right' }}>x{st.shares}</span>
              </div>
            ))}
          </div>

          <button
            className="buy-btn"
            disabled={s.yomi < algoUpgradeCost}
            onClick={() => {
              if (s.yomi < algoUpgradeCost) return;
              s.yomi -= algoUpgradeCost;
              s.investLevel += 1;
              clickerSfx.project();
              addLog(s, `Treasury Algo Engine upgraded to Level ${s.investLevel}!`, 'good');
              sync();
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700 }}>
              <span>Upgrade Algo Edge (Lvl {s.investLevel + 1})</span>
              <span style={{ color: '#c084fc' }}>{formatNum(algoUpgradeCost)} Yomi</span>
            </div>
          </button>
        </div>
      )}

      {/* SUB-GAME 2: STRATEGIC MODELING (PRISONER'S DILEMMA -> YOMI) */}
      {s.strategyUnlocked && (
        <div className="pixel-panel" style={{ borderColor: '#c084fc' }}>
          <div className="pixel-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#c084fc' }}>
              <Brain size={13} /> STRATEGIC MODELING
            </span>
            <span style={{ color: '#facc15' }}>YOMI: {formatNum(s.yomi)}</span>
          </div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 8, alignItems: 'center' }}>
            <select
              value={s.selectedStrategy}
              onChange={(e) => {
                s.selectedStrategy = e.target.value as GameStrategy;
                sync();
              }}
              style={{
                flex: 1,
                background: '#060a17',
                color: '#f8fafc',
                border: '2px solid #334c82',
                padding: '5px 6px',
                fontFamily: 'JetBrains Mono',
                fontSize: 11,
              }}
            >
              {s.unlockedStrategies.map((st) => (
                <option key={st} value={st}>
                  {STRAT_LABELS[st]}
                </option>
              ))}
            </select>

            <button
              className="mini-btn"
              disabled={!s.autoTournament && s.ops < 600}
              onClick={() => {
                runStrategyTournament(s);
                clickerSfx.project();
                sync();
              }}
            >
              {s.autoTournament ? 'AUTO ON' : 'RUN (600 OPS)'}
            </button>
          </div>

          {s.lastTournament ? (
            <div style={{ fontSize: 10.5 }}>
              {/* 2x2 Payoff Matrix */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 4,
                  background: '#050914',
                  padding: 6,
                  border: '1px solid #2a3a66',
                  marginBottom: 6,
                  textAlign: 'center',
                }}
              >
                <div>COOP/COOP: <strong style={{ color: '#34d399' }}>{s.lastTournament.payoffCC}</strong></div>
                <div>COOP/DEF: <strong style={{ color: '#f87171' }}>{s.lastTournament.payoffCD}</strong></div>
                <div>DEF/COOP: <strong style={{ color: '#facc15' }}>{s.lastTournament.payoffDC}</strong></div>
                <div>DEF/DEF: <strong style={{ color: '#94a3b8' }}>{s.lastTournament.payoffDD}</strong></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#e9d5ff' }}>
                <span>Winner: <strong>{STRAT_LABELS[s.lastTournament.winner]}</strong></span>
                <span style={{ color: '#facc15', fontWeight: 800 }}>+{s.lastTournament.yomiWon} Yomi</span>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
              Pick a game-theory strategy &amp; run a Prisoner&apos;s Dilemma tournament to generate Yomi.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
