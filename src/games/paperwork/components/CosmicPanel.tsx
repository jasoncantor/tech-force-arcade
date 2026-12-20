import { Globe, Rocket, Shield, Swords, Zap } from 'lucide-react';
import type { ClickerState } from '../game/engine';
import {
  addLog,
  formatMoney,
  formatNum,
  getCost,
  getUsedProbeTrust,
  resolveAlienEncounter,
} from '../game/engine';
import { clickerSfx } from '../game/sfx';

interface Props {
  s: ClickerState;
  sync: () => void;
}

export function CosmicPanel({ s, sync }: Props) {
  const gpuCost = getCost(3800, s.gpuClusters, 1.36);
  const smrCost = getCost(12000, s.smrReactors, 1.35);
  const fusionCost = getCost(65000, s.fusionPlants, 1.45);
  const trustUpgradeYomi = getCost(400, Math.max(0, s.probeTrust - 6), 1.55);

  const usedProbeTrust = getUsedProbeTrust(s);
  const freeProbeTrust = Math.max(0, s.probeTrust - usedProbeTrust);

  const adjustProbeStat = (
    key:
      | 'probeSpeed'
      | 'probeReplicate'
      | 'probeHazard'
      | 'probeFactories'
      | 'probeDiplomacy'
      | 'probeCombat',
    delta: 1 | -1
  ) => {
    if (delta === 1 && freeProbeTrust <= 0) return;
    if (delta === -1 && s[key] <= 0) return;
    s[key] += delta;
    clickerSfx.click(4);
    sync();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* ERA 2: EARTH MODERNIZATION, AI TOKENS & GIGAWATT GRID */}
      {s.era >= 2 && (
        <div className="pixel-panel" style={{ borderColor: s.brownout ? '#f87171' : '#38bdf8' }}>
          <div className="pixel-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#38bdf8' }}>
              <Zap size={13} /> AI COMPUTE &amp; EARTH GRID
            </span>
            <span style={{ color: s.brownout ? '#f87171' : '#34d399' }}>
              {s.brownout ? 'BROWNOUT!' : `${s.gridDemandGW}/${s.gridCapacityGW} GW`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <div className="stat-box">
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>TOKENS BANK</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#c084fc' }}>{formatNum(s.tokens)}</div>
              <div style={{ fontSize: 9.5, color: '#a855f7' }}>+{formatNum(s.tokensPerSec)}/s</div>
            </div>
            <div className="stat-box">
              <div style={{ fontSize: 9.5, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Globe size={10} /> EARTH MODERNIZED
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#34d399' }}>
                {s.earthModernizedPct.toFixed(1)}%
              </div>
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>
                {Math.floor((s.earthModernizedPct / 100) * 195)} / 195 Nations
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#e9d5ff' }}>
              <span>AI AUTONOMY SLIDER</span>
              <strong>{s.aiAutonomy}%</strong>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={s.aiAutonomy}
              onChange={(e) => {
                s.aiAutonomy = Number(e.target.value);
                sync();
              }}
              style={{ width: '100%', accentColor: '#c084fc', cursor: 'pointer' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              className="buy-btn"
              disabled={s.funds < gpuCost}
              onClick={() => {
                if (s.funds < gpuCost) return;
                s.funds -= gpuCost;
                s.gpuClusters += 1;
                clickerSfx.buy();
                sync();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                <span>H100 GPU Cluster ({s.gpuClusters})</span>
                <span style={{ color: '#c084fc' }}>{formatMoney(gpuCost)}</span>
              </div>
            </button>

            <button
              className="buy-btn"
              disabled={s.funds < smrCost}
              onClick={() => {
                if (s.funds < smrCost) return;
                s.funds -= smrCost;
                s.smrReactors += 1;
                s.gridCapacityGW += 35;
                clickerSfx.buy();
                addLog(s, `Nuclear SMR #${s.smrReactors} commissioned (+35 GW).`, 'good');
                sync();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                <span>Nuclear SMR (+35 GW) ({s.smrReactors})</span>
                <span style={{ color: '#fb923c' }}>{formatMoney(smrCost)}</span>
              </div>
            </button>

            {s.completedProjects.includes('tokamak-fusion') && (
              <button
                className="buy-btn"
                disabled={s.funds < fusionCost}
                onClick={() => {
                  if (s.funds < fusionCost) return;
                  s.funds -= fusionCost;
                  s.fusionPlants += 1;
                  s.gridCapacityGW += 250;
                  clickerSfx.buy();
                  sync();
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                  <span>Tokamak Fusion (+250 GW) ({s.fusionPlants})</span>
                  <span style={{ color: '#34d399' }}>{formatMoney(fusionCost)}</span>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ERA 3 & 4: VON NEUMANN TECH FORCE PROBES & ALIEN BUREAUCRACY */}
      {s.era >= 3 && (
        <div className="pixel-panel" style={{ borderColor: '#facc15' }}>
          <div className="pixel-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#facc15' }}>
              <Rocket size={13} /> VON NEUMANN PROBE DESIGN
            </span>
            <span style={{ color: '#38bdf8' }}>
              TRUST {usedProbeTrust}/{s.probeTrust}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <div className="stat-box">
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>ACTIVE PROBES</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#facc15' }}>{formatNum(s.probes)}</div>
              <div style={{ fontSize: 9, color: '#f87171' }}>Drifters: {formatNum(s.drifters)}</div>
            </div>
            <div className="stat-box">
              <div style={{ fontSize: 9.5, color: '#94a3b8' }}>
                {s.solarExploredPct < 100 ? 'SOLAR SYSTEM' : 'UNIVERSE (100B GALAXIES)'}
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#c084fc' }}>
                {s.solarExploredPct < 100
                  ? `${s.solarExploredPct.toFixed(1)}%`
                  : `${s.universeExploredPct.toFixed(2)}%`}
              </div>
              <div style={{ fontSize: 9, color: '#34d399' }}>
                Alien Worlds: {s.alienPlanetsModernized}
              </div>
            </div>
          </div>

          {/* 6-Stat Probe Architecture Allocation (True Paperclips Phase 3!) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 8 }}>
            {(
              [
                ['probeSpeed', 'Warp Speed', s.probeSpeed],
                ['probeReplicate', 'Self-Replication', s.probeReplicate],
                ['probeHazard', 'Hazard Shielding', s.probeHazard],
                ['probeFactories', 'Dyson Factories', s.probeFactories],
                ['probeDiplomacy', 'Alien Diplomacy', s.probeDiplomacy],
                ['probeCombat', 'Red-Tape Combat', s.probeCombat],
              ] as const
            ).map(([key, label, val]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#060a17',
                  padding: '4px 8px',
                  border: '1px solid #1e2d54',
                  fontSize: 11,
                }}
              >
                <span>{label}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button className="mini-btn" disabled={val <= 0} onClick={() => adjustProbeStat(key, -1)}>
                    -
                  </button>
                  <strong style={{ width: 18, textAlign: 'center', color: '#facc15' }}>{val}</strong>
                  <button
                    className="mini-btn"
                    disabled={freeProbeTrust <= 0}
                    onClick={() => adjustProbeStat(key, 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            className="buy-btn"
            disabled={s.yomi < trustUpgradeYomi || s.probeTrust >= s.probeMaxTrust}
            onClick={() => {
              if (s.yomi < trustUpgradeYomi || s.probeTrust >= s.probeMaxTrust) return;
              s.yomi -= trustUpgradeYomi;
              s.probeTrust += 1;
              clickerSfx.project();
              sync();
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700 }}>
              <span>+1 Probe Trust ({s.probeTrust}/{s.probeMaxTrust})</span>
              <span style={{ color: '#c084fc' }}>{formatNum(trustUpgradeYomi)} Yomi</span>
            </div>
          </button>
        </div>
      )}

      {/* LIVE ALIEN BUREAUCRACY ENCOUNTER CARD! */}
      {s.activeEncounter && (
        <div
          className="pixel-panel"
          style={{
            borderColor: '#f87171',
            background: 'linear-gradient(180deg, rgba(127,29,29,0.28), rgba(12,19,38,0.95))',
          }}
        >
          <div className="pixel-title" style={{ color: '#fca5a5' }}>
            <span>ALIEN BUREAUCRACY INTERCEPT!</span>
            <span>HP: {formatNum(s.activeEncounter.fleetPower)}</span>
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'center' }}>
            <img
              src="/assets/portrait-alien.png"
              alt={s.activeEncounter.name}
              style={{
                width: 68,
                height: 68,
                border: '2px solid #facc15',
                borderRadius: 4,
                imageRendering: 'pixelated',
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#fde047' }}>
                {s.activeEncounter.name}
              </div>
              <div style={{ fontSize: 9.5, color: '#38bdf8', marginBottom: 3 }}>
                {s.activeEncounter.sector}
              </div>
              <div style={{ fontSize: 10.5, color: '#e2e8f0', fontStyle: 'italic', lineHeight: 1.3 }}>
                {s.activeEncounter.quote}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              className="buy-btn"
              style={{ borderColor: '#38bdf8' }}
              disabled={s.yomi < s.activeEncounter.yomiBribeCost}
              onClick={() => {
                resolveAlienEncounter(s, 'YOMI');
                clickerSfx.project();
                sync();
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Shield size={12} /> DIPLOMACY
              </div>
              <div style={{ fontSize: 9.5, color: '#c084fc' }}>
                {formatNum(s.activeEncounter.yomiBribeCost)} Yomi
              </div>
            </button>

            <button
              className="buy-btn"
              style={{ borderColor: '#f87171' }}
              onClick={() => {
                resolveAlienEncounter(s, 'COMBAT');
                clickerSfx.click(10);
                sync();
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#f87171', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Swords size={12} /> API STRIKE
              </div>
              <div style={{ fontSize: 9.5, color: '#fca5a5' }}>Deploy Probe Fleet</div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
