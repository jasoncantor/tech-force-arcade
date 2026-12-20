import type { AgencyId, AgencyState, BridgeDef, CrisisModalData, StartingEra } from './types';

export const TECH_TIER_NAMES = [
  '1970s COBOL & Fax',
  'Cloud APIs & Pipelines',
  'AI Copilots (Tokens)',
  'Full Agentic Swarm',
] as const;

export const TECH_UPGRADE_COSTS = [0, 14, 28, 48] as const; // $B
export const DEREG_COSTS = [10, 22] as const; // $B

export const ERA_CONFIG: Record<
  StartingEra,
  { label: string; year: number; debtT: number; gdpT: number; budgetB: number; desc: string }
> = {
  MODERN: {
    label: '2026 MODERN DAY',
    year: 2026,
    debtT: 36.2,
    gdpT: 29.5,
    budgetB: 32,
    desc: '122% Debt-to-GDP. Legacy COBOL everywhere. Outrun compounding interest before 160% Default.',
  },
  CRISIS_2008: {
    label: '2008 CRASH',
    year: 2008,
    debtT: 11.4,
    gdpT: 14.7,
    budgetB: 26,
    desc: 'Lower starting debt, sluggish growth, fragile approval. Modernize early before deficits snowball.',
  },
  DOTCOM: {
    label: '1997 DOT-COM BOOM',
    year: 1997,
    debtT: 5.4,
    gdpT: 8.6,
    budgetB: 24,
    desc: 'Speedrun sandbox! Classic 90s fax bureaucracy — race to Deficit Zero in record years.',
  },
};

export function createInitialAgencies(): Record<AgencyId, AgencyState> {
  return {
    irs: {
      id: 'irs',
      name: 'IRS & TREASURY',
      shortName: 'IRS / TREAS',
      role: 'Tax Revenue & Federal Payment Rails',
      sprite: '/assets/bldg-irs.png',
      nx: 0.22,
      ny: 0.34,
      accent: '#10b981',
      techTier: 0,
      deregLevel: 0,
      aiAutonomy: 0,
      backlog: 52,
      morale: 68,
      workToRule: false,
      outageTimer: 0,
      incomingRate: 18,
      throughputRate: 12,
      tokensPerSec: 0,
      gwDemand: 5,
      gdpBoost: 0,
    },
    fda: {
      id: 'fda',
      name: 'FDA & PATENT OFFICE',
      shortName: 'FDA / USPTO',
      role: 'Biotech Approvals & IP Throughput',
      sprite: '/assets/bldg-fda.png',
      nx: 0.50,
      ny: 0.23,
      accent: '#38bdf8',
      techTier: 0,
      deregLevel: 0,
      aiAutonomy: 0,
      backlog: 64,
      morale: 62,
      workToRule: false,
      outageTimer: 0,
      incomingRate: 16,
      throughputRate: 10,
      tokensPerSec: 0,
      gwDemand: 4,
      gdpBoost: 0,
    },
    sba: {
      id: 'sba',
      name: 'SBA & COMMERCE',
      shortName: 'SBA / COMM',
      role: 'Startup Permits & Private GDP Engine',
      sprite: '/assets/bldg-sba.png',
      nx: 0.78,
      ny: 0.34,
      accent: '#facc15',
      techTier: 0,
      deregLevel: 0,
      aiAutonomy: 0,
      backlog: 48,
      morale: 74,
      workToRule: false,
      outageTimer: 0,
      incomingRate: 17,
      throughputRate: 12,
      tokensPerSec: 0,
      gwDemand: 4,
      gdpBoost: 0,
    },
    doe: {
      id: 'doe',
      name: 'DEPT. OF ENERGY',
      shortName: 'DOE / GRID',
      role: 'Gigawatt Power, SMRs & Fusion Permits',
      sprite: '/assets/bldg-doe.png',
      nx: 0.24,
      ny: 0.69,
      accent: '#fb923c',
      techTier: 0,
      deregLevel: 0,
      aiAutonomy: 0,
      backlog: 58,
      morale: 66,
      workToRule: false,
      outageTimer: 0,
      incomingRate: 15,
      throughputRate: 10,
      tokensPerSec: 0,
      gwDemand: 3,
      gdpBoost: 0,
    },
    dod: {
      id: 'dod',
      name: 'DoD & DARPA',
      shortName: 'DoD / DARPA',
      role: 'Compute Clusters & Cyber Defense',
      sprite: '/assets/bldg-dod.png',
      nx: 0.76,
      ny: 0.69,
      accent: '#f43f5e',
      techTier: 0,
      deregLevel: 0,
      aiAutonomy: 0,
      backlog: 42,
      morale: 70,
      workToRule: false,
      outageTimer: 0,
      incomingRate: 14,
      throughputRate: 11,
      tokensPerSec: 0,
      gwDemand: 8,
      gdpBoost: 0,
    },
    si: {
      id: 'si',
      name: 'NATIONAL LABS // SI CORE',
      shortName: 'NATL LABS SI',
      role: 'Superintelligence R&D & Alignment',
      sprite: '/assets/bldg-si.png',
      nx: 0.50,
      ny: 0.53,
      accent: '#c084fc',
      techTier: 0,
      deregLevel: 0,
      aiAutonomy: 0,
      backlog: 22,
      morale: 82,
      workToRule: false,
      outageTimer: 0,
      incomingRate: 10,
      throughputRate: 9,
      tokensPerSec: 0,
      gwDemand: 10,
      gdpBoost: 0,
    },
  };
}

