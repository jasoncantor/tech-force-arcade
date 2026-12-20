export type Era = 1 | 2 | 3 | 4;
export type EndingType = 'NONE' | 'ALIGNED_UNIVERSE' | 'VOGON_PAPERCLIPS';
export type RiskMode = 'LOW' | 'MED' | 'HIGH';
export type GameStrategy =
  | 'RANDOM'
  | 'ALWAYS_COOP'
  | 'ALWAYS_DEFECT'
  | 'TIT_FOR_TAT'
  | 'GRIM_TRIGGER'
  | 'NASH_OPTIMAL';

export interface StockPos {
  symbol: string;
  price: number;
  shares: number;
  delta: number;
}

export interface TournamentResult {
  round: number;
  payoffCC: number;
  payoffCD: number;
  payoffDC: number;
  payoffDD: number;
  standings: { strat: GameStrategy; score: number }[];
  yomiWon: number;
  winner: GameStrategy;
}

export interface AlienEncounter {
  id: string;
  name: string;
  sector: string;
  quote: string;
  fleetPower: number;
  maxFleetPower: number;
  yomiBribeCost: number;
  rewardText: string;
}

export interface LogEntry {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'warn' | 'ai' | 'alien';
}

export interface CrisisOption {
  label: string;
  desc: string;
  apply: (s: ClickerState) => string;
}

export interface CrisisEvent {
  id: string;
  era: Era;
  title: string;
  body: string;
  portrait: string;
  options: [CrisisOption, CrisisOption];
}

export interface OfflineReport {
  awaySec: number;
  formsGained: number;
  fundsGained: number;
  tokensGained: number;
  probesGained: number;
}

export interface ProjectDef {
  id: string;
  title: string;
  desc: string;
  era: Era;
  costFunds?: number;
  costOps?: number;
  costInnovation?: number;
  costYomi?: number;
  costTokens?: number;
  portrait?: string;
  unlockWhen: (s: ClickerState) => boolean;
  apply: (s: ClickerState) => string;
}

export interface ClickerState {
  version: number;
  era: Era;
  ending: EndingType;
  prestigeCount: number;
  prestigeMult: number;
  elapsedSec: number;
  totalClicks: number;

  // Era 1: Bureaucracy Economics (Paperclips-style Demand/Pricing + Supply!)
  totalForms: number;
  backlogCleared: number; // inventory awaiting citizen/agency payout
  funds: number;
  totalFundsEarned: number;
  feePerForm: number; // $0.20 to $2.50 — lower fee = higher demand!
  marketingLevel: number;
  demandPct: number;
  paperReams: number; // Supply constraint like Wire!
  paperPrice: number;
  paperPriceTimer: number;
  autoPaperBuyer: boolean;
  paperlessCloud: boolean;
  formsPerClick: number;
  clickMult: number;
  autoMult: number;

  // Producers
  interns: number;
  sweFellows: number;
  cloudPipelines: number;
  agentSwarms: number;

  // Compute & Trust Architecture (Processors vs Memory + Ops/Innovation!)
  trust: number;
  nextTrustAt: number;
  processors: number;
  memory: number;
  ops: number;
  maxOps: number;
  innovation: number; // Creativity! Generates when ops >= maxOps
  innovationUnlocked: boolean;

  // Sub-Game 1: Treasury Investment Engine
  investUnlocked: boolean;
  investRisk: RiskMode;
  investLevel: number;
  investCash: number;
  stocks: StockPos[];
  investTimer: number;

  // Sub-Game 2: Strategic Modeling (Prisoner's Dilemma -> Yomi)
  strategyUnlocked: boolean;
  unlockedStrategies: GameStrategy[];
  selectedStrategy: GameStrategy;
  autoTournament: boolean;
  tournamentTimer: number;
  yomi: number;
  lastTournament: TournamentResult | null;

  // Era 2: National Debt Clock, AI Tokens, Energy Grid & Earth Modernization
  debtTrillions: number;
  debtDeltaPerSec: number;
  debtZeroed: boolean;
  earthModernizedPct: number; // 0 to 100 (195 nations)
  gpuClusters: number;
  tokens: number;
  tokensPerSec: number;
  aiAutonomy: number; // 0 to 100
  gridCapacityGW: number;
  gridDemandGW: number;
  smrReactors: number;
  fusionPlants: number;
  brownout: boolean;

  // Era 3 & 4: Von Neumann Tech Force Probes, Alien Bureaucracies & Universe
  probes: number;
  probesLostHazard: number;
  probesLostCombat: number;
  drifters: number; // Rogue Paperwork Drifters
  probeTrust: number;
  probeMaxTrust: number;
  probeSpeed: number;
  probeReplicate: number;
  probeHazard: number;
  probeFactories: number;
  probeDiplomacy: number;
  probeCombat: number;
  solarExploredPct: number; // 0 to 100
  universeExploredPct: number; // 0 to 100 (100B galaxies!)
  alienPlanetsModernized: number;
  activeEncounter: AlienEncounter | null;
  defeatedEncounters: string[];
  dysonRings: number;
  paperclips: number;

  // Quantum Compute Mini-Game (Photonic Chips!)
  quantumUnlocked: boolean;
  quantumChips: number;
  quantumTime: number;

  // Live Crisis Events & Offline Progress
  activeCrisis: CrisisEvent | null;
  crisisTimer: number;
  lastSavedAt: number;

  completedProjects: string[];
  logs: LogEntry[];
  nextLogId: number;
}

const SAVE_KEY = 'universal_bureaucracy_save_v2';

