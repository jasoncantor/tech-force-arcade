import {
  CRISIS_DECK,
  DEREG_COSTS,
  ERA_CONFIG,
  TECH_TIER_NAMES,
  TECH_UPGRADE_COSTS,
  createInitialAgencies,
  createInitialBridges,
} from './data';
import type {
  AgencyId,
  DeficitGameState,
  StartingEra,
  TickerItem,
} from './types';

const AGENCY_IDS: AgencyId[] = ['irs', 'fda', 'sba', 'doe', 'dod', 'si'];

function pushTicker(
  state: DeficitGameState,
  text: string,
  tone: TickerItem['tone'] = 'info'
) {
  state.uid += 1;
  state.ticker.unshift({ id: state.uid, text, tone });
  if (state.ticker.length > 8) state.ticker.pop();
}

export function createDeficitState(
  era: StartingEra = 'MODERN',
  startPlaying = false
): DeficitGameState {
  const cfg = ERA_CONFIG[era];
  const agencies = createInitialAgencies();
  const bridges = createInitialBridges();
  const debtToGdpPct = (cfg.debtT / cfg.gdpT) * 100;

  return {
    phase: startPlaying ? 'PLAYING' : 'TITLE',
    era,
    paused: false,
    speed: 1,

    debtTrillions: cfg.debtT,
    debtDeltaPerSec: 0.045,
    gdpTrillions: cfg.gdpT,
    gdpGrowthPct: 1.8,
    debtToGdpPct,
    bondYieldPct: 4.4,
    budgetB: cfg.budgetB,
    approvalPct: 62,

    year: cfg.year,
    elapsedSec: 0,
    lastBudgetYear: cfg.year,

    tokensPerSec: 0,
    tokenCapacityPerSec: 120,
    gridCapacityGW: 52,
    gridDemandGW: 34,
    brownoutActive: false,
    smrCount: 0,
    interconnectCount: 0,
    fusionProgress: 0,
    fusionUnlocked: false,

    siProgress: 0,
    siAlignment: 66,
    alignmentTax: false,
    yoloMode: false,

    agencies,
    bridges,
    selectedAgency: 'irs',
    packets: [],
    activeCrisis: null,
    crisisCooldown: 24,
    ticker: [
      {
        id: 1,
        text: 'WELCOME TO DEFICIT ZERO: Modernize COBOL agencies, wire pipelines, and outrun the National Debt Clock.',
        tone: 'info',
      },
    ],
    score: 0,
    upgradesCompleted: 0,
    hearingsSurvived: 0,
    uid: 10,
  };
}

function hasBridge(state: DeficitGameState, id: string): boolean {
  return state.bridges.some((b) => b.id === id && b.built);
}

export function getEnergyDiscount(state: DeficitGameState): number {
  return hasBridge(state, 'irs-doe') ? 0.7 : 1.0;
}

export function upgradeAgencyTech(state: DeficitGameState, id: AgencyId): boolean {
  const a = state.agencies[id];
  if (a.techTier >= 3) return false;
  const nextTier = (a.techTier + 1) as 1 | 2 | 3;
  const cost = TECH_UPGRADE_COSTS[nextTier];
  if (state.budgetB < cost) return false;

  state.budgetB -= cost;
  a.techTier = nextTier;
  a.backlog = Math.max(0, a.backlog - 24);
  // Moving fast causes mild bureaucratic friction
  a.morale = Math.max(12, a.morale - 11);
  if (nextTier === 2 && a.aiAutonomy === 0) {
    a.aiAutonomy = 35;
  }
  if (nextTier === 3 && a.aiAutonomy < 65) {
    a.aiAutonomy = 65;
  }
  state.upgradesCompleted += 1;
  state.score += 450 * nextTier;
  pushTicker(
    state,
    `${a.shortName} upgraded to ${TECH_TIER_NAMES[nextTier]}! Throughput surging.`,
    'good'
  );
  return true;
}

export function deregulateAgency(state: DeficitGameState, id: AgencyId): boolean {
  const a = state.agencies[id];
  if (a.deregLevel >= 2) return false;
  const cost = DEREG_COSTS[a.deregLevel];
  if (state.budgetB < cost) return false;

  state.budgetB -= cost;
  a.deregLevel += 1;
  a.backlog = Math.max(0, a.backlog - 28);
  a.morale = Math.max(10, a.morale - 14);
  state.upgradesCompleted += 1;
  state.score += 380;
  pushTicker(
    state,
    `${a.shortName} red tape slashed (Level ${a.deregLevel})! Paperwork collapsed.`,
    'good'
  );
  return true;
}

export function setAgencyAutonomy(state: DeficitGameState, id: AgencyId, val: number) {
  const a = state.agencies[id];
  if (a.techTier < 2) return;
  a.aiAutonomy = Math.max(0, Math.min(100, Math.round(val)));
}