export function createInitialBridges(): BridgeDef[] {
  return [
    {
      id: 'irs-sba',
      from: 'irs',
      to: 'sba',
      name: 'IRS ↔ SBA Instant Grants',
      desc: 'Startups verified in 2 days instead of 2 years. +1.4% GDP growth & -30% SBA backlog.',
      costB: 16,
      built: false,
      color: '#10b981',
    },
    {
      id: 'fda-sba',
      from: 'fda',
      to: 'sba',
      name: 'FDA ↔ Patent Fast-Track',
      desc: 'Links biotech trials directly to USPTO commercialization. +1.8% GDP growth.',
      costB: 20,
      built: false,
      color: '#38bdf8',
    },
    {
      id: 'doe-dod',
      from: 'doe',
      to: 'dod',
      name: 'DOE ↔ DARPA HV Interconnect',
      desc: 'Dedicated gigawatt power rail to federal GPU farms. +24 GW Grid Capacity & +40% Token cap.',
      costB: 22,
      built: false,
      color: '#fb923c',
    },
    {
      id: 'dod-si',
      from: 'dod',
      to: 'si',
      name: 'DARPA ↔ National Labs SI Bus',
      desc: 'Pipes federal compute & tokens straight into Superintelligence R&D (2.2x SI speed).',
      costB: 28,
      built: false,
      color: '#c084fc',
    },
    {
      id: 'irs-doe',
      from: 'irs',
      to: 'doe',
      name: 'Treasury ↔ DOE Nuclear Bonds',
      desc: 'Streamlines SMR & Fusion financing. Cuts Energy infrastructure costs by 30%.',
      costB: 18,
      built: false,
      color: '#facc15',
    },
  ];
}

