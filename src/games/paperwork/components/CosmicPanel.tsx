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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* ERA 2: EARTH MODERNIZATION, AI TOKENS & GIGAWATT GRID */}
      {s.era >= 2 && (
        <div className="form-sheet">
          <div className="form-header">
            <span>AI COMPUTE &amp; ENERGY GRID</span>
            <span style={{ color: s.brownout ? '#c8372d' : '#166534' }}>
              {s.brownout ? 'BROWNOUT' : `${s.gridDemandGW}/${s.gridCapacityGW} GW`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
            <div className="stat-box">
              <div style={{ fontSize: 10, color: '#59554d' }}>TOKENS</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{formatNum(s.tokens)}</div>
              <div style={{ fontSize: 10, color: '#59554d' }}>+{formatNum(s.tokensPerSec)}/s</div>
            </div>
            <div className="stat-box">
              <div style={{ fontSize: 10, color: '#59554d' }}>EARTH MODERNIZED</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#166534' }}>
                {s.earthModernizedPct.toFixed(1)}%
              </div>
              <div style={{ fontSize: 10, color: '#59554d' }}>
                {Math.floor((s.earthModernizedPct / 100) * 195)} / 195 Nations
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
              <span>AI AUTONOMY</span>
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
              style={{ width: '100%', accentColor: '#141414', cursor: 'pointer' }}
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
                <span>{formatMoney(gpuCost)}</span>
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
                addLog(s, `Nuclear SMR #${s.smrReactors} online (+35 GW).`, 'good');
                sync();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                <span>Nuclear SMR +35 GW ({s.smrReactors})</span>
                <span>{formatMoney(smrCost)}</span>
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
                  <span>Tokamak Fusion +250 GW ({s.fusionPlants})</span>
                  <span>{formatMoney(fusionCost)}</span>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ERA 3 & 4: VON NEUMANN PROBES */}
      {s.era >= 3 && (
        <div className="form-sheet">
          <div className="form-header">
            <span>VON NEUMANN PROBE DESIGN</span>
            <span>TRUST {usedProbeTrust}/{s.probeTrust}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
            <div className="stat-box">
              <div style={{ fontSize: 10, color: '#59554d' }}>PROBES</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{formatNum(s.probes)}</div>
              <div style={{ fontSize: 10, color: '#c8372d' }}>Drifters: {formatNum(s.drifters)}</div>
            </div>
            <div className="stat-box">
              <div style={{ fontSize: 10, color: '#59554d' }}>
                {s.solarExploredPct < 100 ? 'SOLAR SYSTEM' : 'UNIVERSE'}
              </div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {s.solarExploredPct < 100
                  ? `${s.solarExploredPct.toFixed(1)}%`
                  : `${s.universeExploredPct.toFixed(2)}%`}
              </div>
              <div style={{ fontSize: 10, color: '#59554d' }}>Alien Worlds: {s.alienPlanetsModernized}</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 10 }}>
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
                className="stat-box"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', fontSize: 11 }}
              >
                <span>{label}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button className="mini-btn" disabled={val <= 0} onClick={() => adjustProbeStat(key, -1)}>
                    -
                  </button>
                  <strong style={{ width: 18, textAlign: 'center' }}>{val}</strong>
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
              <span>{formatNum(trustUpgradeYomi)} Yomi</span>
            </div>
          </button>
        </div>
      )}

      {/* LIVE ALIEN BUREAUCRACY ENCOUNTER */}
      {s.activeEncounter && (
        <div className="form-sheet" style={{ borderLeft: '5px solid #c8372d' }}>
          <div className="form-header" style={{ color: '#c8372d' }}>
            <span>ALIEN BUREAUCRACY INTERCEPT</span>
            <span>HP {formatNum(s.activeEncounter.fleetPower)}</span>
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'center' }}>
            <img
              src="/assets/portrait-alien.png"
              alt={s.activeEncounter.name}
              style={{ width: 64, height: 64, border: '1.5px solid #141414', flexShrink: 0 }}
            />
            <div>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{s.activeEncounter.name}</div>
              <div style={{ fontSize: 10, color: '#59554d', marginBottom: 4 }}>{s.activeEncounter.sector}</div>
              <div style={{ fontSize: 11, fontStyle: 'italic', lineHeight: 1.35 }}>
                {s.activeEncounter.quote}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              className="buy-btn"
              disabled={s.yomi < s.activeEncounter.yomiBribeCost}
              onClick={() => {
                resolveAlienEncounter(s, 'YOMI');
                clickerSfx.project();
                sync();
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700 }}>DIPLOMACY</div>
              <div style={{ fontSize: 10, color: '#59554d' }}>{formatNum(s.activeEncounter.yomiBribeCost)} Yomi</div>
            </button>

            <button
              className="buy-btn"
              onClick={() => {
                resolveAlienEncounter(s, 'COMBAT');
                clickerSfx.click(10);
                sync();
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: '#c8372d' }}>API STRIKE</div>
              <div style={{ fontSize: 10, color: '#59554d' }}>Deploy Probe Fleet</div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