export function boostMorale(state: DeficitGameState, id: AgencyId): boolean {
  const cost = 6;
  if (state.budgetB < cost) return false;
  const a = state.agencies[id];
  state.budgetB -= cost;
  a.morale = Math.min(100, a.morale + 36);
  a.workToRule = false;
  a.outageTimer = 0;
  pushTicker(state, `${a.shortName} Town Hall & Reskilling complete! Morale restored.`, 'info');
  return true;
}

export function buildBridge(state: DeficitGameState, bridgeId: string): boolean {
  const b = state.bridges.find((br) => br.id === bridgeId);
  if (!b || b.built) return false;
  if (state.budgetB < b.costB) return false;

  state.budgetB -= b.costB;
  b.built = true;
  if (b.id === 'doe-dod') {
    state.gridCapacityGW += 24;
    state.tokenCapacityPerSec += 140;
  }
  state.upgradesCompleted += 1;
  state.score += 750;
  pushTicker(state, `INTER-AGENCY BRIDGE LIVE: ${b.name}!`, 'good');
  return true;
}

export function buildInterconnect(state: DeficitGameState): boolean {
  const cost = Math.round(12 * getEnergyDiscount(state));
  if (state.budgetB < cost) return false;
  state.budgetB -= cost;
  state.interconnectCount += 1;
  state.gridCapacityGW += 18;
  state.score += 320;
  pushTicker(state, `HV Grid Interconnect commissioned (+18 GW national capacity).`, 'good');
  return true;
}

export function buildSmr(state: DeficitGameState): boolean {
  const cost = Math.round(20 * getEnergyDiscount(state));
  if (state.budgetB < cost) return false;
  state.budgetB -= cost;
  state.smrCount += 1;
  state.gridCapacityGW += 36;
  state.debtTrillions += 0.25; // Upfront capital debt hit
  state.score += 550;
  pushTicker(
    state,
    `Small Modular Nuclear Reactor #${state.smrCount} online (+36 GW baseload power)!`,
    'good'
  );
  return true;
}

export function fundFusion(state: DeficitGameState): boolean {
  if (state.fusionUnlocked) return false;
  const cost = Math.round(24 * getEnergyDiscount(state));
  if (state.budgetB < cost) return false;
  state.budgetB -= cost;
  state.fusionProgress = Math.min(100, state.fusionProgress + 25);
  state.score += 650;
  if (state.fusionProgress >= 100) {
    state.fusionUnlocked = true;
    state.gridCapacityGW += 500;
    state.tokenCapacityPerSec += 9999;
    pushTicker(
      state,
      'FUSION IGNITION ACHIEVED! +500 GW near-zero-cost energy & infinite Token capacity!',
      'good'
    );
  } else {
    pushTicker(state, `Fusion R&D milestone reached (${state.fusionProgress}%).`, 'info');
  }
  return true;
}

export function toggleAlignmentTax(state: DeficitGameState) {
  state.alignmentTax = !state.alignmentTax;
  if (state.alignmentTax) state.yoloMode = false;
  pushTicker(
    state,
    state.alignmentTax
      ? 'SI Alignment Tax ENABLED: Guardrails strengthening (+Alignment/sec).'
      : 'SI Alignment Tax paused.',
    'info'
  );
}

export function toggleYoloMode(state: DeficitGameState) {
  state.yoloMode = !state.yoloMode;
  if (state.yoloMode) state.alignmentTax = false;
  pushTicker(
    state,
    state.yoloMode
      ? 'WARNING: YOLO MODE ACTIVE! SI guardrails ripped off — 2.6x speed, Alignment dropping!'
      : 'YOLO Mode disabled.',
    state.yoloMode ? 'bad' : 'info'
  );
}

export function resolveCrisis(state: DeficitGameState, choiceIdx: number) {
  if (!state.activeCrisis) return;
  const choice = state.activeCrisis.choices[choiceIdx];
  if (choice) {
    const msg = choice.effect(state);
    pushTicker(state, msg, 'info');
    state.score += 300;
  }
  state.activeCrisis = null;
  state.crisisCooldown = 28;
}

