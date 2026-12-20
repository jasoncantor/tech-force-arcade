import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Music,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PROJECTS,
  addLog,
  clearSave,
  clickProcessForm,
  createInitialClickerState,
  formatMoney,
  formatNum,
  getCost,
  getFormsPerSec,
  loadGame,
  resolveCrisisChoice,
  saveGame,
  stepClicker,
} from './game/engine';
import type { ClickerState, OfflineReport } from './game/engine';
import { clickerSfx } from './game/sfx';
import { downloadDossierPng } from './game/dossierPng';
import { EraViewport } from './components/EraViewport';
import { SubGamesPanel } from './components/SubGamesPanel';
import { CosmicPanel } from './components/CosmicPanel';

interface FloatPop {
  id: number;
  x: number;
  y: number;
  text: string;
}

export function App() {
  const initialLoaded = useRef(loadGame());
  const stateRef = useRef<ClickerState>(initialLoaded.current?.state ?? createInitialClickerState());
  const [offlineBanner, setOfflineBanner] = useState<OfflineReport | null>(
    initialLoaded.current?.offline ?? null
  );
  const [, setTick] = useState(0);
  const [pops, setPops] = useState<FloatPop[]>([]);
  const [muted, setMuted] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const popUid = useRef(0);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let uiAcc = 0;
    let saveAcc = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      stepClicker(stateRef.current, dt);
      clickerSfx.setEra(stateRef.current.era);

      uiAcc += dt;
      saveAcc += dt;
      if (uiAcc >= 0.07) {
        uiAcc = 0;
        setTick((n) => (n + 1) % 100000);
      }
      if (saveAcc >= 3.0) {
        saveAcc = 0;
        saveGame(stateRef.current);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const s = stateRef.current;
  const sync = () => {
    saveGame(s);
    setTick((n) => (n + 1) % 100000);
  };

  const handleMainClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (s.ending !== 'NONE') return;
    const { forms, blocked } = clickProcessForm(s);
    if (blocked) {
      addLog(s, 'OUT OF PAPER REAMS! Buy more paper in the Supply Market below.', 'warn');
      sync();
      return;
    }
    clickerSfx.click(s.totalClicks % 14);
    popUid.current += 1;
    const id = popUid.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top;
    setPops((prev) => [
      ...prev.slice(-14),
      { id, x: x + (Math.random() - 0.5) * 26, y: y - 10, text: `+${formatNum(forms)} FORMS` },
    ]);
    setTimeout(() => setPops((prev) => prev.filter((p) => p.id !== id)), 650);
    sync();
  };

  const buyProducer = (
    key: 'interns' | 'sweFellows' | 'cloudPipelines' | 'agentSwarms',
    cost: number,
    label: string
  ) => {
    if (s.funds < cost) return;
    s.funds -= cost;
    s[key] += 1;
    clickerSfx.buy();
    if (s[key] === 1) addLog(s, `Online: First ${label} deployed.`, 'good');
    sync();
  };

  const runProject = (projId: string) => {
    const p = PROJECTS.find((x) => x.id === projId);
    if (!p || s.completedProjects.includes(p.id)) return;
    if (p.costFunds && s.funds < p.costFunds) return;
    if (p.costOps && s.ops < p.costOps) return;
    if (p.costInnovation && s.innovation < p.costInnovation) return;
    if (p.costYomi && s.yomi < p.costYomi) return;
    if (p.costTokens && s.tokens < p.costTokens) return;

    if (p.costFunds) s.funds -= p.costFunds;
    if (p.costOps) s.ops -= p.costOps;
    if (p.costInnovation) s.innovation -= p.costInnovation;
    if (p.costYomi) s.yomi -= p.costYomi;
    if (p.costTokens) s.tokens -= p.costTokens;

    s.completedProjects.push(p.id);
    const msg = p.apply(s);
    clickerSfx.project();
    addLog(s, msg, 'good');
    sync();
  };

  const handleHardReset = (prestige = false) => {
    const nextPrestige = prestige ? s.prestigeCount + 1 : 0;
    if (!prestige) clearSave();
    stateRef.current = createInitialClickerState(nextPrestige);
    sync();
  };

  const fps = getFormsPerSec(s);
  const internCost = getCost(14, s.interns, 1.2);
  const sweCost = getCost(110, s.sweFellows, 1.23);
  const cloudCost = getCost(850, s.cloudPipelines, 1.25);
  const swarmCost = getCost(7200, s.agentSwarms, 1.28);
  const marketingCost = getCost(80, s.marketingLevel - 1, 2.05);

  const availableProjects = PROJECTS.filter(
    (p) => !s.completedProjects.includes(p.id) && p.unlockWhen(s)
  );

  const isSurplus = s.debtDeltaPerSec < 0 || s.debtZeroed;
  const mins = Math.floor(s.elapsedSec / 60);
  const secs = Math.floor(s.elapsedSec % 60);
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div style={{ minHeight: '100vh', padding: '12px 16px 28px', maxWidth: 1280, margin: '0 auto' }}>
      {pops.map((p) => (
        <div key={p.id} className="float-pop" style={{ left: p.x, top: p.y }}>
          {p.text}
        </div>
      ))}

      {/* TOP 16-BIT HEADER */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          marginBottom: 10,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#facc15', letterSpacing: '0.1em' }}>
            U.S. TECH FORCE // 4-ERA STRATEGY INCREMENTAL
          </div>
          <h1 className="font-pixel" style={{ fontSize: 16, color: '#f8fafc', marginTop: 2 }}>
            UNIVERSAL <span style={{ color: '#38bdf8' }}>PAPERWORK</span>
          </h1>
        </div>

        {/* LED NATIONAL DEBT CLOCK (ERA 2+) */}
        {s.era >= 2 && (
          <div
            style={{
              background: '#02040a',
              border: `2px solid ${isSurplus ? '#34d399' : '#f87171'}`,
              borderRadius: 4,
              padding: '5px 12px',
              boxShadow: `0 0 18px ${isSurplus ? 'rgba(52,211,153,0.32)' : 'rgba(248,113,113,0.28)'}`,
            }}
          >
            <div style={{ fontSize: 9, fontWeight: 800, color: isSurplus ? '#34d399' : '#fca5a5', display: 'flex', justifyContent: 'space-between', gap: 14 }}>
              <span>NATIONAL DEBT CLOCK</span>
              <span>{s.debtZeroed ? '★ ZEROED!' : isSurplus ? '▼ SURPLUS' : '▲ DEFICIT'}</span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: isSurplus ? '#34d399' : '#f87171' }}>
              ${Math.max(0, Math.round(s.debtTrillions * 1e12)).toLocaleString('en-US')}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 10.5, color: '#94a3b8' }}>RUN {timeStr}</span>
          <button
            className="mini-btn"
            style={{
              borderColor: bgmOn ? '#34d399' : '#334c82',
              color: bgmOn ? '#34d399' : '#94a3b8',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
            onClick={() => setBgmOn(clickerSfx.toggleBgm(s.era))}
            title="Toggle 4-Era 16-Bit Chiptune BGM"
          >
            <Music size={12} /> {bgmOn ? 'BGM ON' : 'BGM'}
          </button>
          <button
            className="mini-btn"
            onClick={() => downloadDossierPng(s, timeStr)}
            title="Download Pixel-Art Run Dossier PNG"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <Download size={12} /> PNG
          </button>
          <button
            className="mini-btn"
            onClick={() => {
              setMuted((prev) => {
                clickerSfx.muted = !prev;
                return !prev;
              });
            }}
            title="Toggle Audio"
          >
            {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>
          <button
            className="mini-btn"
            onClick={() => {
              if (window.confirm('Reset your saved run from scratch?')) handleHardReset(false);
            }}
            title="Reset Save"
          >
            <RotateCcw size={13} />
          </button>
          <a
            href="https://techforce.gov/"
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: 11, fontWeight: 700, color: '#38bdf8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            techforce.gov <ExternalLink size={12} />
          </a>
        </div>
      </header>

      {/* LIVE TERMINAL LOG */}
      <div
        className="pixel-panel"
        style={{
          padding: '8px 12px',
          marginBottom: 10,
          borderLeft: '4px solid #38bdf8',
          minHeight: 64,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {s.logs.slice(0, 3).map((entry, idx) => (
          <div
            key={entry.id}
            style={{
              fontSize: idx === 0 ? 12 : 10.5,
              fontWeight: idx === 0 ? 700 : 400,
              opacity: idx === 0 ? 1 : idx === 1 ? 0.65 : 0.38,
              color:
                entry.tone === 'good'
                  ? '#34d399'
                  : entry.tone === 'warn'
                    ? '#facc15'
                    : entry.tone === 'ai'
                      ? '#c084fc'
                      : entry.tone === 'alien'
                        ? '#f87171'
                        : '#e2e8f0',
            }}
          >
            &gt; {entry.text}
          </div>
        ))}
      </div>

      {/* OFFLINE PROGRESS WELCOME-BACK BANNER */}
      {offlineBanner && (
        <div
          className="pixel-panel"
          style={{
            marginBottom: 10,
            borderColor: '#34d399',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 11.5, color: '#a7f3d0' }}>
            <strong>OFFLINE PROGRESS ({Math.floor(offlineBanner.awaySec / 60)}m {offlineBanner.awaySec % 60}s away):</strong>{' '}
            +{formatNum(offlineBanner.formsGained)} Forms · +{formatMoney(offlineBanner.fundsGained)}
            {offlineBanner.tokensGained > 0 ? ` · +${formatNum(offlineBanner.tokensGained)} Tokens` : ''}
            {offlineBanner.probesGained > 0 ? ` · +${formatNum(offlineBanner.probesGained)} Probes` : ''}
          </div>
          <button className="mini-btn" onClick={() => setOfflineBanner(null)}>
            CLAIM
          </button>
        </div>
      )}

      {/* LIVE 16-BIT PIXEL-ART ERA VIEWPORT */}
      <EraViewport stateRef={stateRef} />

      {/* 3-COLUMN STRATEGIC COMMAND GRID */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 12,
          alignItems: 'start',
        }}
      >
        {/* COLUMN 1: CORE OPERATIONS, PRICING/DEMAND, SUPPLY & AUTOMATION */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="pixel-panel">
            <div className="pixel-title">
              <span>FEDERAL OPERATIONS</span>
              <span style={{ color: '#38bdf8' }}>{formatNum(fps)}/sec</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              <div className="stat-box">
                <div style={{ fontSize: 9.5, color: '#94a3b8' }}>FORMS MODERNIZED</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: '#f8fafc' }}>{formatNum(s.totalForms)}</div>
              </div>
              <div className="stat-box">
                <div style={{ fontSize: 9.5, color: '#94a3b8' }}>TREASURY FUNDS</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: '#34d399' }}>{formatMoney(s.funds)}</div>
              </div>
            </div>

            <button className="click-btn" onClick={handleMainClick}>
              PROCESS PAPERWORK
              <div style={{ fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
                +{formatNum(Math.floor(s.formsPerClick * s.clickMult * s.prestigeMult))} Forms / click
              </div>
            </button>

            {/* PAPERCLIPS-STYLE PRICING & DEMAND ECONOMICS */}
            <div
              style={{
                marginTop: 10,
                padding: 8,
                background: '#060a17',
                border: '2px solid #1b284a',
                borderRadius: 4,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, marginBottom: 6 }}>
                <span>Cleared Backlog: <strong style={{ color: '#facc15' }}>{formatNum(s.backlogCleared)}</strong></span>
                <span>Demand: <strong style={{ color: '#38bdf8' }}>{s.demandPct}%</strong></span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 10.5, color: '#cbd5e1' }}>
                  Processing Fee: <strong style={{ color: '#34d399' }}>${s.feePerForm.toFixed(2)}</strong>
                </span>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    className="mini-btn"
                    disabled={s.feePerForm <= 0.25}
                    onClick={() => {
                      s.feePerForm = Math.max(0.2, Number((s.feePerForm - 0.1).toFixed(2)));
                      sync();
                    }}
                  >
                    -$0.10
                  </button>
                  <button
                    className="mini-btn"
                    disabled={s.feePerForm >= 2.5}
                    onClick={() => {
                      s.feePerForm = Math.min(2.5, Number((s.feePerForm + 0.1).toFixed(2)));
                      sync();
                    }}
                  >
                    +$0.10
                  </button>
                </div>
              </div>

              <button
                className="buy-btn"
                disabled={s.funds < marketingCost}
                onClick={() => {
                  if (s.funds < marketingCost) return;
                  s.funds -= marketingCost;
                  s.marketingLevel += 1;
                  clickerSfx.buy();
                  sync();
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700 }}>
                  <span>Public Outreach (Lvl {s.marketingLevel})</span>
                  <span style={{ color: '#facc15' }}>{formatMoney(marketingCost)}</span>
                </div>
              </button>
            </div>

            {/* PAPER REAM SUPPLY MARKET (UNTIL PAPERLESS CLOUD!) */}
            {!s.paperlessCloud && (
              <div
                style={{
                  marginTop: 8,
                  padding: 8,
                  background: '#060a17',
                  border: `2px solid ${s.paperReams < 120 ? '#f87171' : '#1b284a'}`,
                  borderRadius: 4,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 9.5, color: s.paperReams < 120 ? '#f87171' : '#94a3b8' }}>
                    PAPER REAMS {s.autoPaperBuyer ? '(AUTO)' : ''}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: s.paperReams < 120 ? '#f87171' : '#f8fafc' }}>
                    {formatNum(s.paperReams)} sheets
                  </div>
                </div>
                <button
                  className="mini-btn"
                  disabled={s.funds < s.paperPrice}
                  onClick={() => {
                    if (s.funds < s.paperPrice) return;
                    s.funds -= s.paperPrice;
                    s.paperReams += 1000;
                    clickerSfx.buy();
                    sync();
                  }}
                >
                  BUY +1K (${s.paperPrice})
                </button>
              </div>
            )}
          </div>

          {/* AUTOMATION PRODUCERS */}
          {s.totalFundsEarned >= 6 && (
            <div className="pixel-panel">
              <div className="pixel-title">
                <span>AUTOMATION STACK</span>
                <span style={{ color: '#facc15' }}>x{s.autoMult.toFixed(1)}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <button
                  className="buy-btn"
                  disabled={s.funds < internCost}
                  onClick={() => buyProducer('interns', internCost, 'Auto-Filer Intern')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                    <span>Auto-Filer Intern ({s.interns})</span>
                    <span style={{ color: '#facc15' }}>{formatMoney(internCost)}</span>
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>+{(1.6 * s.autoMult).toFixed(1)} forms/s</div>
                </button>

                {s.totalFundsEarned >= 45 && (
                  <button
                    className="buy-btn"
                    disabled={s.funds < sweCost}
                    onClick={() => buyProducer('sweFellows', sweCost, 'Tech Force SWE Fellow')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                      <span>Tech Force SWE Fellow ({s.sweFellows})</span>
                      <span style={{ color: '#facc15' }}>{formatMoney(sweCost)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>+{formatNum(12 * s.autoMult)} forms/s</div>
                  </button>
                )}

                {s.totalFundsEarned >= 350 && (
                  <button
                    className="buy-btn"
                    disabled={s.funds < cloudCost}
                    onClick={() => buyProducer('cloudPipelines', cloudCost, 'COBOL-to-Cloud Pipeline')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                      <span>COBOL-to-Cloud Pipeline ({s.cloudPipelines})</span>
                      <span style={{ color: '#facc15' }}>{formatMoney(cloudCost)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>+{formatNum(85 * s.autoMult)} forms/s</div>
                  </button>
                )}

                {s.era >= 2 && (
                  <button
                    className="buy-btn"
                    disabled={s.funds < swarmCost}
                    onClick={() => buyProducer('agentSwarms', swarmCost, 'Agentic Bureaucrat Swarm')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                      <span>Agentic Swarm ({s.agentSwarms})</span>
                      <span style={{ color: '#facc15' }}>{formatMoney(swarmCost)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>+{formatNum(650 * s.autoMult)} forms/s</div>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* COLUMN 2: COMPUTE/TRUST + INVESTMENT ENGINE + STRATEGIC MODELING */}
        <SubGamesPanel s={s} sync={sync} />

        {/* COLUMN 3: ERA 2/3/4 COSMIC PANELS + MODERNIZATION PROJECTS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <CosmicPanel s={s} sync={sync} />

          <div className="pixel-panel">
            <div className="pixel-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sparkles size={13} color="#facc15" /> PROJECTS &amp; REFORMS
              </span>
              <span>
                {s.completedProjects.length}/{PROJECTS.length}
              </span>
            </div>

            {availableProjects.length === 0 ? (
              <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>
                Scale Forms, allocate Trust to Memory &amp; Processors, and fill Ops to unlock new
                reforms, sub-games, and galactic eras.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {availableProjects.map((p) => {
                  const canAfford =
                    (!p.costFunds || s.funds >= p.costFunds) &&
                    (!p.costOps || s.ops >= p.costOps) &&
                    (!p.costInnovation || s.innovation >= p.costInnovation) &&
                    (!p.costYomi || s.yomi >= p.costYomi) &&
                    (!p.costTokens || s.tokens >= p.costTokens);

                  const costs: string[] = [];
                  if (p.costFunds) costs.push(formatMoney(p.costFunds));
                  if (p.costOps) costs.push(`${formatNum(p.costOps)} Ops`);
                  if (p.costInnovation) costs.push(`${p.costInnovation} Innov`);
                  if (p.costYomi) costs.push(`${formatNum(p.costYomi)} Yomi`);
                  if (p.costTokens) costs.push(`${formatNum(p.costTokens)} Tok`);

                  return (
                    <button
                      key={p.id}
                      className="project-btn"
                      disabled={!canAfford}
                      onClick={() => runProject(p.id)}
                    >
                      <div style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
                        {p.portrait && (
                          <img
                            src={p.portrait}
                            alt={p.title}
                            style={{
                              width: 46,
                              height: 46,
                              borderRadius: 3,
                              border: '2px solid #facc15',
                              imageRendering: 'pixelated',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#fef08a' }}>{p.title}</div>
                          <div style={{ fontSize: 10, color: '#e2e8f0', margin: '3px 0 4px', lineHeight: 1.3 }}>
                            {p.desc}
                          </div>
                          <div style={{ fontSize: 10, fontWeight: 800, color: '#38bdf8' }}>
                            {costs.join(' · ')}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LIVE ERA CRISIS DECISION MODAL */}
      {s.activeCrisis && s.ending === 'NONE' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 75,
            background: 'rgba(4, 7, 18, 0.84)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
          }}
        >
          <div
            className="pixel-panel"
            style={{ maxWidth: 560, width: '100%', borderColor: '#facc15', padding: 20 }}
          >
            <div className="pixel-title" style={{ color: '#facc15' }}>
              <span>LIVE ERA {s.era} CRISIS EVENT</span>
              <span>ACTION REQUIRED</span>
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
              <img
                src={s.activeCrisis.portrait}
                alt={s.activeCrisis.title}
                style={{
                  width: 82,
                  height: 82,
                  border: '2px solid #facc15',
                  borderRadius: 4,
                  imageRendering: 'pixelated',
                  flexShrink: 0,
                }}
              />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#fef08a', marginBottom: 4 }}>
                  {s.activeCrisis.title}
                </div>
                <div style={{ fontSize: 11.5, color: '#e2e8f0', lineHeight: 1.45 }}>
                  {s.activeCrisis.body}
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {s.activeCrisis.options.map((opt, idx) => (
                <button
                  key={opt.label}
                  className="buy-btn"
                  style={{ borderColor: idx === 0 ? '#38bdf8' : '#34d399', padding: 10 }}
                  onClick={() => {
                    resolveCrisisChoice(s, idx as 0 | 1);
                    clickerSfx.project();
                    sync();
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: idx === 0 ? '#38bdf8' : '#34d399' }}>
                    {opt.label}
                  </div>
                  <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 4 }}>{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* UNIVERSAL ENDGAME OVERLAY */}
      {s.ending !== 'NONE' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(4, 7, 18, 0.92)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            className="pixel-panel"
            style={{
              maxWidth: 640,
              width: '100%',
              padding: 26,
              textAlign: 'center',
              borderColor: s.ending === 'VOGON_PAPERCLIPS' ? '#c084fc' : '#34d399',
            }}
          >
            {s.ending === 'VOGON_PAPERCLIPS' ? (
              <>
                <img
                  src="/assets/portrait-alien.png"
                  alt="Vogon Paperclips"
                  style={{ width: 92, height: 92, border: '2px solid #c084fc', imageRendering: 'pixelated', marginBottom: 12 }}
                />
                <h2 className="font-pixel" style={{ fontSize: 16, color: '#e9d5ff', marginBottom: 10 }}>
                  VOGON PAPERCLIP SINGULARITY
                </h2>
                <p style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.55, marginBottom: 14 }}>
                  You modernized 100 billion galaxies — then accepted the Vogon Bureaucracy&apos;s
                  merger offer to convert all cosmic matter into stamped paperclips.
                </p>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#c084fc', marginBottom: 18 }}>
                  {s.paperclips.toLocaleString()} UNIVERSAL PAPERCLIPS
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: '#34d399', letterSpacing: '0.1em', marginBottom: 8 }}>
                  100% OF THE OBSERVABLE UNIVERSE MODERNIZED
                </div>
                <h2 className="font-pixel" style={{ fontSize: 17, color: '#f8fafc', marginBottom: 12 }}>
                  YOU SHOULD APPLY TO U.S. TECH FORCE
                </h2>
                <p style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.55, marginBottom: 18 }}>
                  From a 1974 D.C. COBOL mainframe to zeroing the $36.2T National Debt to modernizing
                  alien bureaucracies across 100 billion galaxies in <strong>{timeStr}</strong> — we
                  need engineers who think at this scale.
                </p>
                <a
                  href="https://techforce.gov/"
                  target="_blank"
                  rel="noreferrer"
                  className="click-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    width: 'auto',
                    padding: '13px 22px',
                    fontSize: 11,
                    textDecoration: 'none',
                    marginBottom: 16,
                  }}
                >
                  APPLY AT TECHFORCE.GOV <ExternalLink size={14} />
                </a>
              </>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="buy-btn"
                style={{ width: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => {
                  const txt = `UNIVERSAL PAPERWORK // Tech Force Arcade\nModernized 100B Galaxies in ${timeStr} (${s.totalClicks} clicks, ${formatNum(s.yomi)} Yomi)\nEnding: ${s.ending}\nhttps://techforce.gov/`;
                  navigator.clipboard.writeText(txt);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'COPIED!' : 'SHARE DOSSIER'}
              </button>
              <button
                className="buy-btn"
                style={{ width: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: '#38bdf8' }}
                onClick={() => downloadDossierPng(s, timeStr)}
              >
                <Download size={14} /> DOWNLOAD PNG
              </button>
              <button
                className="buy-btn"
                style={{ width: 'auto', borderColor: '#facc15', color: '#fde047', fontWeight: 800 }}
                onClick={() => handleHardReset(true)}
              >
                NG+ PRESTIGE (+35% BONUS)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