export const CRISIS_DECK: CrisisModalData[] = [
  {
    id: 'hearing-api',
    kind: 'HEARING',
    title: 'SENATE SUBCOMMITTEE HEARING',
    speaker: 'SEN. HENDERSON (AGE 84)',
    portrait: '/assets/portrait-senator.png',
    dialogue:
      '"Young engineer, my staff printed out 400 pages of your \'API.\' Is this API currently sitting inside the Wi-Fi, and why did you unplug our perfectly good 1974 fax machines?!"',
    choices: [
      {
        label: '"Think of it like an automated postal highway, Senator — saves $14B/yr."',
        sublabel: '+$18B Budget · +6% Approval · +8 Morale',
        effect: (s) => {
          s.budgetB += 18;
          s.approvalPct = Math.min(100, s.approvalPct + 6);
          Object.values(s.agencies).forEach((a) => (a.morale = Math.min(100, a.morale + 8)));
          s.hearingsSurvived += 1;
          return 'Subcommittee applauded! +$18B Modernization Grant unlocked.';
        },
      },
      {
        label: '"Respectfully, COBOL is older than your grandson. Sign the bill."',
        sublabel: '+$28B Budget · -12% Approval · -12 Morale',
        effect: (s) => {
          s.budgetB += 28;
          s.approvalPct = Math.max(5, s.approvalPct - 12);
          Object.values(s.agencies).forEach((a) => (a.morale = Math.max(10, a.morale - 12)));
          s.hearingsSurvived += 1;
          return 'Clip went viral on X! Huge +$28B budget, but bureaucrats are furious.';
        },
      },
    ],
  },
  {
    id: 'hearing-tokens',
    kind: 'HEARING',
    title: 'CONGRESSIONAL AI OVERSIGHT',
    speaker: 'SEN. HENDERSON (AGE 84)',
    portrait: '/assets/portrait-senator.png',
    dialogue:
      '"Your dashboard says we are burning 500,000 \'Tokens\' per second! Are we spending taxpayer quarters at Chuck E. Cheese?!"',
    choices: [
      {
        label: '"Tokens are AI compute units — each one clears 100 permit forms in milliseconds."',
        sublabel: '+$16B Budget · +10% SI Alignment',
        effect: (s) => {
          s.budgetB += 16;
          s.siAlignment = Math.min(100, s.siAlignment + 10);
          s.hearingsSurvived += 1;
          return 'Clear testimony! +$16B granted and +10% SI Alignment confidence.';
        },
      },
      {
        label: '"Yes Senator, and we need two nuclear reactors to run the skee-ball machines."',
        sublabel: '+12 GW Emergency Grid Waiver · -8% Approval',
        effect: (s) => {
          s.gridCapacityGW += 12;
          s.approvalPct = Math.max(5, s.approvalPct - 8);
          s.hearingsSurvived += 1;
          return 'Confused Senate accidentally passed a +12 GW emergency grid waiver!';
        },
      },
    ],
  },
  {
    id: 'hallucination-irs',
    kind: 'HALLUCINATION',
    title: 'AGENTIC AI HALLUCINATION ALERT',
    speaker: 'FEDERAL AI MONITOR',
    portrait: '/assets/portrait-ai.png',
    dialogue:
      'High AI Autonomy triggered a rogue batch: an IRS agentic workflow emailed 40,000 citizens a tax refund of "-$400" and subpoenaed a Golden Retriever.',
    choices: [
      {
        label: 'Deploy Verification Guardrails (-$12B Budget)',
        sublabel: '+8% SI Alignment · Clears Backlog · +5% Approval',
        effect: (s) => {
          s.budgetB = Math.max(0, s.budgetB - 12);
          s.siAlignment = Math.min(100, s.siAlignment + 8);
          s.approvalPct = Math.min(100, s.approvalPct + 5);
          s.agencies.irs.backlog = Math.max(0, s.agencies.irs.backlog - 20);
          return 'Guardrails patched! Hallucinations contained (+8% SI Alignment).';
        },
      },
      {
        label: 'Ship a Hotfix in Prod & Keep Autonomy Maxed',
        sublabel: 'Free · -10% SI Alignment · -8% Approval',
        effect: (s) => {
          s.siAlignment = Math.max(5, s.siAlignment - 10);
          s.approvalPct = Math.max(5, s.approvalPct - 8);
          return 'Hotfix deployed. Throughput stayed maxed, but AI Alignment dropped -10%.';
        },
      },
    ],
  },
  {
    id: 'budget-showdown',
    kind: 'BUDGET',
    title: 'ANNUAL CONGRESSIONAL BUDGET CYCLE',
    speaker: 'APPROPRIATIONS COMMITTEE',
    portrait: '/assets/portrait-senator.png',
    dialogue:
      'Congress is finalizing this fiscal year\'s modernization package. Where do you direct the $24B emergency federal allocation?',
    choices: [
      {
        label: 'Fund Tech Force Engineering Corps (+$24B Modernization Cash)',
        sublabel: '+$24B Budget immediately',
        effect: (s) => {
          s.budgetB += 24;
          return '+$24B Modernization Budget secured for agency upgrades.';
        },
      },
      {
        label: 'Emergency Grid & Nuclear Permitting Fast-Track',
        sublabel: '+22 GW Grid Capacity · +18% Fusion R&D',
        effect: (s) => {
          s.gridCapacityGW += 22;
          s.fusionProgress = Math.min(100, s.fusionProgress + 18);
          return 'Energy fast-track passed! +22 GW grid capacity & +18% Fusion R&D.';
        },
      },
      {
        label: 'Federal Workforce Reskilling & Town Halls',
        sublabel: 'Restores +35 Morale across all 6 agencies · +8% Approval',
        effect: (s) => {
          Object.values(s.agencies).forEach((a) => {
            a.morale = Math.min(100, a.morale + 35);
            a.workToRule = false;
          });
          s.approvalPct = Math.min(100, s.approvalPct + 8);
          return 'Bureaucratic inertia crushed! All agencies energized (+35 Morale).';
        },
      },
    ],
  },
];
