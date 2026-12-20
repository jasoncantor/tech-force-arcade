import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  ExternalLink,
  FastForward,
  Flame,
  Pause,
  Play,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { CrisisModal } from './CrisisModal';
import {
  DEREG_COSTS,
  ERA_CONFIG,
  TECH_TIER_NAMES,
  TECH_UPGRADE_COSTS,
} from './data';
import {
  boostMorale,
  buildBridge,
  buildInterconnect,
  buildSmr,
  createDeficitState,
  deregulateAgency,
  fundFusion,
  getEnergyDiscount,
  resolveCrisis,
  setAgencyAutonomy,
  stepDeficitGame,
  toggleAlignmentTax,
  toggleYoloMode,
  upgradeAgencyTech,
} from './engine';
import { EndgameModal } from './EndgameModal';
import { MapCanvas } from './MapCanvas';
import type { AgencyId, DeficitGameState, StartingEra } from './types';

function formatDebtClock(trillions: number): string {
  const dollars = Math.max(0, Math.round(trillions * 1_000_000_000_000));
  return '$' + dollars.toLocaleString('en-US');
}

export function App() {
  const stateRef = useRef<DeficitGameState>(createDeficitState('MODERN', false));
  const [, setTick] = useState(0);
  const [era, setEra] = useState<StartingEra>('MODERN');
  const [rightTab, setRightTab] = useState<'AGENCY' | 'GRID' | 'SI'>('AGENCY');

  // 60fps simulation loop + 12fps React HUD sync (keeps Canvas butter-smooth and LED clock ticking!)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      stepDeficitGame(stateRef.current, dt);

      uiAccum += dt;
      if (uiAccum >= 0.08) {
        uiAccum = 0;
        setTick((n) => (n + 1) % 100000);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const st = stateRef.current;
  const forceRefresh = () => setTick((n) => (n + 1) % 100000);

  const handleStart = () => {
    stateRef.current = createDeficitState(era, true);
    setRightTab('AGENCY');
    forceRefresh();
  };

  const handleSelectAgency = (id: AgencyId) => {
    stateRef.current.selectedAgency = id;
    setRightTab('AGENCY');
    forceRefresh();
  };

  // =========================================================================
  // 16-BIT ARCADE TITLE SCREEN (GENERATED KEY ART!)
  // =========================================================================
  if (st.phase === 'TITLE') {
    return (
      <div
        style={{
          position: 'relative',
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          background: '#050814',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <img
          src="/assets/title-bg.png"
          alt="Deficit Zero 16-bit Washington D.C."
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.62,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 50% 45%, rgba(5, 9, 22, 0.58) 0%, rgba(4, 7, 16, 0.92) 100%)',
          }}
        />

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            maxWidth: 780,
            width: '100%',
            background: 'rgba(7, 11, 24, 0.88)',
            border: '3px solid rgba(56, 189, 248, 0.65)',
            borderRadius: 14,
            padding: '28px 30px',
            boxShadow: '0 24px 80px rgba(0,0,0,0.85)',
            textAlign: 'center',
          }}
        >
          <div
            className="font-mono"
            style={{
              display: 'inline-block',
              fontSize: 11,
              fontWeight: 800,
              color: '#facc15',
              background: 'rgba(250, 204, 21, 0.14)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              padding: '5px 14px',
              borderRadius: 99,
              marginBottom: 14,
              letterSpacing: '0.08em',
            }}
          >
            U.S. TECH FORCE // SIMCITY × FACTORIO BUREAUCRACY ENGINE
          </div>

          <h1
            style={{
              fontFamily: '"Press Start 2P", monospace',
              fontSize: 'clamp(26px, 4vw, 42px)',
              color: '#f8fafc',
              textShadow: '0 5px 0 #1e3a8a, 0 0 28px rgba(56, 189, 248, 0.6)',
              marginBottom: 14,
              lineHeight: 1.3,
            }}
          >
            DEFICIT <span style={{ color: '#34d399' }}>ZERO</span>
          </h1>

          <p
            style={{
              fontSize: 14.5,
              color: '#cbd5e1',
              lineHeight: 1.55,
              maxWidth: 620,
              margin: '0 auto 22px',
            }}
          >
            The <strong>National Debt Clock</strong> is the ultimate boss fight. Modernize 1970s
            COBOL agencies, wire inter-agency pipelines, crank <strong>AI Autonomy & Tokens/sec</strong>,
            build <strong>SMR Nuclear & Fusion</strong> power before brownouts hit, and race{' '}
            <strong>Aligned Superintelligence</strong> before 160% Debt-to-GDP default.
          </p>

          {/* Starting Era Selector */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              marginBottom: 22,
            }}
          >
            {(['MODERN', 'CRISIS_2008', 'DOTCOM'] as StartingEra[]).map((key) => {
              const cfg = ERA_CONFIG[key];
              const active = era === key;
              return (
                <button
                  key={key}
                  onClick={() => setEra(key)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 13px',
                    borderRadius: 10,
                    background: active ? 'rgba(56, 189, 248, 0.18)' : 'rgba(15, 23, 42, 0.85)',
                    border: active
                      ? '2px solid #38bdf8'
                      : '1px solid rgba(148, 163, 184, 0.25)',
                    color: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    className="font-mono"
                    style={{ fontSize: 11, fontWeight: 800, color: active ? '#38bdf8' : '#facc15' }}
                  >
                    {cfg.label}
                  </div>
                  <div
                    className="font-mono"
                    style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0' }}
                  >
                    DEBT ${cfg.debtT}T · GDP ${cfg.gdpT}T
                  </div>
                  <div style={{ fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.35 }}>
                    {cfg.desc}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleStart}
            className="btn btn-gold"
            style={{
              fontFamily: '"Press Start 2P", monospace',
              fontSize: 12,
              padding: '15px 28px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 0 32px rgba(250, 204, 21, 0.4)',
            }}
          >
            <Play size={16} /> START MODERNIZATION
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LIVE GAMEPLAY WORKSPACE
  // =========================================================================
  const sel = st.agencies[st.selectedAgency];
  const isSurplus = st.debtDeltaPerSec < 0;
  const discount = getEnergyDiscount(st);
  const interconnectCost = Math.round(12 * discount);
  const smrCost = Math.round(20 * discount);
  const fusionCost = Math.round(24 * discount);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#050814',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* TOP LED NATIONAL DEBT CLOCK & MACRO HUD */}
      <header
        style={{
          background: '#070c1b',
          borderBottom: '2px solid rgba(56, 189, 248, 0.35)',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexShrink: 0,
        }}
      >
        {/* Giant LED National Debt Clock */}
        <div
          style={{
            background: '#02040a',
            border: `2px solid ${isSurplus ? '#10b981' : '#ef4444'}`,
            borderRadius: 8,
            padding: '6px 14px',
            boxShadow: `0 0 18px ${isSurplus ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)'}`,
            minWidth: 270,
          }}
        >
          <div
            className="font-mono"
            style={{
              fontSize: 9,
              fontWeight: 800,
              color: isSurplus ? '#34d399' : '#fca5a5',
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: 2,
            }}
          >
            <span>NATIONAL DEBT CLOCK ({Math.floor(st.year)})</span>
            <span>
              {isSurplus ? '▼ SURPLUS' : '▲ DEFICIT'}{' '}
              {isSurplus ? '-' : '+'}${Math.abs(st.debtDeltaPerSec * 1000).toFixed(0)}B/s
            </span>
          </div>
          <div
            className="font-mono"
            style={{
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: '0.03em',
              color: isSurplus ? '#34d399' : '#f87171',
              textShadow: `0 0 10px ${isSurplus ? '#10b981' : '#ef4444'}`,
            }}
          >
            {formatDebtClock(st.debtTrillions)}
          </div>
        </div>

        {/* Key Macro Gauges */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="hud-pill" style={{ background: '#0c1328', border: '1px solid rgba(56,189,248,0.28)', borderRadius: 8, padding: '6px 10px' }}>
            <div className="font-mono" style={{ fontSize: 9, color: '#94a3b8' }}>BUDGET</div>
            <div className="font-mono" style={{ fontSize: 15, fontWeight: 800, color: '#facc15' }}>
              ${Math.floor(st.budgetB)}B
            </div>
          </div>

          <div style={{ background: '#0c1328', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 8, padding: '6px 10px' }}>
            <div className="font-mono" style={{ fontSize: 9, color: '#94a3b8' }}>GDP GROWTH</div>
            <div className="font-mono" style={{ fontSize: 15, fontWeight: 800, color: st.gdpGrowthPct >= 5 ? '#34d399' : '#38bdf8' }}>
              {st.gdpGrowthPct >= 0 ? '+' : ''}{st.gdpGrowthPct.toFixed(1)}%
            </div>
          </div>

          <div
            style={{
              background: st.debtToGdpPct > 142 ? 'rgba(127,29,29,0.55)' : '#0c1328',
              border: `1px solid ${st.debtToGdpPct > 142 ? '#ef4444' : 'rgba(148,163,184,0.25)'}`,
              borderRadius: 8,
              padding: '6px 10px',
            }}
          >
            <div className="font-mono" style={{ fontSize: 9, color: '#94a3b8' }}>DEBT / GDP (160% MAX)</div>
            <div className="font-mono" style={{ fontSize: 15, fontWeight: 800, color: st.debtToGdpPct > 142 ? '#f87171' : '#f8fafc' }}>
              {st.debtToGdpPct.toFixed(1)}%
            </div>
          </div>

          <div
            style={{
              background: st.brownoutActive ? 'rgba(154,52,18,0.65)' : '#0c1328',
              border: `1px solid ${st.brownoutActive ? '#fb923c' : 'rgba(251,146,60,0.35)'}`,
              borderRadius: 8,
              padding: '6px 10px',
            }}
          >
            <div className="font-mono" style={{ fontSize: 9, color: st.brownoutActive ? '#fde047' : '#94a3b8' }}>
              {st.brownoutActive ? '⚡ BROWNOUT!' : 'ENERGY GRID'}
            </div>
            <div className="font-mono" style={{ fontSize: 15, fontWeight: 800, color: st.brownoutActive ? '#fde047' : '#fb923c' }}>
              {st.gridDemandGW}/{st.gridCapacityGW} GW
            </div>
          </div>

          <div style={{ background: '#0c1328', border: '1px solid rgba(192,132,252,0.35)', borderRadius: 8, padding: '6px 10px' }}>
            <div className="font-mono" style={{ fontSize: 9, color: '#94a3b8' }}>TOKENS / SI</div>
            <div className="font-mono" style={{ fontSize: 15, fontWeight: 800, color: '#c084fc' }}>
              {st.tokensPerSec}/s · {st.siProgress.toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Speed / Pause / TechForce Link */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={() => {
              st.paused = !st.paused;
              forceRefresh();
            }}
            className="btn btn-ghost"
            style={{ padding: '7px 10px' }}
            title="Pause / Resume"
          >
            {st.paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button
            onClick={() => {
              st.speed = st.speed === 1 ? 2 : 1;
              forceRefresh();
            }}
            className="btn btn-ghost"
            style={{
              padding: '7px 10px',
              color: st.speed === 2 ? '#facc15' : '#cbd5e1',
              borderColor: st.speed === 2 ? '#facc15' : undefined,
            }}
          >
            <FastForward size={14} /> {st.speed}x
          </button>
          <a
            href="https://techforce.gov/"
            target="_blank"
            rel="noreferrer"
            className="font-mono"
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#38bdf8',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '6px 8px',
            }}
          >
            techforce.gov <ExternalLink size={12} />
          </a>
        </div>
      </header>

      {/* MAIN SPLIT WORKSPACE: 16-BIT BUREAUCRACY GRID + COMMAND DOCK */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        {/* Left/Center Isometric 16-Bit D.C. Map Canvas + Live Ticker */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
            <MapCanvas stateRef={stateRef} onSelectAgency={handleSelectAgency} />

            {/* Floating Map Hint */}
            <div
              className="font-mono"
              style={{
                position: 'absolute',
                top: 10,
                left: 12,
                background: 'rgba(6, 10, 22, 0.84)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: 6,
                padding: '5px 10px',
                fontSize: 10.5,
                color: '#cbd5e1',
                pointerEvents: 'none',
              }}
            >
              CLICK ANY FEDERAL AGENCY BUILDING TO MODERNIZE · RED CUBES = PAPERWORK TRAFFIC JAMS
            </div>
          </div>

          {/* Bottom Live News Ticker */}
          <div
            className="font-mono"
            style={{
              background: '#070c1b',
              borderTop: '1px solid rgba(148, 163, 184, 0.2)',
              padding: '7px 14px',
              fontSize: 11.5,
              color:
                st.ticker[0]?.tone === 'good'
                  ? '#34d399'
                  : st.ticker[0]?.tone === 'bad'
                    ? '#f87171'
                    : '#e2e8f0',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <strong>[LIVE WIRE]</strong> {st.ticker[0]?.text}
          </div>
        </div>

        {/* Right Command Dock (350px) */}
        <aside
          style={{
            width: 356,
            flexShrink: 0,
            background: '#080e1f',
            borderLeft: '2px solid rgba(56, 189, 248, 0.28)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* 3-Tab Switcher */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: '1px solid rgba(148,163,184,0.2)' }}>
            {(
              [
                ['AGENCY', 'AGENCY', Activity],
                ['GRID', 'PIPES & GW', Zap],
                ['SI', 'SI CORE', Cpu],
              ] as const
            ).map(([key, label, Icon]) => {
              const active = rightTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setRightTab(key)}
                  className="font-mono"
                  style={{
                    padding: '10px 6px',
                    fontSize: 10.5,
                    fontWeight: 800,
                    background: active ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                    color: active ? '#38bdf8' : '#94a3b8',
                    border: 'none',
                    borderBottom: active ? '2px solid #38bdf8' : '2px solid transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <Icon size={13} /> {label}
                </button>
              );
            })}
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* TAB 1: SELECTED AGENCY INSPECTOR */}
            {rightTab === 'AGENCY' && (
              <>
                <div
                  style={{
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                    background: 'rgba(15, 23, 42, 0.85)',
                    border: `1px solid ${sel.accent}55`,
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <img
                    src={sel.sprite}
                    alt={sel.name}
                    style={{ width: 68, height: 68, objectFit: 'contain' }}
                  />
                  <div>
                    <div className="font-mono" style={{ fontSize: 12.5, fontWeight: 800, color: sel.accent }}>
                      {sel.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 4 }}>
                      {sel.role}
                    </div>
                    <div className="font-mono" style={{ fontSize: 10.5, color: '#f8fafc', fontWeight: 700 }}>
                      TIER {sel.techTier}/3: {TECH_TIER_NAMES[sel.techTier]}
                    </div>
                  </div>
                </div>

                {/* Live Agency Telemetry Bars */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8,
                    fontSize: 11,
                  }}
                  className="font-mono"
                >
                  <div style={{ background: '#0d152b', padding: 8, borderRadius: 8 }}>
                    <div style={{ color: '#94a3b8', fontSize: 9.5 }}>PAPERWORK JAM</div>
                    <div style={{ fontWeight: 800, color: sel.backlog > 60 ? '#f87171' : '#34d399', fontSize: 14 }}>
                      {Math.round(sel.backlog)}%
                    </div>
                  </div>
                  <div style={{ background: '#0d152b', padding: 8, borderRadius: 8 }}>
                    <div style={{ color: '#94a3b8', fontSize: 9.5 }}>MORALE / INERTIA</div>
                    <div style={{ fontWeight: 800, color: sel.workToRule ? '#ef4444' : '#38bdf8', fontSize: 14 }}>
                      {Math.round(sel.morale)}% {sel.workToRule ? '⚠' : ''}
                    </div>
                  </div>
                  <div style={{ background: '#0d152b', padding: 8, borderRadius: 8 }}>
                    <div style={{ color: '#94a3b8', fontSize: 9.5 }}>POWER / TOKENS</div>
                    <div style={{ fontWeight: 800, color: '#fb923c', fontSize: 13 }}>
                      {Math.round(sel.gwDemand)} GW · {sel.tokensPerSec} tok/s
                    </div>
                  </div>
                  <div style={{ background: '#0d152b', padding: 8, borderRadius: 8 }}>
                    <div style={{ color: '#94a3b8', fontSize: 9.5 }}>GDP ENGINE</div>
                    <div style={{ fontWeight: 800, color: '#34d399', fontSize: 13 }}>
                      +{sel.gdpBoost.toFixed(1)}% boost
                    </div>
                  </div>
                </div>

                {/* Upgrade Tech Stack Button */}
                {sel.techTier < 3 ? (
                  <button
                    onClick={() => {
                      upgradeAgencyTech(st, sel.id);
                      forceRefresh();
                    }}
                    disabled={st.budgetB < TECH_UPGRADE_COSTS[sel.techTier + 1]}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '11px 12px', textAlign: 'left', flexDirection: 'column', alignItems: 'flex-start', gap: 2, opacity: st.budgetB < TECH_UPGRADE_COSTS[sel.techTier + 1] ? 0.5 : 1 }}
                  >
                    <div className="font-mono" style={{ fontSize: 11, fontWeight: 800 }}>
                      UPGRADE → {TECH_TIER_NAMES[sel.techTier + 1]}
                    </div>
                    <div style={{ fontSize: 11, color: '#e0f2fe', marginTop: 2 }}>
                      Cost: ${TECH_UPGRADE_COSTS[sel.techTier + 1]}B · Crushes backlog & boosts GDP
                    </div>
                  </button>
                ) : (
                  <div
                    className="font-mono"
                    style={{
                      textAlign: 'center',
                      padding: 9,
                      borderRadius: 8,
                      background: 'rgba(16,185,129,0.14)',
                      border: '1px solid #10b981',
                      color: '#34d399',
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    ★ MAX TIER: FULL AGENTIC SWARM ACTIVE
                  </div>
                )}

                {/* Act 2: AI Autonomy Slider */}
                <div
                  style={{
                    background: 'rgba(192, 132, 252, 0.08)',
                    border: '1px solid rgba(192, 132, 252, 0.35)',
                    borderRadius: 10,
                    padding: 11,
                    opacity: sel.techTier >= 2 ? 1 : 0.45,
                  }}
                >
                  <div
                    className="font-mono"
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, color: '#e9d5ff', marginBottom: 6 }}
                  >
                    <span>AI AUTONOMY SLIDER</span>
                    <span>{sel.techTier >= 2 ? `${sel.aiAutonomy}%` : 'LOCKED (TIER 2)'}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    disabled={sel.techTier < 2}
                    value={sel.aiAutonomy}
                    onChange={(e) => {
                      setAgencyAutonomy(st, sel.id, Number(e.target.value));
                      forceRefresh();
                    }}
                    style={{ width: '100%', accentColor: '#c084fc', cursor: sel.techTier >= 2 ? 'pointer' : 'not-allowed' }}
                  />
                  <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 4 }}>
                    Higher autonomy explodes GDP & throughput, but burns Tokens/sec & GW exponentially.
                  </div>
                </div>

                {/* Deregulate / Streamline Forms */}
                {sel.deregLevel < 2 && (
                  <button
                    onClick={() => {
                      deregulateAgency(st, sel.id);
                      forceRefresh();
                    }}
                    disabled={st.budgetB < DEREG_COSTS[sel.deregLevel]}
                    className="btn btn-gold"
                    style={{ width: '100%', padding: '10px 12px', textAlign: 'left', flexDirection: 'column', alignItems: 'flex-start', gap: 2, opacity: st.budgetB < DEREG_COSTS[sel.deregLevel] ? 0.5 : 1 }}
                  >
                    <div className="font-mono" style={{ fontSize: 11, fontWeight: 800 }}>
                      SLASH RED TAPE (LVL {sel.deregLevel + 1}/2) — ${DEREG_COSTS[sel.deregLevel]}B
                    </div>
                    <div style={{ fontSize: 11, marginTop: 2 }}>
                      Merge overlapping forms → instant GDP spike (-14 Morale)
                    </div>
                  </button>
                )}

                {/* Town Hall / Fix Work-to-Rule */}
                <button
                  onClick={() => {
                    boostMorale(st, sel.id);
                    forceRefresh();
                  }}
                  disabled={st.budgetB < 6}
                  className="btn btn-ghost"
                  style={{ width: '100%', padding: '9px 12px', textAlign: 'left', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}
                >
                  <div className="font-mono" style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8' }}>
                    RESKILL & TOWN HALL — $6B
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    +36 Morale · Immediately ends Work-to-Rule slowdowns
                  </div>
                </button>
              </>
            )}

            {/* TAB 2: INTER-AGENCY BRIDGES & GIGAWATT ENERGY GRID */}
            {rightTab === 'GRID' && (
              <>
                <div className="font-mono" style={{ fontSize: 11, fontWeight: 800, color: '#fb923c' }}>
                  ⚡ PHYSICAL ENERGY GRID ({st.gridDemandGW} / {st.gridCapacityGW} GW)
                </div>

                <button
                  onClick={() => {
                    buildInterconnect(st);
                    forceRefresh();
                  }}
                  disabled={st.budgetB < interconnectCost}
                  className="btn btn-ghost"
                  style={{ width: '100%', padding: 10, textAlign: 'left', opacity: st.budgetB < interconnectCost ? 0.5 : 1 }}
                >
                  <div className="font-mono" style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8' }}>
                    HV GRID INTERCONNECT (+18 GW) — ${interconnectCost}B
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    Modernize 50-year-old transmission lines to AI clusters.
                  </div>
                </button>

                <button
                  onClick={() => {
                    buildSmr(st);
                    forceRefresh();
                  }}
                  disabled={st.budgetB < smrCost}
                  className="btn btn-ghost"
                  style={{ width: '100%', padding: 10, textAlign: 'left', opacity: st.budgetB < smrCost ? 0.5 : 1 }}
                >
                  <div className="font-mono" style={{ fontSize: 11, fontWeight: 800, color: '#fb923c' }}>
                    SMALL MODULAR NUCLEAR SMR (+36 GW) — ${smrCost}B
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    Massive baseload power (+$0.25T upfront debt · Built: {st.smrCount})
                  </div>
                </button>

                <button
                  onClick={() => {
                    fundFusion(st);
                    forceRefresh();
                  }}
                  disabled={st.fusionUnlocked || st.budgetB < fusionCost}
                  className="btn btn-gold"
                  style={{ width: '100%', padding: 10, textAlign: 'left', opacity: st.fusionUnlocked || st.budgetB < fusionCost ? 0.55 : 1 }}
                >
                  <div className="font-mono" style={{ fontSize: 11, fontWeight: 800 }}>
                    {st.fusionUnlocked
                      ? '☀ FUSION UNLOCKED (+500 GW)'
                      : `FUSION R&D MOONSHOT (${st.fusionProgress}%) — $${fusionCost}B`}
                  </div>
                  <div style={{ fontSize: 11 }}>
                    At 100%: +500 GW infinite clean energy & +4.5% GDP boom!
                  </div>
                </button>

                <div
                  className="font-mono"
                  style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8', marginTop: 6 }}
                >
                  🔗 INTER-AGENCY BRIDGES
                </div>

                {st.bridges.map((br) => (
                  <button
                    key={br.id}
                    onClick={() => {
                      buildBridge(st, br.id);
                      forceRefresh();
                    }}
                    disabled={br.built || st.budgetB < br.costB}
                    style={{
                      textAlign: 'left',
                      padding: 10,
                      borderRadius: 8,
                      background: br.built ? 'rgba(16,185,129,0.14)' : 'rgba(15,23,42,0.85)',
                      border: `1px solid ${br.built ? '#10b981' : 'rgba(148,163,184,0.28)'}`,
                      color: '#f8fafc',
                      cursor: br.built ? 'default' : 'pointer',
                      opacity: !br.built && st.budgetB < br.costB ? 0.5 : 1,
                    }}
                  >
                    <div className="font-mono" style={{ fontSize: 11, fontWeight: 800, color: br.built ? '#34d399' : br.color }}>
                      {br.built ? `✓ ${br.name}` : `${br.name} — $${br.costB}B`}
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>{br.desc}</div>
                  </button>
                ))}
              </>
            )}

            {/* TAB 3: SUPERINTELLIGENCE ENDGAME & ALIGNMENT RACE */}
            {rightTab === 'SI' && (
              <>
                <div
                  style={{
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                    background: 'rgba(88, 28, 135, 0.25)',
                    border: '1px solid rgba(192, 132, 252, 0.5)',
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <img
                    src="/assets/portrait-ai.png"
                    alt="SI Core"
                    style={{ width: 64, height: 64, borderRadius: 8, border: '1px solid #c084fc' }}
                  />
                  <div>
                    <div className="font-mono" style={{ fontSize: 12, fontWeight: 800, color: '#e9d5ff' }}>
                      NATIONAL LABS // SI CORE
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>
                      At 100% SI: Alignment ≥60% wins instantly; &lt;60% triggers Unaligned Takeover.
                    </div>
                  </div>
                </div>

                {/* Progress & Alignment Bars */}
                <div style={{ background: '#0d152b', padding: 11, borderRadius: 8 }}>
                  <div className="font-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, color: '#c084fc', marginBottom: 5 }}>
                    <span>SI PROGRESS</span>
                    <span>{st.siProgress.toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 10, background: '#1e293b', borderRadius: 5, overflow: 'hidden', marginBottom: 12 }}>
                    <div style={{ width: `${st.siProgress}%`, height: '100%', background: 'linear-gradient(90deg, #9333ea, #38bdf8)' }} />
                  </div>

                  <div className="font-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, color: st.siAlignment >= 60 ? '#34d399' : '#f87171', marginBottom: 5 }}>
                    <span>SI ALIGNMENT (SAFE ≥60%)</span>
                    <span>{st.siAlignment.toFixed(0)}%</span>
                  </div>
                  <div style={{ height: 10, background: '#1e293b', borderRadius: 5, overflow: 'hidden' }}>
                    <div style={{ width: `${st.siAlignment}%`, height: '100%', background: st.siAlignment >= 60 ? '#10b981' : '#ef4444' }} />
                  </div>
                </div>

                <button
                  onClick={() => {
                    toggleAlignmentTax(st);
                    forceRefresh();
                  }}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    borderRadius: 10,
                    background: st.alignmentTax ? 'rgba(16,185,129,0.22)' : 'rgba(15,23,42,0.85)',
                    border: `2px solid ${st.alignmentTax ? '#10b981' : 'rgba(148,163,184,0.3)'}`,
                    color: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <div className="font-mono" style={{ fontSize: 11.5, fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldCheck size={15} /> {st.alignmentTax ? 'ALIGNMENT TAX: ACTIVE' : 'ENABLE ALIGNMENT TAX'}
                  </div>
                  <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
                    Slows SI slightly (-28% speed), steadily raises Alignment (+2.4%/s) so SI wakes up aligned.
                  </div>
                </button>

                <button
                  onClick={() => {
                    toggleYoloMode(st);
                    forceRefresh();
                  }}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    borderRadius: 10,
                    background: st.yoloMode ? 'rgba(239,68,68,0.25)' : 'rgba(15,23,42,0.85)',
                    border: `2px solid ${st.yoloMode ? '#ef4444' : 'rgba(239,68,68,0.35)'}`,
                    color: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <div className="font-mono" style={{ fontSize: 11.5, fontWeight: 800, color: '#f87171', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Flame size={15} /> {st.yoloMode ? 'YOLO MODE: GUARDRAILS OFF!' : 'YOLO / DEBT PANIC RUSH'}
                  </div>
                  <div style={{ fontSize: 11, color: '#fecaca', marginTop: 4 }}>
                    2.5x SI speed & +3.5% emergency GDP boost — but drains Alignment -3.8%/s!
                  </div>
                </button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Subcommittee Hearing / Hallucination / Budget Crisis Modal */}
      {st.activeCrisis && (
        <CrisisModal
          crisis={st.activeCrisis}
          onChoose={(idx) => {
            resolveCrisis(st, idx);
            forceRefresh();
          }}
        />
      )}

      {/* Win / Loss Endgame Modal */}
      {st.phase !== 'PLAYING' && (
        <EndgameModal
          state={st}
          onRestart={() => {
            stateRef.current = createDeficitState(era, false);
            forceRefresh();
          }}
        />
      )}
    </div>
  );
}

export default App;