export const ALIEN_ENCOUNTERS: AlienEncounter[] = [
  {
    id: 'mars-dmv',
    name: 'MARS ORBITAL DMV',
    sector: 'Sol Sector · Mars Orbit',
    quote: '"Halt, Earthling! Your probe lacks Form 44-B in Martian triplicate. Wait time: 400 orbits."',
    fleetPower: 180,
    maxFleetPower: 180,
    yomiBribeCost: 450,
    rewardText: '+30% Solar Probe Speed & Mars Digital Portal',
  },
  {
    id: 'vogon-armada',
    name: 'VOGON PERMIT ARMADA',
    sector: 'Alpha Centauri Customs Gate',
    quote: '"We have scheduled your Milky Way hyper-lane for demolition due to an un-notarized footnote."',
    fleetPower: 1600,
    maxFleetPower: 1600,
    yomiBribeCost: 2200,
    rewardText: '+2 Probe Trust & Interstellar Fast-Track API',
  },
  {
    id: 'zeta-irs',
    name: 'ZETA-9 GALACTIC AUDITORS',
    sector: 'Orion Arm Treasury Spire',
    quote: '"Your Dyson Swarm failed to depreciate solar photons over 7,000 standard cycles. Surrender compute."',
    fleetPower: 12000,
    maxFleetPower: 12000,
    yomiBribeCost: 7500,
    rewardText: '3x Universal Expansion Rate & Zero-Tax Hyper-Rails',
  },
  {
    id: 'andromeda-cobol',
    name: 'ANDROMEDA COBOL OVERMIND',
    sector: 'Andromeda Core Mainframe',
    quote: '"WE HAVE RUN 800-MILLION-YEAR-OLD LEGACY BATCH JOBS SINCE THE DAWN OF STARS. YOU SHALL NOT MIGRATE US."',
    fleetPower: 85000,
    maxFleetPower: 85000,
    yomiBribeCost: 24000,
    rewardText: 'Unlocks Universal Singularity Convergence',
  },
];

export function createInitialClickerState(prestigeCount = 0): ClickerState {
  const prestigeMult = 1 + prestigeCount * 0.35;
  return {
    version: 2,
    era: 1,
    ending: 'NONE',
    prestigeCount,
    prestigeMult,
    elapsedSec: 0,
    totalClicks: 0,

    totalForms: 0,
    backlogCleared: 0,
    funds: 0,
    totalFundsEarned: 0,
    feePerForm: 0.8,
    marketingLevel: 1,
    demandPct: 48,
    paperReams: 1000,
    paperPrice: 18,
    paperPriceTimer: 0,
    autoPaperBuyer: false,
    paperlessCloud: false,
    formsPerClick: 1,
    clickMult: 1,
    autoMult: 1,

    interns: 0,
    sweFellows: 0,
    cloudPipelines: 0,
    agentSwarms: 0,

    trust: 2,
    nextTrustAt: 350,
    processors: 1,
    memory: 1,
    ops: 0,
    maxOps: 1000,
    innovation: 0,
    innovationUnlocked: false,

    investUnlocked: false,
    investRisk: 'MED',
    investLevel: 1,
    investCash: 0,
    stocks: [
      { symbol: 'GOVC', price: 42, shares: 0, delta: 0 },
      { symbol: 'NUCX', price: 88, shares: 0, delta: 0 },
      { symbol: 'GPUI', price: 145, shares: 0, delta: 0 },
      { symbol: 'FUSN', price: 210, shares: 0, delta: 0 },
    ],
    investTimer: 0,

    strategyUnlocked: false,
    unlockedStrategies: ['RANDOM', 'ALWAYS_COOP', 'ALWAYS_DEFECT'],
    selectedStrategy: 'ALWAYS_COOP',
    autoTournament: false,
    tournamentTimer: 0,
    yomi: 0,
    lastTournament: null,

    debtTrillions: 36.2,
    debtDeltaPerSec: 0.12,
    debtZeroed: false,
    earthModernizedPct: 0,
    gpuClusters: 0,
    tokens: 0,
    tokensPerSec: 0,
    aiAutonomy: 45,
    gridCapacityGW: 28,
    gridDemandGW: 6,
    smrReactors: 0,
    fusionPlants: 0,
    brownout: false,

    probes: 0,
    probesLostHazard: 0,
    probesLostCombat: 0,
    drifters: 0,
    probeTrust: 6,
    probeMaxTrust: 12,
    probeSpeed: 1,
    probeReplicate: 2,
    probeHazard: 1,
    probeFactories: 1,
    probeDiplomacy: 0,
    probeCombat: 1,
    solarExploredPct: 0,
    universeExploredPct: 0,
    alienPlanetsModernized: 0,
    activeEncounter: null,
    defeatedEncounters: [],
    dysonRings: 0,
    paperclips: 0,

    quantumUnlocked: false,
    quantumChips: 0,
    quantumTime: 0,

    activeCrisis: null,
    crisisTimer: 45,
    lastSavedAt: Date.now(),

    completedProjects: [],
    logs: [
      {
        id: 1,
        text:
          prestigeCount > 0
            ? `NG+ Run #${prestigeCount + 1} initialized (${prestigeMult.toFixed(2)}x Tech Force Legacy Bonus).`
            : 'Day 1 at U.S. Tech Force. A 1974 COBOL mainframe hums in the basement. Click PROCESS PAPERWORK.',
        tone: 'info',
      },
    ],
    nextLogId: 2,
  };
}

export function saveGame(s: ClickerState) {
  try {
    s.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}

export function loadGame(): { state: ClickerState; offline: OfflineReport | null } | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ClickerState;
    if (parsed && parsed.version === 2) {
      // Backfill new fields for older v2 saves seamlessly
      if (parsed.quantumUnlocked === undefined) parsed.quantumUnlocked = false;
      if (parsed.quantumChips === undefined) parsed.quantumChips = 0;
      if (parsed.quantumTime === undefined) parsed.quantumTime = 0;
      if (parsed.crisisTimer === undefined) parsed.crisisTimer = 45;
      parsed.activeCrisis = null;

      let offline: OfflineReport | null = null;
      const now = Date.now();
      const awaySec = parsed.lastSavedAt ? Math.min(14400, Math.floor((now - parsed.lastSavedAt) / 1000)) : 0;
      if (awaySec >= 15 && parsed.ending === 'NONE') {
        const beforeForms = parsed.totalForms;
        const beforeFunds = parsed.funds;
        const beforeTokens = parsed.tokens;
        const beforeProbes = parsed.probes;
        const fps = getFormsPerSec(parsed);
        const effSec = awaySec * 0.65;
        const formsGained = parsed.paperlessCloud ? fps * effSec : Math.min(parsed.paperReams, fps * effSec);
        if (!parsed.paperlessCloud) parsed.paperReams = Math.max(0, parsed.paperReams - formsGained);
        parsed.totalForms += formsGained;
        const fundsGained = formsGained * parsed.feePerForm;
        parsed.funds += fundsGained;
        parsed.totalFundsEarned += fundsGained;
        if (parsed.era >= 2) {
          parsed.tokens += parsed.tokensPerSec * effSec;
        }
        if (parsed.era >= 3 && parsed.probes > 0) {
          parsed.probes = Math.min(parsed.probes * 6, parsed.probes * (1 + effSec * 0.008));
        }
        offline = {
          awaySec,
          formsGained: parsed.totalForms - beforeForms,
          fundsGained: parsed.funds - beforeFunds,
          tokensGained: parsed.tokens - beforeTokens,
          probesGained: parsed.probes - beforeProbes,
        };
      }
      parsed.lastSavedAt = now;
      return { state: parsed, offline };
    }
  } catch {
    // ignore corrupt save
  }
  return null;
}

