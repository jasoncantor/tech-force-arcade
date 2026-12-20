import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Music,
  RotateCcw,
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

export function PaperworkGame() {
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
      addLog(s, 'OUT OF PAPER REAMS — Requisition more paper in the Supply Market below.', 'warn');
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
    setTimeout(() => setPops((prev) => prev.filter((p) => p.id !== id)), 600);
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
    <div style={{ minHeight: '100vh', padding: '16px 20px 36px', maxWidth: 1220, margin: '0 auto' }}>
      {pops.map((p) => (
        <div key={p.id} className="float-pop" style={{ left: p.x, top: p.y }}>
          {p.text}
        </div>
      ))}

      {/* EDITORIAL FORM HEADER */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 12,
          marginBottom: 12,
          paddingBottom: 10,
          borderBottom: '2px solid #141414',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#c8372d', letterSpacing: '0.1em' }}>
            U.S. TECH FORCE // FORM TF-01
          </div>
          <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, color: '#141414', marginTop: 1 }}>
            Universal Paperwork
          </h1>
        </div>

        {/* NATIONAL DEBT LEDGER CLOCK (ERA 2+) */}
        {s.era >= 2 && (
          <div
            style={{
              background: '#141414',
              color: '#faf8f3',
              padding: '6px 14px',
              border: '1.5px solid #141414',
            }}
          >
            <div style={{ fontSize: 9.5, fontWeight: 700, color: isSurplus ? '#86efac' : '#fca5a5', display: 'flex', justifyContent: 'space-between', gap: 16 }}>
              <span>NATIONAL DEBT CLOCK</span>
              <span>{s.debtZeroed ? 'ZEROED' : isSurplus ? 'SURPLUS' : 'DEFICIT'}</span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>
              ${Math.max(0, Math.round(s.debtTrillions * 1e12)).toLocaleString('en-US')}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: '#59554d', marginRight: 4 }}>RUN {timeStr}</span>
          <button
            className="mini-btn"
            style={{
              background: bgmOn ? '#141414' : '#faf8f3',
              color: bgmOn ? '#faf8f3' : '#141414',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
            onClick={() => setBgmOn(clickerSfx.toggleBgm(s.era))}
          >
            <Music size={12} /> {bgmOn ? 'BGM ON' : 'BGM'}
          </button>
          <button
            className="mini-btn"
            onClick={() => downloadDossierPng(s, timeStr)}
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
        </div>
      </header>

      {/* PAPERCLIPS-STYLE TELETYPE LOG */}
      <div
        className="form-sheet"
        style={{
          padding: '8px 12px',
          marginBottom: 12,
          borderLeft: '5px solid #141414',
          minHeight: 62,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          background: '#eae5da',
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
                entry.tone === 'warn' || entry.tone === 'alien'
                  ? '#c8372d'
                  : entry.tone === 'good'
                    ? '#166534'
                    : '#141414',
            }}
          >
            &gt; {entry.text}
          </div>
        ))}
      </div>

      {/* OFFLINE PROGRESS BANNER */}
      {offlineBanner && (
        <div
          className="form-sheet"
          style={{
            marginBottom: 12,
            borderLeft: '5px solid #166534',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 11.5 }}>
            <strong>OFFLINE PROGRESS ({Math.floor(offlineBanner.awaySec / 60)}m {offlineBanner.awaySec % 60}s):</strong>{' '}
            +{formatNum(offlineBanner.formsGained)} Forms · +{formatMoney(offlineBanner.fundsGained)}
          </div>
          <button className="mini-btn" onClick={() => setOfflineBanner(null)}>
            DISMISS
          </button>
        </div>
      )}

      {/* FRAMED ERA VIEWPORT */}
      <EraViewport stateRef={stateRef} />

      {/* 3-COLUMN LEDGER WORKSPACE */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 14,
          alignItems: 'start',
        }}
      >
        {/* COLUMN 1: OPERATIONS, PRICING & AUTOMATION */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-sheet">
            <div className="form-header">
              <span>FEDERAL OPERATIONS</span>
              <span>{formatNum(fps)} / SEC</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              <div className="stat-box">
                <div style={{ fontSize: 10, color: '#59554d' }}>FORMS PROCESSED</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatNum(s.totalForms)}</div>
              </div>
              <div className="stat-box">
                <div style={{ fontSize: 10, color: '#59554d' }}>TREASURY FUNDS</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#166534' }}>{formatMoney(s.funds)}</div>
              </div>
            </div>

            <button className="click-btn" onClick={handleMainClick}>
              Process Paperwork
              <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 500, opacity: 0.85, marginTop: 2 }}>
                +{formatNum(Math.floor(s.formsPerClick * s.clickMult * s.prestigeMult))} forms / click
              </div>
            </button>

            {/* PRICING & DEMAND */}
            <div className="stat-box" style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 8 }}>
                <span>Backlog: <strong>{formatNum(s.backlogCleared)}</strong></span>
                <span>Demand: <strong>{s.demandPct}%</strong></span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11 }}>
                  Fee / Form: <strong>${s.feePerForm.toFixed(2)}</strong>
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
                  <span>{formatMoney(marketingCost)}</span>
                </div>
              </button>
            </div>

            {/* PAPER REAM SUPPLY */}
            {!s.paperlessCloud && (
              <div
                className="stat-box"
                style={{
                  marginTop: 8,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderColor: s.paperReams < 120 ? '#c8372d' : '#c8c1b4',
                }}
              >
                <div>
                  <div style={{ fontSize: 10, color: s.paperReams < 120 ? '#c8372d' : '#59554d' }}>
                    PAPER REAMS {s.autoPaperBuyer ? '(AUTO)' : ''}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: s.paperReams < 120 ? '#c8372d' : '#141414' }}>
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

          {/* AUTOMATION STACK */}
          {s.totalFundsEarned >= 6 && (
            <div className="form-sheet">
              <div className="form-header">
                <span>AUTOMATION STACK</span>
                <span>x{s.autoMult.toFixed(1)}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <button
                  className="buy-btn"
                  disabled={s.funds < internCost}
                  onClick={() => buyProducer('interns', internCost, 'Auto-Filer Intern')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                    <span>Auto-Filer Intern ({s.interns})</span>
                    <span>{formatMoney(internCost)}</span>
                  </div>
                  <div style={{ fontSize: 10, color: '#59554d' }}>+{(1.6 * s.autoMult).toFixed(1)} forms/s</div>
                </button>

                {s.totalFundsEarned >= 45 && (
                  <button
                    className="buy-btn"
                    disabled={s.funds < sweCost}
                    onClick={() => buyProducer('sweFellows', sweCost, 'Tech Force SWE Fellow')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                      <span>Tech Force SWE Fellow ({s.sweFellows})</span>
                      <span>{formatMoney(sweCost)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#59554d' }}>+{formatNum(12 * s.autoMult)} forms/s</div>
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
                      <span>{formatMoney(cloudCost)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#59554d' }}>+{formatNum(85 * s.autoMult)} forms/s</div>
                  </button>
                )}

                {s.era >= 2 && (
                  <button
                    className="buy-btn"
                    disabled={s.funds < swarmCost}
                    onClick={() => buyProducer('agentSwarms', swarmCost, 'Agentic Swarm')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                      <span>Agentic Swarm ({s.agentSwarms})</span>
                      <span>{formatMoney(swarmCost)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#59554d' }}>+{formatNum(650 * s.autoMult)} forms/s</div>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* COLUMN 2: COMPUTE, QUANTUM, INVESTMENT DESK & STRATEGIC MODELING */}
        <SubGamesPanel s={s} sync={sync} />

        {/* COLUMN 3: ERA 2/3/4 COSMIC PANELS + PROJECTS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <CosmicPanel s={s} sync={sync} />

          <div className="form-sheet">
            <div className="form-header">
              <span>PROJECTS &amp; REFORMS</span>
              <span>{s.completedProjects.length}/{PROJECTS.length}</span>
            </div>

            {availableProjects.length === 0 ? (
              <div style={{ fontSize: 11.5, color: '#59554d', lineHeight: 1.55 }}>
                Process forms, allocate Trust between Processors and Memory, and fill Ops to unlock
                reforms, sub-games, and cosmic eras.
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
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {p.portrait && (
                          <img
                            src={p.portrait}
                            alt={p.title}
                            style={{ width: 44, height: 44, border: '1.5px solid #141414', flexShrink: 0 }}
                          />
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 700 }}>{p.title}</div>
                          <div style={{ fontSize: 10.5, color: '#59554d', margin: '3px 0 4px', lineHeight: 1.35 }}>
                            {p.desc}
                          </div>
                          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#c8372d' }}>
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
            background: 'rgba(20, 20, 20, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
          }}
        >
          <div className="form-sheet" style={{ maxWidth: 540, width: '100%', padding: 22, borderWidth: 2 }}>
            <div className="form-header" style={{ color: '#c8372d' }}>
              <span>ERA {s.era} INCIDENT DIRECTIVE</span>
              <span>DECISION REQUIRED</span>
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
              <img
                src={s.activeCrisis.portrait}
                alt={s.activeCrisis.title}
                style={{ width: 76, height: 76, border: '1.5px solid #141414', flexShrink: 0 }}
              />
              <div>
                <div className="font-display" style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>
                  {s.activeCrisis.title}
                </div>
                <div style={{ fontSize: 12, color: '#59554d', lineHeight: 1.45 }}>
                  {s.activeCrisis.body}
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {s.activeCrisis.options.map((opt, idx) => (
                <button
                  key={opt.label}
                  className="buy-btn"
                  style={{ padding: 11 }}
                  onClick={() => {
                    resolveCrisisChoice(s, idx as 0 | 1);
                    clickerSfx.project();
                    sync();
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 700 }}>{opt.label}</div>
                  <div style={{ fontSize: 10.5, color: '#59554d', marginTop: 4 }}>{opt.desc}</div>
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
            background: 'rgba(20, 20, 20, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="form-sheet" style={{ maxWidth: 600, width: '100%', padding: 28, textAlign: 'center', borderWidth: 2 }}>
            {s.ending === 'VOGON_PAPERCLIPS' ? (
              <>
                <img
                  src="/assets/portrait-alien.png"
                  alt="Vogon Paperclips"
                  style={{ width: 88, height: 88, border: '1.5px solid #141414', marginBottom: 12 }}
                />
                <h2 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
                  Vogon Paperclip Singularity
                </h2>
                <p style={{ fontSize: 12.5, color: '#59554d', lineHeight: 1.55, marginBottom: 14 }}>
                  You modernized 100 billion galaxies, then accepted the Vogon Bureaucracy&apos;s
                  merger offer to convert all matter into stamped paperclips.
                </p>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#c8372d', marginBottom: 18 }}>
                  {s.paperclips.toLocaleString()} PAPERCLIPS
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', letterSpacing: '0.08em', marginBottom: 6 }}>
                  100% OF THE OBSERVABLE UNIVERSE MODERNIZED
                </div>
                <h2 className="font-display" style={{ fontSize: 28, fontWeight: 700, marginBottom: 10 }}>
                  You Should Apply to U.S. Tech Force
                </h2>
                <p style={{ fontSize: 13, color: '#59554d', lineHeight: 1.55, marginBottom: 20 }}>
                  From a 1974 D.C. COBOL mainframe to zeroing the $36.2T National Debt to modernizing
                  100 billion galaxies in <strong>{timeStr}</strong>.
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
                    padding: '13px 24px',
                    textDecoration: 'none',
                    marginBottom: 16,
                  }}
                >
                  Apply at techforce.gov <ExternalLink size={15} />
                </a>
              </>
            )}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="mini-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={() => {
                  const txt = `UNIVERSAL PAPERWORK // Tech Force Arcade\nModernized 100B Galaxies in ${timeStr} (${s.totalClicks} clicks, ${formatNum(s.yomi)} Yomi)\nEnding: ${s.ending}\nhttps://techforce.gov/`;
                  navigator.clipboard.writeText(txt);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'COPIED' : 'SHARE'}
              </button>
              <button
                className="mini-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={() => downloadDossierPng(s, timeStr)}
              >
                <Download size={13} /> PNG DOSSIER
              </button>
              <button className="mini-btn" onClick={() => handleHardReset(true)}>
                NG+ PRESTIGE (+35%)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PaperworkGame;
