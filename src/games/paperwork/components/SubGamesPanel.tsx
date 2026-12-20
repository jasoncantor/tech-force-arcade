import { useState } from 'react';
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* COMPUTE ARCHITECTURE: PROCESSORS VS MEMORY */}
      <div className="form-sheet">
        <div className="form-header">
          <span>COMPUTE &amp; TRUST</span>
          <span style={{ color: freeTrust > 0 ? '#c8372d' : '#59554d' }}>
            TRUST {s.trust} ({freeTrust} FREE)
          </span>
        </div>

        <div style={{ fontSize: 11, color: '#59554d', marginBottom: 10 }}>
          Next +1 Trust at <strong style={{ color: '#141414' }}>{formatNum(s.nextTrustAt)}</strong> forms
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          <div className="stat-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 10, color: '#59554d' }}>PROCESSORS</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#141414' }}>{s.processors}</div>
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
              <div style={{ fontSize: 10, color: '#59554d' }}>MEMORY</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#141414' }}>{s.memory}</div>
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

        <div style={{ marginBottom: s.innovationUnlocked ? 10 : 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 5 }}>
            <span style={{ fontWeight: 700 }}>OPERATIONS (OPS)</span>
            <span>
              <strong>{formatNum(s.ops)}</strong> / {formatNum(s.maxOps)}
            </span>
          </div>
          <div className="ledger-bar">
            <div
              className="ledger-bar-fill"
              style={{ width: `${opsPct}%`, background: opsPct >= 99.5 ? '#c8372d' : '#141414' }}
            />
          </div>
        </div>

        {s.innovationUnlocked && (
          <div
            className="stat-box"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}
          >
            <span style={{ fontWeight: 700 }}>
              INNOVATION{' '}
              <span style={{ fontWeight: 400, color: '#59554d' }}>
                {opsPct >= 99.5 ? '(ACTIVE)' : '(FILL OPS)'}
              </span>
            </span>
            <strong style={{ color: '#c8372d' }}>{Math.floor(s.innovation)}</strong>
          </div>
        )}
      </div>

      {/* QUANTUM PHOTONIC COMPUTING */}
      {s.quantumUnlocked && (
        <div className="form-sheet">
          <div className="form-header">
            <span>QUANTUM COMPUTING</span>
            <span>{s.quantumChips}/10 CHIPS</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4, marginBottom: 10 }}>
            {Array.from({ length: 10 }, (_, idx) => {
              const active = idx < s.quantumChips;
              const phase = active ? chipPhases[idx] : 0;
              const opacity = active ? Math.max(0.12, Math.abs(phase)) : 0.08;
              const bg = !active
                ? '#eae5da'
                : phase >= 0
                  ? `rgba(22, 101, 52, ${opacity})`
                  : `rgba(200, 55, 45, ${opacity})`;
              return (
                <div
                  key={idx}
                  style={{
                    height: 20,
                    border: '1px solid #141414',
                    background: bg,
                  }}
                />
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="mini-btn"
              style={{ flex: 1 }}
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
          <div style={{ fontSize: 10, color: '#59554d', marginTop: 6 }}>
            Click COMPUTE when chips turn dark green to burst Ops past Max Memory.
          </div>
        </div>
      )}

      {/* SUB-GAME 1: TREASURY INVESTMENT ENGINE */}
      {s.investUnlocked && (
        <div className="form-sheet">
          <div className="form-header">
            <span>TREASURY INVESTMENT DESK</span>
            <span>LVL {s.investLevel}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <div className="stat-box">
              <div style={{ fontSize: 10, color: '#59554d' }}>CASH</div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{formatMoney(s.investCash)}</div>
            </div>
            <div className="stat-box">
              <div style={{ fontSize: 10, color: '#59554d' }}>PORTFOLIO</div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{formatMoney(getPortfolioValue(s))}</div>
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

          <div style={{ display: 'flex', gap: 5, marginBottom: 8 }}>
            {(['LOW', 'MED', 'HIGH'] as RiskMode[]).map((rm) => (
              <button
                key={rm}
                className="mini-btn"
                style={{
                  flex: 1,
                  background: s.investRisk === rm ? '#141414' : '#faf8f3',
                  color: s.investRisk === rm ? '#faf8f3' : '#141414',
                }}
                onClick={() => {
                  s.investRisk = rm;
                  sync();
                }}
              >
                {rm}
              </button>
            ))}
          </div>

          <div className="stat-box" style={{ marginBottom: 8, fontSize: 11 }}>
            {s.stocks.map((st) => (
              <div key={st.symbol} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                <strong>{st.symbol}</strong>
                <span>${st.price.toFixed(1)}</span>
                <span style={{ color: st.delta >= 0 ? '#166534' : '#c8372d', width: 48, textAlign: 'right' }}>
                  {st.delta >= 0 ? '+' : ''}
                  {st.delta}%
                </span>
                <span style={{ color: '#59554d', width: 40, textAlign: 'right' }}>x{st.shares}</span>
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
              addLog(s, `Treasury Algo Engine upgraded to Level ${s.investLevel}.`, 'good');
              sync();
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700 }}>
              <span>Upgrade Algo Edge (Lvl {s.investLevel + 1})</span>
              <span>{formatNum(algoUpgradeCost)} Yomi</span>
            </div>
          </button>
        </div>
      )}

      {/* SUB-GAME 2: STRATEGIC MODELING (PRISONER'S DILEMMA -> YOMI) */}
      {s.strategyUnlocked && (
        <div className="form-sheet">
          <div className="form-header">
            <span>STRATEGIC MODELING</span>
            <span style={{ color: '#c8372d' }}>YOMI {formatNum(s.yomi)}</span>
          </div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            <select
              value={s.selectedStrategy}
              onChange={(e) => {
                s.selectedStrategy = e.target.value as GameStrategy;
                sync();
              }}
              style={{
                flex: 1,
                background: '#faf8f3',
                color: '#141414',
                border: '1.5px solid #141414',
                padding: '5px 6px',
                fontFamily: 'IBM Plex Mono',
                fontSize: 11,
                fontWeight: 600,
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
              {s.autoTournament ? 'AUTO' : 'RUN (600)'}
            </button>
          </div>

          {s.lastTournament ? (
            <div style={{ fontSize: 11 }}>
              <div
                className="stat-box"
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginBottom: 6, textAlign: 'center' }}
              >
                <div>C/C: <strong>{s.lastTournament.payoffCC}</strong></div>
                <div>C/D: <strong>{s.lastTournament.payoffCD}</strong></div>
                <div>D/C: <strong>{s.lastTournament.payoffDC}</strong></div>
                <div>D/D: <strong>{s.lastTournament.payoffDD}</strong></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Winner: <strong>{STRAT_LABELS[s.lastTournament.winner]}</strong></span>
                <strong style={{ color: '#166534' }}>+{s.lastTournament.yomiWon} Yomi</strong>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: '#59554d' }}>
              Select a Prisoner&apos;s Dilemma strategy and run a tournament to generate Yomi.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