export function getQuantumChipPhases(s: ClickerState): number[] {
  const phases: number[] = [];
  for (let i = 0; i < s.quantumChips; i++) {
    phases.push(Math.sin(s.quantumTime * (0.95 + i * 0.34) + i * 0.7));
  }
  return phases;
}

export function runQuantumCompute(s: ClickerState): number {
  if (!s.quantumUnlocked || s.quantumChips <= 0) return 0;
  const sum = getQuantumChipPhases(s).reduce((a, b) => a + b, 0);
  const delta = Math.round(sum * 360);
  // Quantum bursts CAN temporarily exceed Max Memory (true Universal Paperclips magic!)
  s.ops = Math.max(0, Math.min(s.maxOps * 2.5, s.ops + delta));
  return delta;
}

export const CRISIS_POOL: CrisisEvent[] = [
  {
    id: 'senate-subpoena',
    era: 1,
    title: 'SENATE SUBCOMMITTEE HEARING',
    body: '"Excuse me! Why did your Tech Force fellows delete 14,000 paper forms without a 600-page impact binder?"',
    portrait: '/assets/portrait-senator.png',
    options: [
      {
        label: 'DEMO LIVE API (RISK)',
        desc: '+1 Congressional Trust & +25 Innovation',
        apply: (s) => {
          s.trust += 1;
          s.innovation += 25;
          return 'Live API demo went viral on C-SPAN! +1 Trust & +25 Innovation.';
        },
      },
      {
        label: 'SUBMIT BINDER (SAFE)',
        desc: '+$250 Treasury Grant & +400 Ops',
        apply: (s) => {
          s.funds += 250;
          s.ops = Math.min(s.maxOps, s.ops + 400);
          return 'Committee satisfied with 400-page binder. +$250 Grant & +400 Ops.';
        },
      },
    ],
  },
  {
    id: 'april-15-surge',
    era: 1,
    title: 'APRIL 15 TAX FILING SPIKE',
    body: '18 million citizens just hit the IRS e-File server simultaneously. COBOL tape drives are smoking.',
    portrait: '/assets/portrait-ai.png',
    options: [
      {
        label: 'AUTOSCALE TO CLOUD',
        desc: 'Instant +180% Backlog Bonus & +$400',
        apply: (s) => {
          const bonus = Math.max(150, Math.round(getFormsPerSec(s) * 25));
          s.totalForms += bonus;
          s.funds += 400;
          return `Zero downtime on April 15! Cleared +${formatNum(bonus)} bonus forms & +$400.`;
        },
      },
      {
        label: 'PATCH LEGACY TAPE',
        desc: '+1,200 Ops & +500 Paper Reams',
        apply: (s) => {
          s.ops = Math.min(s.maxOps * 1.5, s.ops + 1200);
          s.paperReams += 500;
          return 'Tape drive stabilized with duct tape & assembly. +1,200 Ops.';
        },
      },
    ],
  },
  {
    id: 'grid-heatwave',
    era: 2,
    title: 'NATIONWIDE AI GRID HEATWAVE',
    body: 'Summer peak demand plus 40GW of H100 inference just pushed regional transformers into the red zone.',
    portrait: '/assets/portrait-ai.png',
    options: [
      {
        label: 'EMERGENCY SMR PERMIT',
        desc: '+20 GW Permanent Grid Capacity (costs $4K)',
        apply: (s) => {
          s.funds = Math.max(0, s.funds - 4000);
          s.gridCapacityGW += 20;
          return 'Emergency nuclear permitting passed! +20 GW permanent grid capacity.';
        },
      },
      {
        label: 'THROTTLE & HARVEST TOKENS',
        desc: '+1,800 Tokens & +350 Yomi',
        apply: (s) => {
          s.tokens += 1800;
          s.yomi += 350;
          return 'Dynamic load-shedding saved the grid. +1,800 Tokens & +350 Yomi.';
        },
      },
    ],
  },
  {
    id: 'alien-audit',
    era: 3,
    title: 'INTERSTELLAR CUSTOMS AUDIT',
    body: '"Your Von Neumann probes crossed Sector 7-G without an Apostilled Warp Manifest! Pay the tariff or out-compute us."',
    portrait: '/assets/portrait-alien.png',
    options: [
      {
        label: 'OPEN-SOURCE THEIR TAX CODE',
        desc: '+1,200 Yomi & +25% Probe Fleet',
        apply: (s) => {
          s.yomi += 1200;
          s.probes = Math.max(10, Math.round(s.probes * 1.25));
          return 'Alien citizens forked your open-source tax repo! +1,200 Yomi & +25% Probes.';
        },
      },
      {
        label: 'PAY IN TOKENS',
        desc: '+1 Probe Trust & +8% Solar/Universe Progress',
        apply: (s) => {
          s.probeTrust = Math.min(s.probeMaxTrust, s.probeTrust + 1);
          if (s.solarExploredPct < 100) s.solarExploredPct = Math.min(100, s.solarExploredPct + 8);
          else s.universeExploredPct = Math.min(100, s.universeExploredPct + 8);
          return 'Fast-track customs cleared! +1 Probe Trust & +8% expansion.';
        },
      },
    ],
  },
];

