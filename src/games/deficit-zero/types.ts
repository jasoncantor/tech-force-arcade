export type AgencyId = 'irs' | 'fda' | 'sba' | 'doe' | 'dod' | 'si';

export type TechTier = 0 | 1 | 2 | 3;

export interface AgencyState {
  id: AgencyId;
  name: string;
  shortName: string;
  role: string;
  sprite: string;
  // Normalized map position (0..1) on the isometric D.C. canvas
  nx: number;
  ny: number;
  accent: string;
  techTier: TechTier;
  deregLevel: number; // 0..2
  aiAutonomy: number; // 0..100 slider (unlocked at tier >= 2)
  backlog: number; // 0..100 clogged packets outside building
  morale: number; // 0..100 (below 25 = Work-to-Rule slowdown!)
  workToRule: boolean;
  outageTimer: number;
  incomingRate: number;
  throughputRate: number;
  tokensPerSec: number;
  gwDemand: number;
  gdpBoost: number;
}

export interface BridgeDef {
  id: string;
  from: AgencyId;
  to: AgencyId;
  name: string;
  desc: string;
  costB: number; // billions
  built: boolean;
  color: string;
}

export interface CrisisChoice {
  label: string;
  sublabel: string;
  effect: (state: DeficitGameState) => string;
}

export interface CrisisModalData {
  id: string;
  kind: 'HEARING' | 'HALLUCINATION' | 'BUDGET' | 'OUTAGE';
  title: string;
  speaker: string;
  portrait: string;
  dialogue: string;
  choices: CrisisChoice[];
}

export interface VisualPacket {
  id: number;
  from: AgencyId;
  to: AgencyId;
  t: number; // 0..1 progress along pipe
  speed: number;
  color: string;
  isToken?: boolean;
}

export interface TickerItem {
  id: number;
  text: string;
  tone: 'good' | 'warn' | 'bad' | 'info';
}

export type DeficitPhase =
  | 'TITLE'
  | 'PLAYING'
  | 'VICTORY_SURPLUS'
  | 'VICTORY_ALIGNED_SI'
  | 'GAMEOVER_DEFAULT'
  | 'GAMEOVER_UNALIGNED_SI';

export type StartingEra = 'MODERN' | 'DOTCOM' | 'CRISIS_2008';

export interface DeficitGameState {
  phase: DeficitPhase;
  era: StartingEra;
  paused: boolean;
  speed: 1 | 2;

  // Macro Economy & The Boss Fight: National Debt Clock
  debtTrillions: number; // e.g., 36.200 ($T)
  debtDeltaPerSec: number; // positive = red (growing), negative = green (shrinking!)
  gdpTrillions: number; // e.g., 29.4 ($T)
  gdpGrowthPct: number; // annualized %
  debtToGdpPct: number; // hits 160% = Default Collapse!
  bondYieldPct: number; // spikes as debt-to-GDP climbs
  budgetB: number; // Modernization budget in $Billions
  approvalPct: number; // 0..100

  // Time
  year: number; // e.g., 2026.0
  elapsedSec: number;
  lastBudgetYear: number;

  // Act 2: Tokens & Physical Energy Grid
  tokensPerSec: number;
  tokenCapacityPerSec: number;
  gridCapacityGW: number;
  gridDemandGW: number;
  brownoutActive: boolean;
  smrCount: number;
  interconnectCount: number;
  fusionProgress: number; // 0..100
  fusionUnlocked: boolean;

  // Act 3: Superintelligence Endgame
  siProgress: number; // 0..100
  siAlignment: number; // 0..100
  alignmentTax: boolean;
  yoloMode: boolean;

  // Entities
  agencies: Record<AgencyId, AgencyState>;
  bridges: BridgeDef[];
  selectedAgency: AgencyId;
  packets: VisualPacket[];
  activeCrisis: CrisisModalData | null;
  crisisCooldown: number;
  ticker: TickerItem[];
  score: number;
  upgradesCompleted: number;
  hearingsSurvived: number;
  uid: number;
}