export function stepDeficitGame(state: DeficitGameState, rawDt: number) {
  if (state.phase !== 'PLAYING' || state.paused || state.activeCrisis) return;

  const dt = Math.min(rawDt, 0.05) * state.speed;
  state.elapsedSec += dt;
  // 12 seconds = 1 fiscal year
  state.year += dt / 12;

  // 1. Compute Energy Demand, Tokens, and Agency Throughput
  let totalTokens = 0;
  let totalGwDemand = 0;
  let totalGdpBoost = 0;
  let totalBacklogPenalty = 0;

  const irsSba = hasBridge(state, 'irs-sba');
  const fdaSba = hasBridge(state, 'fda-sba');
  const dodSi = hasBridge(state, 'dod-si');

  for (const id of AGENCY_IDS) {
    const a = state.agencies[id];

    if (a.outageTimer > 0) a.outageTimer = Math.max(0, a.outageTimer - dt);

    // Passive morale recovery toward 60 when not pushed hard
    if (a.morale < 55 && !a.workToRule) {
      a.morale = Math.min(55, a.morale + dt * 0.6);
    }
    a.workToRule = a.morale < 25;

    // Tokens burned by AI Autonomy (exponential curve!)
    const autonomyFrac = a.techTier >= 2 ? a.aiAutonomy / 100 : 0;
    a.tokensPerSec =
      a.techTier >= 2 ? Math.round(12 * Math.pow(autonomyFrac * 3.2, 1.8) + a.techTier * 8) : 0;
    totalTokens += a.tokensPerSec;

    // Physical GW Demand per agency
    a.gwDemand =
      3 +
      a.techTier * 4.5 +
      (a.techTier >= 2 ? autonomyFrac * 14 : 0) +
      (id === 'si' ? state.siProgress * 0.25 : 0);
    totalGwDemand += a.gwDemand;
  }

  state.tokensPerSec = Math.round(totalTokens);
  state.gridDemandGW = Math.round(totalGwDemand);
  state.brownoutActive = !state.fusionUnlocked && state.gridDemandGW > state.gridCapacityGW;

  const gridFactor = state.brownoutActive ? 0.45 : 1.0;
  if (state.brownoutActive) {
    state.approvalPct = Math.max(5, state.approvalPct - dt * 2.2);
  } else {
    state.approvalPct = Math.min(100, state.approvalPct + dt * 0.4);
  }

  // Now calculate each agency's live throughput, backlog, and GDP boost
  for (const id of AGENCY_IDS) {
    const a = state.agencies[id];
    const baseThroughput = 10 + a.techTier * 14 + a.deregLevel * 9;
    const aiMult = a.techTier >= 2 ? 1 + (a.aiAutonomy / 100) * 1.45 : 1;
    const moraleMult = a.workToRule ? 0.3 : 0.75 + (a.morale / 100) * 0.35;
    const outageMult = a.outageTimer > 0 ? 0.15 : 1;

    a.throughputRate = baseThroughput * aiMult * moraleMult * outageMult * (a.techTier >= 2 ? gridFactor : 1);
    const netFlow = a.incomingRate - a.throughputRate;
    a.backlog = Math.max(0, Math.min(100, a.backlog + netFlow * dt * 0.45));

    // Backlog drag vs modernized throughput boost
    const backlogDrag = (a.backlog / 100) * 0.85;
    totalBacklogPenalty += backlogDrag;

    const tierGdp = a.techTier * 0.9 + a.deregLevel * 0.65 + (a.techTier >= 2 ? (a.aiAutonomy / 100) * 1.4 : 0);
    a.gdpBoost = Math.max(0, tierGdp * (a.workToRule ? 0.35 : 1) * (a.techTier >= 2 ? gridFactor : 1));
    totalGdpBoost += a.gdpBoost;
  }

  // Inter-Agency Bridge Bonuses
  const bridgeGdpBonus = (irsSba ? 1.5 : 0) + (fdaSba ? 1.9 : 0) + (state.fusionUnlocked ? 4.5 : 0);
  const yoloGdpBonus = state.yoloMode ? 3.5 : 0;

  // 2. Macro Economy & The National Debt Clock!
  state.gdpGrowthPct = Math.max(
    -1.5,
    1.6 + totalGdpBoost * 0.62 + bridgeGdpBonus + yoloGdpBonus - totalBacklogPenalty * 0.75 - (state.brownoutActive ? 2.4 : 0)
  );
  state.gdpTrillions += state.gdpTrillions * (state.gdpGrowthPct / 100) * (dt / 12);

  // Bond yields spike dangerously as Debt-to-GDP approaches 160%!
  state.debtToGdpPct = (state.debtTrillions / state.gdpTrillions) * 100;
  state.bondYieldPct = Math.max(2.5, 3.6 + Math.max(0, state.debtToGdpPct - 105) * 0.14);

  // Federal Revenue vs Interest + Entitlements (tuned for a 3-5 min 3-act arc!)
  const irsBonus = 1 + state.agencies.irs.techTier * 0.08 + state.agencies.irs.deregLevel * 0.04;
  const annualRevenueT = state.gdpTrillions * 0.198 * irsBonus + Math.max(0, state.gdpGrowthPct - 2.2) * 0.42;
  const annualInterestT = state.debtTrillions * (state.bondYieldPct / 100) * 0.55;
  const annualBaseSpendT = state.gdpTrillions * 0.192 + (state.alignmentTax ? 0.25 : 0);
  const annualDeficitT = annualInterestT + annualBaseSpendT - annualRevenueT;

  state.debtDeltaPerSec = annualDeficitT / 14;
  state.debtTrillions = Math.max(0, state.debtTrillions + state.debtDeltaPerSec * dt);
  state.debtToGdpPct = (state.debtTrillions / state.gdpTrillions) * 100;

  // Passive Modernization Budget trickle from IRS efficiency + GDP
  const budgetIncomePerSec =
    2.4 + state.agencies.irs.techTier * 1.1 + (state.debtDeltaPerSec < 0 ? 2.5 : 0);
  state.budgetB += budgetIncomePerSec * dt;

  // 3. Act 3: Superintelligence R&D & Alignment Race
  const siAgency = state.agencies.si;
  if (siAgency.techTier >= 1 || state.tokensPerSec > 35 || dodSi) {
    const baseSiRate =
      (siAgency.techTier * 0.55 +
        (state.tokensPerSec / 140) * 0.65 +
        (dodSi ? 1.1 : 0)) *
      (state.brownoutActive ? 0.25 : 1);
    const mult = state.yoloMode ? 2.5 : state.alignmentTax ? 0.72 : 1.0;
    state.siProgress = Math.min(100, state.siProgress + baseSiRate * mult * dt);

    if (state.alignmentTax) {
      state.siAlignment = Math.min(100, state.siAlignment + 2.4 * dt);
    } else if (state.yoloMode) {
      state.siAlignment = Math.max(0, state.siAlignment - 3.8 * dt);
    } else {
      // Slight natural drift downward if average AI autonomy is super high
      const avgAuto =
        AGENCY_IDS.reduce((acc, k) => acc + state.agencies[k].aiAutonomy, 0) / AGENCY_IDS.length;
      if (avgAuto > 65) {
        state.siAlignment = Math.max(0, state.siAlignment - 0.8 * dt);
      }
    }
  }

  // 4. Visual Glowing Packets along pipes!
  if (Math.random() < dt * 7.5) {
    const activePipes: Array<{ from: AgencyId; to: AgencyId; color: string; isToken?: boolean }> = [
      { from: 'irs', to: 'si', color: '#10b981' },
      { from: 'fda', to: 'si', color: '#38bdf8' },
      { from: 'sba', to: 'irs', color: '#facc15' },
      { from: 'doe', to: 'si', color: '#fb923c' },
      { from: 'dod', to: 'irs', color: '#f43f5e' },
    ];
    for (const br of state.bridges) {
      if (br.built) {
        activePipes.push({ from: br.from, to: br.to, color: br.color, isToken: true });
        activePipes.push({ from: br.to, to: br.from, color: br.color, isToken: true });
      }
    }
    const pick = activePipes[Math.floor(Math.random() * activePipes.length)];
    state.uid += 1;
    state.packets.push({
      id: state.uid,
      from: pick.from,
      to: pick.to,
      t: 0,
      speed: pick.isToken ? 0.65 : 0.32 + state.agencies[pick.from].techTier * 0.14,
      color: state.agencies[pick.from].backlog > 68 ? '#ef4444' : pick.color,
      isToken: pick.isToken,
    });
  }

  for (let i = state.packets.length - 1; i >= 0; i--) {
    const pk = state.packets[i];
    pk.t += pk.speed * dt;
    if (pk.t >= 1) state.packets.splice(i, 1);
  }

  // 5. Random Crisis Cards & Subcommittee Hearings
  state.crisisCooldown -= dt;
  if (state.crisisCooldown <= 0) {
    const pool = CRISIS_DECK.filter((c) => {
      if (c.kind === 'HALLUCINATION') return state.tokensPerSec > 45;
      return true;
    });
    const pick = pool[Math.floor(Math.random() * pool.length)];
    state.activeCrisis = pick;
  }

  // 6. Score accumulation
  state.score += Math.round((state.gdpGrowthPct * 4 + (state.debtDeltaPerSec < 0 ? 35 : 0)) * dt);

  // 7. Win / Loss Triggers!
  if (state.siProgress >= 100) {
    if (state.siAlignment >= 60) {
      state.phase = 'VICTORY_ALIGNED_SI';
      state.debtDeltaPerSec = -2.4;
      state.score += 5000;
    } else {
      state.phase = 'GAMEOVER_UNALIGNED_SI';
    }
    return;
  }

  if (state.debtTrillions <= 0.01 || (state.debtDeltaPerSec < -0.08 && state.debtToGdpPct < 88)) {
    state.phase = 'VICTORY_SURPLUS';
    state.score += 4500;
    return;
  }

  if (state.debtToGdpPct >= 160) {
    state.phase = 'GAMEOVER_DEFAULT';
  }
}