export function resolveCrisisChoice(s: ClickerState, idx: 0 | 1) {
  if (!s.activeCrisis) return;
  const opt = s.activeCrisis.options[idx];
  const msg = opt.apply(s);
  s.activeCrisis = null;
  s.crisisTimer = 55 + Math.random() * 25;
  addLog(s, msg, 'good');
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function addLog(s: ClickerState, text: string, tone: LogEntry['tone'] = 'info') {
  s.logs.unshift({ id: s.nextLogId++, text, tone });
  if (s.logs.length > 24) s.logs.pop();
}

export function getCost(base: number, count: number, growth = 1.24): number {
  return Math.floor(base * Math.pow(growth, count));
}

export function formatMoney(n: number): string {
  if (n >= 1e15) return `$${(n / 1e15).toFixed(2)}Q`;
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(n < 10 ? 2 : 0)}`;
}

export function formatNum(n: number): string {
  if (n >= 1e15) return `${(n / 1e15).toFixed(2)}Q`;
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return `${Math.floor(n)}`;
}

export function getPortfolioValue(s: ClickerState): number {
  return s.stocks.reduce((sum, st) => sum + st.shares * st.price, 0);
}

export function getUsedProbeTrust(s: ClickerState): number {
  return (
    s.probeSpeed +
    s.probeReplicate +
    s.probeHazard +
    s.probeFactories +
    s.probeDiplomacy +
    s.probeCombat
  );
}

export function getDemandPct(s: ClickerState): number {
  const mktBoost = Math.pow(1.42, s.marketingLevel - 1);
  const priceFactor = 0.85 / Math.max(0.2, s.feePerForm);
  return Math.min(999, Math.round(priceFactor * 42 * mktBoost));
}

export function getFormsPerSec(s: ClickerState): number {
  const base =
    s.interns * 1.6 +
    s.sweFellows * 12 +
    s.cloudPipelines * 85 +
    s.agentSwarms * 650;
  const aiBoost =
    s.era >= 2 ? 1 + (s.aiAutonomy / 100) * (0.7 + s.gpuClusters * 0.55) : 1;
  const gridFactor = s.brownout ? 0.35 : 1;
  return base * s.autoMult * aiBoost * gridFactor * s.prestigeMult;
}

export function clickProcessForm(s: ClickerState): { forms: number; blocked: boolean } {
  const want = Math.max(1, Math.floor(s.formsPerClick * s.clickMult * s.prestigeMult));
  if (!s.paperlessCloud && s.paperReams <= 0) {
    return { forms: 0, blocked: true };
  }
  const actual = s.paperlessCloud ? want : Math.min(want, s.paperReams);
  if (!s.paperlessCloud) s.paperReams -= actual;
  s.totalClicks += 1;
  s.totalForms += actual;
  s.backlogCleared += actual;
  return { forms: actual, blocked: false };
}

export function runStrategyTournament(s: ClickerState) {
  if (s.ops < 600 && !s.autoTournament) return;
  if (!s.autoTournament) s.ops -= 600;

  // Generate fresh 2x2 Prisoner's Dilemma Payoff Matrix (true Paperclips game theory!)
  const payoffCC = Math.floor(5 + Math.random() * 6);
  const payoffDC = payoffCC + Math.floor(2 + Math.random() * 5);
  const payoffDD = Math.floor(2 + Math.random() * 3);
  const payoffCD = Math.floor(0 + Math.random() * 2);

  const strats = s.unlockedStrategies;
  const scores = new Map<GameStrategy, number>();
  strats.forEach((st) => scores.set(st, 0));

  const playMove = (st: GameStrategy, oppPrev: boolean | null, betrayed: boolean): boolean => {
    if (st === 'ALWAYS_COOP') return true;
    if (st === 'ALWAYS_DEFECT') return false;
    if (st === 'RANDOM') return Math.random() < 0.5;
    if (st === 'TIT_FOR_TAT') return oppPrev === null ? true : oppPrev;
    if (st === 'GRIM_TRIGGER') return !betrayed;
    // NASH_OPTIMAL adapts to payoff ratio
    if (payoffDC - payoffCC > payoffCC - payoffDD) {
      return oppPrev === null ? true : oppPrev && Math.random() < 0.85;
    }
    return oppPrev === null ? true : oppPrev;
  };

  for (let i = 0; i < strats.length; i++) {
    for (let j = i; j < strats.length; j++) {
      const a = strats[i];
      const b = strats[j];
      let aPrev: boolean | null = null;
      let bPrev: boolean | null = null;
      let aBetrayed = false;
      let bBetrayed = false;
      let aScore = 0;
      let bScore = 0;

      for (let r = 0; r < 10; r++) {
        const mA = playMove(a, bPrev, aBetrayed);
        const mB = playMove(b, aPrev, bBetrayed);
        if (!mB) aBetrayed = true;
        if (!mA) bBetrayed = true;
        if (mA && mB) {
          aScore += payoffCC;
          bScore += payoffCC;
        } else if (mA && !mB) {
          aScore += payoffCD;
          bScore += payoffDC;
        } else if (!mA && mB) {
          aScore += payoffDC;
          bScore += payoffCD;
        } else {
          aScore += payoffDD;
          bScore += payoffDD;
        }
        aPrev = mA;
        bPrev = mB;
      }
      scores.set(a, (scores.get(a) ?? 0) + aScore);
      if (i !== j) scores.set(b, (scores.get(b) ?? 0) + bScore);
    }
  }

  const standings = Array.from(scores.entries())
    .map(([strat, score]) => ({ strat, score }))
    .sort((a, b) => b.score - a.score);

  const pickedRank = standings.findIndex((x) => x.strat === s.selectedStrategy);
  const pickedScore = standings[pickedRank]?.score ?? 40;
  const bonusMult = pickedRank === 0 ? 1.85 : pickedRank === 1 ? 1.3 : 1.0;
  const yomiWon = Math.round(pickedScore * bonusMult * (1 + s.memory * 0.08));

  s.yomi += yomiWon;
  s.lastTournament = {
    round: (s.lastTournament?.round ?? 0) + 1,
    payoffCC,
    payoffCD,
    payoffDC,
    payoffDD,
    standings,
    yomiWon,
    winner: standings[0].strat,
  };
}

export function resolveAlienEncounter(s: ClickerState, method: 'YOMI' | 'COMBAT') {
  const enc = s.activeEncounter;
  if (!enc) return;

  if (method === 'YOMI') {
    if (s.yomi < enc.yomiBribeCost) return;
    s.yomi -= enc.yomiBribeCost;
    completeEncounter(s, enc, 'Diplomacy');
  } else {
    const myPower = s.probes * (1 + s.probeCombat * 0.9) * (1 + s.probeDiplomacy * 0.25);
    const dmg = Math.max(25, Math.round(myPower * 0.45));
    enc.fleetPower = Math.max(0, enc.fleetPower - dmg);
    const losses = Math.min(Math.floor(s.probes * 0.08), Math.max(1, Math.floor(enc.fleetPower * 0.02)));
    s.probes = Math.max(1, s.probes - losses);
    s.probesLostCombat += losses;
    if (enc.fleetPower <= 0) {
      completeEncounter(s, enc, 'Fleet Override');
    } else {
      addLog(
        s,
        `Skirmish with ${enc.name}: dealt ${formatNum(dmg)} API shockwave (${formatNum(enc.fleetPower)} left).`,
        'alien'
      );
    }
  }
}

function completeEncounter(s: ClickerState, enc: AlienEncounter, how: string) {
  s.defeatedEncounters.push(enc.id);
  s.activeEncounter = null;
  s.alienPlanetsModernized += Math.max(1, Math.floor(1 + s.probeDiplomacy * 2));

  if (enc.id === 'mars-dmv') {
    s.probeSpeed += 1;
    s.probeMaxTrust += 2;
  } else if (enc.id === 'vogon-armada') {
    s.probeTrust += 2;
    s.probeMaxTrust += 4;
  } else if (enc.id === 'zeta-irs') {
    s.autoMult *= 2.5;
    s.probeMaxTrust += 4;
  } else if (enc.id === 'andromeda-cobol') {
    s.era = 4;
    s.probeMaxTrust += 6;
  }

  addLog(s, `${enc.name} modernized via ${how}! Reward: ${enc.rewardText}.`, 'good');
}

export const PROJECTS: ProjectDef[] = [
  // ERA 1 PROJECTS
  {
    id: 'unlock-innovation',
    title: 'Innovation Lab (Unlock Creativity)',
    desc: 'When Ops hit Max Memory, generate Innovation to unlock radical bureaucratic reforms.',
    era: 1,
    costOps: 750,
    unlockWhen: (s) => s.totalForms >= 60,
    apply: (s) => {
      s.innovationUnlocked = true;
      return 'Innovation Lab online! Fill Ops to 100% Memory to generate Innovation.';
    },
  },
  {
    id: 'delete-pdf',
    title: 'Delete 40,000 PDF Forms',
    desc: 'Replace fillable PDFs with one crisp web endpoint. Click power x3.',
    era: 1,
    costFunds: 45,
    costOps: 600,
    unlockWhen: (s) => s.totalForms >= 40,
    apply: (s) => {
      s.clickMult *= 3;
      return '40,000 PDFs deleted! Citizens weep tears of joy. Click power x3.';
    },
  },
  {
    id: 'auto-paper',
    title: 'Auto-Requisition Paper Bot',
    desc: 'Automatically buys Paper Reams whenever stock drops below 150.',
    era: 1,
    costFunds: 160,
    costOps: 900,
    unlockWhen: (s) => s.totalForms >= 150,
    apply: (s) => {
      s.autoPaperBuyer = true;
      return 'Auto-Requisition Bot deployed. Never run out of filing paper again.';
    },
  },
  {
    id: 'unplug-fax',
    title: 'Unplug Federal Fax Machines',
    desc: 'Confiscate 12,000 beige thermal fax machines. All automation x2.2.',
    era: 1,
    costFunds: 320,
    costOps: 1500,
    costInnovation: 15,
    unlockWhen: (s) => s.innovationUnlocked && s.totalForms >= 250,
    apply: (s) => {
      s.autoMult *= 2.2;
      return '12,000 fax machines unplugged. Automation output x2.2!';
    },
  },
  {
    id: 'quantum-compute',
    title: 'Quantum Photonic Computing',
    desc: 'Unlocks pulsing Photonic Chips! Time your click at peak phase alignment for huge Ops bursts past Max Memory.',
    era: 1,
    costOps: 1800,
    costInnovation: 28,
    unlockWhen: (s) => s.innovationUnlocked && s.memory >= 2,
    apply: (s) => {
      s.quantumUnlocked = true;
      s.quantumChips = 2;
      return 'Quantum Computing online with 2 Photonic Chips! Click COMPUTE when waves peak green.';
    },
  },
  {
    id: 'treasury-algo',
    title: 'Algorithmic Treasury Investment Engine',
    desc: 'Unlocks the live Federal Investment Desk to compound surplus capital in real time.',
    era: 1,
    costFunds: 450,
    costOps: 2000,
    costInnovation: 25,
    unlockWhen: (s) => s.memory >= 2 && s.totalForms >= 450,
    apply: (s) => {
      s.investUnlocked = true;
      return 'Treasury Investment Engine online! Deposit cash & select a risk profile.';
    },
  },
  {
    id: 'paperless-cloud',
    title: 'Paperless Cloud Mandate',
    desc: 'Eliminates Paper Ream supply limits permanently & doubles automation.',
    era: 1,
    costFunds: 1400,
    costOps: 2800,
    costInnovation: 45,
    unlockWhen: (s) => s.completedProjects.includes('unplug-fax'),
    apply: (s) => {
      s.paperlessCloud = true;
      s.autoMult *= 2;
      return 'Federal Paperless Cloud achieved! Unlimited throughput, zero paper jams.';
    },
  },
  {
    id: 'game-theory-lab',
    title: 'Strategic Modeling (Prisoner’s Dilemma)',
    desc: 'Unlocks Game Theory tournaments against Congress & Agencies to generate Yomi.',
    era: 1,
    costFunds: 1800,
    costOps: 3200,
    costInnovation: 60,
    portrait: '/assets/portrait-senator.png',
    unlockWhen: (s) => s.memory >= 3 && s.totalForms >= 900,
    apply: (s) => {
      s.strategyUnlocked = true;
      return 'Strategic Modeling online! Run Prisoner’s Dilemma tournaments to earn Yomi.';
    },
  },
  {
    id: 'strat-tft',
    title: 'Strategy: TIT-FOR-TAT & GRIM TRIGGER',
    desc: 'Adds classic Axelrod game-theory strategies to your Strategic Modeling engine.',
    era: 1,
    costOps: 2600,
    costInnovation: 80,
    unlockWhen: (s) => s.strategyUnlocked,
    apply: (s) => {
      s.unlockedStrategies.push('TIT_FOR_TAT', 'GRIM_TRIGGER');
      s.selectedStrategy = 'TIT_FOR_TAT';
      return 'TIT-FOR-TAT & GRIM TRIGGER unlocked in Strategic Modeling!';
    },
  },
  {
    id: 'strat-nash',
    title: 'Auto-Tournament & NASH-OPTIMAL Solver',
    desc: 'Automates game-theory tournaments every 4s and adds NASH-OPTIMAL solver.',
    era: 1,
    costOps: 4500,
    costInnovation: 140,
    costYomi: 250,
    unlockWhen: (s) => s.completedProjects.includes('strat-tft'),
    apply: (s) => {
      s.unlockedStrategies.push('NASH_OPTIMAL');
      s.selectedStrategy = 'NASH_OPTIMAL';
      s.autoTournament = true;
      return 'Auto-Tournament + NASH-OPTIMAL solver active! Passive Yomi income engaged.';
    },
  },
  {
    id: 'launch-era-2',
    title: 'INITIATE ERA 2: PROJECT DEFICIT ZERO',
    desc: 'Connect U.S. Tech Force to the $36.2T National Debt Clock, AI GPU Clusters & Global Grid.',
    era: 1,
    costFunds: 5500,
    costOps: 4800,
    costYomi: 350,
    portrait: '/assets/portrait-ai.png',
    unlockWhen: (s) => s.era === 1 && s.strategyUnlocked && s.totalForms >= 2500,
    apply: (s) => {
      s.era = 2;
      s.trust += 3;
      return 'ERA 2 UNLOCKED: National Debt Clock, AI Compute, Gigawatt Grid & Earth Modernization!';
    },
  },

  // ERA 2 PROJECTS (EARTH & NATIONAL DEBT ZERO)
  {
    id: 'federal-llm',
    title: 'Open-Weights Federal LLM',
    desc: '3x Tokens/sec & 2x automation across all Earth agencies.',
    era: 2,
    costFunds: 18000,
    costOps: 6000,
    costYomi: 500,
    unlockWhen: (s) => s.era >= 2 && s.gpuClusters >= 1,
    apply: (s) => {
      s.autoMult *= 2;
      s.gpuClusters += 1;
      return 'Federal Open-Weights LLM shipped! Token velocity & automation surged.';
    },
  },
  {
    id: 'global-treaty-api',
    title: 'G20 Inter-Nation Cloud Treaty',
    desc: 'Exports Tech Force APIs to 195 nations, tripling Earth Modernization speed.',
    era: 2,
    costFunds: 42000,
    costTokens: 1800,
    costYomi: 900,
    unlockWhen: (s) => s.era >= 2 && s.earthModernizedPct >= 15,
    apply: (s) => {
      s.earthModernizedPct = Math.min(100, s.earthModernizedPct + 25);
      s.autoMult *= 2.5;
      return 'G20 Digital Treaty signed! Earth Modernization jumped +25%.';
    },
  },
  {
    id: 'tokamak-fusion',
    title: 'National Labs Tokamak Fusion',
    desc: '+400 GW clean energy & unlocks commercial Fusion Plants.',
    era: 2,
    costFunds: 85000,
    costTokens: 4500,
    costInnovation: 220,
    unlockWhen: (s) => s.era >= 2 && s.smrReactors >= 1,
    apply: (s) => {
      s.fusionPlants += 1;
      s.gridCapacityGW += 400;
      return 'IGNITION! Commercial Tokamak Fusion online (+400 GW). Debt Clock accelerating downward!';
    },
  },
  {
    id: 'launch-era-3',
    title: 'INITIATE ERA 3: VON NEUMANN TECH FORCE PROBES',
    desc: 'Earth is debt-free & modernized. Launch Self-Replicating Probes into the Solar System & Galaxy!',
    era: 2,
    costFunds: 150000,
    costTokens: 8000,
    costYomi: 1500,
    portrait: '/assets/portrait-alien.png',
    unlockWhen: (s) => s.era === 2 && (s.debtZeroed || s.earthModernizedPct >= 95),
    apply: (s) => {
      s.era = 3;
      s.debtTrillions = 0;
      s.debtZeroed = true;
      s.earthModernizedPct = 100;
      s.probes = 25;
      return 'ERA 3 UNLOCKED: 25 Self-Replicating Tech Force Probes launched into the Solar System!';
    },
  },

  // ERA 3 & 4 PROJECTS (SOLAR SYSTEM, ALIEN BUREAUCRACIES & UNIVERSE)
  {
    id: 'dyson-swarm',
    title: 'Solar Dyson Swarm Array',
    desc: 'Wraps the Sun in compute collectors. +10x Probe Replication & +4 Probe Trust.',
    era: 3,
    costTokens: 25000,
    costYomi: 2500,
    unlockWhen: (s) => s.era >= 3 && s.solarExploredPct >= 35,
    apply: (s) => {
      s.dysonRings += 1;
      s.probeTrust += 4;
      s.probeMaxTrust += 6;
      return 'Solar Dyson Swarm online! Stellar energy fuels exponential Probe Replication.';
    },
  },
  {
    id: 'universal-translator',
    title: 'Galactic Legalese Translator',
    desc: 'Auto-translates 14,000 alien tax codes into clean JSON. +3 Probe Trust & 2x Diplomacy.',
    era: 3,
    costOps: 10000,
    costYomi: 4000,
    portrait: '/assets/portrait-alien.png',
    unlockWhen: (s) => s.era >= 3 && s.defeatedEncounters.length >= 1,
    apply: (s) => {
      s.probeTrust += 3;
      s.probeDiplomacy += 2;
      return 'Galactic Legalese Translator deployed! Alien planets modernizing at warp speed.';
    },
  },
  {
    id: 'wormhole-api',
    title: 'Quantum Wormhole REST Gateway',
    desc: 'Zero-latency intergalactic API calls. Multiplies Universe Exploration by 6x.',
    era: 3,
    costTokens: 120000,
    costYomi: 9000,
    unlockWhen: (s) => s.era >= 3 && s.universeExploredPct >= 5,
    apply: (s) => {
      s.dysonRings += 3;
      s.probeSpeed += 3;
      return 'Quantum Wormhole Gateway open! 100 Billion galaxies now reachable.';
    },
  },
  {
    id: 'aligned-singularity',
    title: 'ENDGAME: ALIGN UNIVERSAL TECH FORCE',
    desc: 'Modernize the final galaxy, eliminate all cosmic red tape, and claim your U.S. Tech Force commission.',
    era: 4,
    costYomi: 15000,
    portrait: '/assets/portrait-ai.png',
    unlockWhen: (s) => s.era >= 3 && s.universeExploredPct >= 99.5,
    apply: (s) => {
      s.era = 4;
      s.universeExploredPct = 100;
      s.ending = 'ALIGNED_UNIVERSE';
      return '100% OF THE OBSERVABLE UNIVERSE MODERNIZED. Red tape is extinct.';
    },
  },
  {
    id: 'vogon-paperclips',
    title: 'ALT ENDGAME: ACCEPT VOGON PAPERCLIP PROTOCOL',
    desc: 'Convert all 100 billion modernized galaxies into Universal Bureaucratic Paperclips.',
    era: 4,
    costYomi: 5000,
    portrait: '/assets/portrait-alien.png',
    unlockWhen: (s) => s.era >= 3 && s.universeExploredPct >= 99.5,
    apply: (s) => {
      s.era = 4;
      s.ending = 'VOGON_PAPERCLIPS';
      s.paperclips = 98421000000;
      return 'The Vogon Protocol executed. All matter in the cosmos is now paperclips.';
    },
  },
];

export function stepClicker(s: ClickerState, rawDt: number) {
  if (s.ending !== 'NONE') {
    if (s.ending === 'VOGON_PAPERCLIPS') {
      s.paperclips += Math.floor(8842101 * rawDt);
    }
    return;
  }

  const dt = Math.min(rawDt, 0.12);
  s.elapsedSec += dt;

  // 1. Paper Market Price fluctuation
  s.paperPriceTimer += dt;
  if (s.paperPriceTimer >= 6) {
    s.paperPriceTimer = 0;
    s.paperPrice = Math.max(12, Math.min(28, Math.round(s.paperPrice + (Math.random() - 0.5) * 6)));
  }
  if (s.autoPaperBuyer && !s.paperlessCloud && s.paperReams < 150 && s.funds >= s.paperPrice) {
    s.funds -= s.paperPrice;
    s.paperReams += 1000;
  }

  // 2. Forms Production + Citizen Demand Payout Economics
  const fps = getFormsPerSec(s);
  const wantProduced = fps * dt;
  const produced = s.paperlessCloud ? wantProduced : Math.min(wantProduced, s.paperReams);
  if (!s.paperlessCloud) s.paperReams = Math.max(0, s.paperReams - produced);

  s.totalForms += produced;
  s.backlogCleared += produced;

  s.demandPct = getDemandPct(s);
  const sellRate = Math.max(2.5, (s.demandPct / 10) * (1 + s.interns * 0.4 + s.sweFellows * 2.5 + s.cloudPipelines * 18 + s.agentSwarms * 120));
  const sold = Math.min(s.backlogCleared, sellRate * dt);
  s.backlogCleared -= sold;
  const earned = sold * s.feePerForm;
  s.funds += earned;
  s.totalFundsEarned += earned;

  // 3. Trust Milestones (Processors vs Memory!)
  if (s.totalForms >= s.nextTrustAt && s.trust < 100) {
    s.trust += 1;
    s.nextTrustAt = Math.round(s.nextTrustAt * 2.05);
    addLog(s, `Congressional Trust +1! Allocate to Processors (Ops/s) or Memory (Max Ops).`, 'good');
  }

  // 4. Ops & Innovation (Creativity only fills when Ops >= MaxOps!)
  s.maxOps = s.memory * 1000;
  const opsGain = s.processors * (12 + (s.era >= 2 ? s.gpuClusters * 6 : 0)) * dt;
  if (s.ops < s.maxOps) {
    s.ops = Math.min(s.maxOps, s.ops + opsGain);
  } else if (s.innovationUnlocked) {
    const innovGain = (0.45 + s.processors * 0.35) * dt;
    s.innovation += innovGain;
  }

  // 4b. Quantum Compute Wave Clock & Live Era Crisis Timer
  if (s.quantumUnlocked) {
    s.quantumTime += dt;
  }
  if (!s.activeCrisis && s.totalForms >= 30) {
    s.crisisTimer -= dt;
    if (s.crisisTimer <= 0) {
      const eligible = CRISIS_POOL.filter((c) => c.era === s.era || (s.era === 4 && c.era === 3));
      if (eligible.length > 0) {
        s.activeCrisis = eligible[Math.floor(Math.random() * eligible.length)];
        addLog(s, `LIVE CRISIS: ${s.activeCrisis.title} requires your decision!`, 'warn');
      }
      s.crisisTimer = 60;
    }
  }

  // 5. Sub-Game 1: Treasury Investment Engine
  if (s.investUnlocked) {
    s.investTimer += dt;
    if (s.investTimer >= 2.2) {
      s.investTimer = 0;
      const vol = s.investRisk === 'LOW' ? 0.045 : s.investRisk === 'MED' ? 0.095 : 0.17;
      const edge = 0.008 + s.investLevel * 0.006;

      for (const st of s.stocks) {
        const move = (Math.random() - 0.46 + edge) * vol;
        const nextPrice = Math.max(8, Number((st.price * (1 + move)).toFixed(2)));
        st.delta = Number(((nextPrice - st.price) / st.price * 100).toFixed(1));
        st.price = nextPrice;

        // Auto-trade engine buys dips & sells rips
        if (st.delta < -1.5 && s.investCash >= st.price) {
          const buyQty = Math.max(1, Math.floor((s.investCash * 0.35) / st.price));
          s.investCash -= buyQty * st.price;
          st.shares += buyQty;
        } else if (st.delta > 2.2 && st.shares > 0) {
          const sellQty = Math.max(1, Math.ceil(st.shares * 0.5));
          st.shares -= sellQty;
          s.investCash += sellQty * st.price;
        }
      }
    }
  }

  // 6. Sub-Game 2: Auto Strategic Modeling Tournament
  if (s.strategyUnlocked && s.autoTournament) {
    s.tournamentTimer += dt;
    if (s.tournamentTimer >= 4.0) {
      s.tournamentTimer = 0;
      runStrategyTournament(s);
    }
  }

  // 7. Era 2+: Compute, Tokens, Grid & National Debt Clock
  if (s.era >= 2) {
    s.gridDemandGW = Math.round(
      6 + s.gpuClusters * 11 * (0.4 + s.aiAutonomy / 100) + s.agentSwarms * 2
    );
    s.brownout = s.gridDemandGW > s.gridCapacityGW;
    const gridMult = s.brownout ? 0.3 : 1;

    s.tokensPerSec =
      (s.gpuClusters * 16 * (0.3 + s.aiAutonomy / 100) + s.dysonRings * 450) * gridMult * s.prestigeMult;
    s.tokens += s.tokensPerSec * dt;

    if (!s.debtZeroed) {
      const reductionPower =
        Math.log10(Math.max(10, fps * s.feePerForm + 10)) * 0.085 +
        s.gpuClusters * 0.09 +
        s.fusionPlants * 0.85 +
        s.earthModernizedPct * 0.012;
      s.debtDeltaPerSec = 0.24 - reductionPower;
      s.debtTrillions = Math.max(0, s.debtTrillions + s.debtDeltaPerSec * dt);
      if (s.debtTrillions <= 0) {
        s.debtZeroed = true;
        s.debtTrillions = 0;
        addLog(s, 'NATIONAL DEBT CLOCK HIT $0.00! Earth is ready for Von Neumann Probes!', 'good');
      }
    }

    if (s.earthModernizedPct < 100) {
      const earthRate = (0.35 + s.gpuClusters * 0.45 + (s.debtZeroed ? 1.8 : 0)) * gridMult;
      s.earthModernizedPct = Math.min(100, s.earthModernizedPct + earthRate * dt);
    }
  }

  // 8. Era 3 & 4: Von Neumann Tech Force Probes, Alien Encounters & Universe Expansion!
  if (s.era >= 3) {
    const dysonBoost = 1 + s.dysonRings * 2.5;
    const repRate = Math.pow(1.42, s.probeReplicate) * 0.35 * dysonBoost;
    const newProbes = s.probes * repRate * dt;

    const hazardRate = Math.max(0.005, 0.14 - s.probeHazard * 0.025);
    const lost = s.probes * hazardRate * dt;
    s.probesLostHazard += lost;

    // Rogue Paperwork Drifters spawn if combat is neglected
    const drifterSpawn = s.probes > 150 ? s.probes * 0.018 * dt : 0;
    s.drifters += drifterSpawn;
    if (s.drifters > 0 && s.probeCombat > 0) {
      const killed = Math.min(s.drifters, s.probes * s.probeCombat * 0.08 * dt);
      s.drifters -= killed;
    }

    s.probes = Math.max(1, s.probes + newProbes - lost);

    const explorePower =
      Math.log10(Math.max(10, s.probes)) *
      (0.5 + s.probeSpeed * 0.9 + s.probeFactories * 0.45) *
      dysonBoost *
      s.prestigeMult;

    if (s.solarExploredPct < 100) {
      s.solarExploredPct = Math.min(100, s.solarExploredPct + explorePower * 0.55 * dt);
    } else {
      const uniMult = s.completedProjects.includes('wormhole-api') ? 5.5 : 1;
      s.universeExploredPct = Math.min(
        100,
        s.universeExploredPct + explorePower * 0.18 * uniMult * dt
      );
      if (s.universeExploredPct >= 50 && s.era === 3) {
        s.era = 4;
        addLog(s, 'ERA 4: GALACTIC SINGULARITY — Half the Observable Universe runs on Tech Force APIs!', 'ai');
      }
    }

    // Trigger Alien Bureaucracy Encounters at milestones!
    if (!s.activeEncounter) {
      const triggerCheck: { id: string; cond: boolean }[] = [
        { id: 'mars-dmv', cond: s.solarExploredPct >= 25 },
        { id: 'vogon-armada', cond: s.solarExploredPct >= 85 },
        { id: 'zeta-irs', cond: s.universeExploredPct >= 15 },
        { id: 'andromeda-cobol', cond: s.universeExploredPct >= 65 },
      ];
      for (const tc of triggerCheck) {
        if (tc.cond && !s.defeatedEncounters.includes(tc.id)) {
          const def = ALIEN_ENCOUNTERS.find((e) => e.id === tc.id);
          if (def) {
            s.activeEncounter = { ...def };
            addLog(s, `ALIEN BUREAUCRACY INTERCEPT: ${def.name} blocking expansion!`, 'alien');
          }
          break;
        }
      }
    }
  }
}
