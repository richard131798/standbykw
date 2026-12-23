/**
 * StandbyKW Core NEC Article 702 Generator Sizing, Motor Surge, Fuel & ATS Math Engine
 * Pure TypeScript (zero DOM dependencies) so both browser UI and Node verification scripts share one source of truth.
 */

export type FuelSource = 'ng' | 'lp';
export type CoolingClass = 'Air-Cooled' | 'Liquid-Cooled';

export interface AcTonnageSpec {
  tons: number;
  label: string;
  runningKw: number;
  typicalLra: number;
  typicalRla: number;
}

export const AC_TONNAGE_TABLE: AcTonnageSpec[] = [
  { tons: 0, label: 'No Central AC', runningKw: 0, typicalLra: 0, typicalRla: 0 },
  { tons: 2.0, label: '2.0-Ton Central AC', runningKw: 2.2, typicalLra: 58, typicalRla: 11 },
  { tons: 2.5, label: '2.5-Ton Central AC', runningKw: 2.8, typicalLra: 68, typicalRla: 13 },
  { tons: 3.0, label: '3.0-Ton Central AC', runningKw: 3.3, typicalLra: 79, typicalRla: 16 },
  { tons: 3.5, label: '3.5-Ton Central AC', runningKw: 3.9, typicalLra: 92, typicalRla: 19 },
  { tons: 4.0, label: '4.0-Ton Central AC', runningKw: 4.5, typicalLra: 109, typicalRla: 22 },
  { tons: 5.0, label: '5.0-Ton Central AC', runningKw: 5.6, typicalLra: 134, typicalRla: 27 },
];

export interface StandbyLoadInput {
  homeSqFt: number;
  fuel: FuelSource;
  acTons: number; // 0, 2, 2.5, 3, 3.5, 4, 5
  customAcLra?: number; // optional explicit nameplate LRA override
  softStarter?: boolean; // Micro-Air / Hyper soft starter reduces effective starting kW from 0.65 to 0.35 factor
  secondAcTons?: number; // optional second central AC unit (running load; staggered start)
  hasWellPump?: boolean; // 1.5 kW running, 2.5x starting multiplier
  hasSumpPump?: boolean; // 0.8 kW running, 2.5x starting multiplier
  hasElectricWaterHeater?: boolean; // 4.5 kW resistive
  hasElectricDryer?: boolean; // 5.4 kW resistive
  hasElectricRange?: boolean; // 4.0 kW NEC 702 diversified running demand
  hasHeatPumpAux?: boolean; // 10.0 kW auxiliary heat strips (lockout candidate)
  hasEvCharger?: boolean; // 7.2 kW Level 2 EVSE (load-shed candidate)
  extraContinuousKw?: number; // medical, pool pump, server rack, shop loads
  altitudeFt?: number; // -3.5% per 1,000 ft above sea level
  ambientTempF?: number; // -1% per 10°F above 77°F
  servicePanelAmps?: 100 | 150 | 200 | 400;
  wholeHouseCoverage?: boolean;
}

export interface StandbySizingResult {
  fuel: FuelSource;
  baseEssentialKw: number;
  hvacRunningKw: number;
  applianceRunningKw: number;
  continuousRunningKw: number;
  acLraUsed: number;
  acStartDemandKw: number;
  wellPumpStartKw: number;
  largestMotorSurgeAdderKw: number;
  largestMotorSource: string;
  peakDemandKw: number;
  designTargetKw: number;
  altitudeDeratePct: number;
  ambientDeratePct: number;
  totalSiteDerateFactor: number;
  requiredSiteFuelKw: number; // kW needed on selected fuel at sea level / 77°F
  equivalentLpClassKw: number; // equivalent LP nameplate rating for comparing air-cooled classes
  recommendedTierKw: number; // standard standby kW class (LP-rated class for air-cooled, or 30/38 liquid-cooled)
  coolingRecommendation: CoolingClass;
  exceedsAirCooledCeiling: boolean;
  loadShedModulesSuggested: number;
  recommendedAtsAmps: number;
  recommendedAtsLabel: string;
  generatorAmps240V: number;
  softStarterKwSaved: number;
  estimatedHalfLoadNgCfh: number;
  estimatedHalfLoadLpGph: number;
  tank500RuntimeHours: number;
  warnings: string[];
}

export const STANDARD_STANDBY_TIERS_LP = [10, 12.5, 14, 18, 20, 22, 24, 26, 30, 38] as const;

/** Typical Natural Gas output ratio relative to LP rating on air-cooled V-twin standby engines */
export const NG_TO_LP_RATIO = 0.885;
/** Effective starting factor for LRA × 240V without soft starter (35% voltage dip tolerance) */
export const STANDARD_LRA_FACTOR = 0.65;
/** Effective starting factor for LRA × 240V with active electronic soft starter */
export const SOFT_STARTER_LRA_FACTOR = 0.35;
/** Well pump submersible motor starting multiplier */
export const WELL_PUMP_START_MULTIPLIER = 2.5;
/** Air-cooled residential standby practical ceiling on LP (kW) */
export const AIR_COOLED_CEILING_LP_KW = 26;
/** Air-cooled practical ceiling on Natural Gas (kW) — Kohler 26RCA / Briggs 26kW reach 24kW NG, Generac 26kW is 22.5kW NG */
export const AIR_COOLED_CEILING_NG_KW = 24;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function lookupAcSpec(tons: number): AcTonnageSpec {
  const exact = AC_TONNAGE_TABLE.find((a) => a.tons === tons);
  if (exact) return exact;
  if (tons <= 0) return AC_TONNAGE_TABLE[0];
  return {
    tons,
    label: `${tons}-Ton Central AC`,
    runningKw: round1(tons * 1.12),
    typicalLra: Math.round(tons * 26.8),
    typicalRla: Math.round(tons * 5.4),
  };
}

/**
 * Primary NEC Article 702 Residential Standby Generator Sizing Calculator
 */
export function calculateGeneratorSize(input: StandbyLoadInput): StandbySizingResult {
  const sqFt = Math.max(600, Math.min(12000, Number(input.homeSqFt) || 2200));
  const fuel: FuelSource = input.fuel === 'lp' ? 'lp' : 'ng';
  const altitudeFt = Math.max(0, Math.min(10000, Number(input.altitudeFt) || 0));
  const ambientTempF = Math.max(32, Math.min(125, Number(input.ambientTempF) || 77));
  const serviceAmps = input.servicePanelAmps || 200;
  const wholeHouse = input.wholeHouseCoverage !== false;

  // 1. Base essential circuits (general lighting, fridge/freezer, furnace blower, Wi-Fi/electronics, microwave/outlets)
  // NEC 702 diversified residential baseline: 2.2 kW minimum + 0.55 kW per 1,000 sq ft above 1,000 sq ft
  const baseEssentialKw = round2(2.2 + Math.max(0, (sqFt - 1000) / 1000) * 0.55);

  // 2. HVAC continuous running load
  const ac1 = lookupAcSpec(Number(input.acTons) || 0);
  const ac2 = lookupAcSpec(Number(input.secondAcTons) || 0);
  const hvacRunningKw = round2(ac1.runningKw + ac2.runningKw + (input.hasHeatPumpAux ? 10.0 : 0));

  // 3. Dedicated major appliances & pumps (continuous running kW)
  const wellRunningKw = input.hasWellPump ? 1.5 : 0;
  const sumpRunningKw = input.hasSumpPump ? 0.8 : 0;
  const waterHeaterKw = input.hasElectricWaterHeater ? 4.5 : 0;
  const dryerKw = input.hasElectricDryer ? 5.4 : 0;
  const rangeKw = input.hasElectricRange ? 4.0 : 0; // diversified residential running average
  const evKw = input.hasEvCharger ? 7.2 : 0;
  const extraKw = Math.max(0, Number(input.extraContinuousKw) || 0);

  const applianceRunningKw = round2(
    wellRunningKw + sumpRunningKw + waterHeaterKw + dryerKw + rangeKw + evKw + extraKw
  );
  const continuousRunningKw = round2(baseEssentialKw + hvacRunningKw + applianceRunningKw);

  // 4. Largest motor starting surge (NEC 702 single-largest motor start on top of running baseline)
  const acLraUsed =
    ac1.tons > 0
      ? Math.max(25, Math.min(220, Number(input.customAcLra) > 0 ? Number(input.customAcLra) : ac1.typicalLra))
      : 0;
  const lraFactor = input.softStarter ? SOFT_STARTER_LRA_FACTOR : STANDARD_LRA_FACTOR;
  const acStartStandardKw = acLraUsed > 0 ? round2(((acLraUsed * 240) / 1000) * STANDARD_LRA_FACTOR) : 0;
  const acStartDemandKw = acLraUsed > 0 ? round2(((acLraUsed * 240) / 1000) * lraFactor) : 0;
  const softStarterKwSaved = acLraUsed > 0 ? round2(acStartStandardKw - ((acLraUsed * 240) / 1000) * SOFT_STARTER_LRA_FACTOR) : 0;
  const acSurgeAdder = Math.max(0, round2(acStartDemandKw - ac1.runningKw));

  const wellPumpStartKw = input.hasWellPump ? round2(wellRunningKw * WELL_PUMP_START_MULTIPLIER) : 0;
  const wellSurgeAdder = input.hasWellPump ? round2(wellPumpStartKw - wellRunningKw) : 0;

  const sumpStartKw = input.hasSumpPump ? round2(sumpRunningKw * 2.5) : 0;
  const sumpSurgeAdder = input.hasSumpPump ? round2(sumpStartKw - sumpRunningKw) : 0;

  let largestMotorSurgeAdderKw = 0;
  let largestMotorSource = 'None (resistive / electronic loads only)';
  if (acSurgeAdder >= wellSurgeAdder && acSurgeAdder >= sumpSurgeAdder && acSurgeAdder > 0) {
    largestMotorSurgeAdderKw = acSurgeAdder;
    largestMotorSource = `${ac1.label} (${acLraUsed} LRA${input.softStarter ? ', soft starter active' : ''})`;
  } else if (wellSurgeAdder >= sumpSurgeAdder && wellSurgeAdder > 0) {
    largestMotorSurgeAdderKw = wellSurgeAdder;
    largestMotorSource = 'Submersible Well Pump (2.5× start)';
  } else if (sumpSurgeAdder > 0) {
    largestMotorSurgeAdderKw = sumpSurgeAdder;
    largestMotorSource = 'Sump / Sewage Pump (2.5× start)';
  }

  // Peak simultaneous demand (running + largest motor starting adder)
  const peakDemandKw = round2(continuousRunningKw + largestMotorSurgeAdderKw);
  // Maintain at least 20% running reserve headroom so engine runs comfortably in 50–80% efficiency band
  const designTargetKw = round2(Math.max(continuousRunningKw * 1.2, peakDemandKw));

  // 5. Altitude (-3.5% per 1,000 ft) & Ambient Temperature (-1% per 10°F above 77°F) derating
  const altitudeDeratePct = round1(Math.min(35, (altitudeFt / 1000) * 3.5));
  const ambientDeratePct = ambientTempF > 77 ? round1(Math.min(15, ((ambientTempF - 77) / 10) * 1.0)) : 0;
  const totalSiteDerateFactor = round2(Math.max(0.55, (1 - altitudeDeratePct / 100) * (1 - ambientDeratePct / 100)));

  // Generator nameplate required on the chosen fuel before site derating
  const requiredSiteFuelKw = round1(designTargetKw / totalSiteDerateFactor);
  // Convert to LP nameplate tier for comparing standard 10–26kW air-cooled models
  const equivalentLpClassKw = fuel === 'ng' ? round1(requiredSiteFuelKw / NG_TO_LP_RATIO) : requiredSiteFuelKw;

  // Check if load exceeds largest air-cooled standby unit (26kW LP / 24kW NG)
  const exceedsAirCooledCeiling =
    fuel === 'ng' ? requiredSiteFuelKw > AIR_COOLED_CEILING_NG_KW : requiredSiteFuelKw > AIR_COOLED_CEILING_LP_KW;

  // Smart load-shedding module count if homeowner wants to stay inside 24–26kW air-cooled envelope
  let loadShedModulesSuggested = 0;
  if (exceedsAirCooledCeiling) {
    const ceilingKw = fuel === 'ng' ? 22.5 : 26.0;
    const excessKw = Math.max(0, requiredSiteFuelKw - ceilingKw);
    loadShedModulesSuggested = Math.min(8, Math.max(1, Math.ceil(excessKw / 4.5)));
  } else if (
    wholeHouse &&
    (input.hasHeatPumpAux || input.hasEvCharger || (input.secondAcTons && input.secondAcTons > 0)) &&
    requiredSiteFuelKw >= 19
  ) {
    loadShedModulesSuggested = 1;
  }

  // Standard tier pick
  let recommendedTierKw = 38;
  for (const tier of STANDARD_STANDBY_TIERS_LP) {
    const tierEffectiveKw = fuel === 'ng' ? (tier >= 30 ? tier * 0.9 : tier * NG_TO_LP_RATIO) : tier;
    if (tierEffectiveKw >= requiredSiteFuelKw) {
      recommendedTierKw = tier;
      break;
    }
  }
  const coolingRecommendation: CoolingClass = recommendedTierKw > 26 ? 'Liquid-Cooled' : 'Air-Cooled';

  // 6. Transfer switch recommendation
  let recommendedAtsAmps = 200;
  let recommendedAtsLabel = '200A Service-Entrance Rated ATS (Whole-House)';
  if (!wholeHouse && recommendedTierKw <= 14) {
    recommendedAtsAmps = 100;
    recommendedAtsLabel = '100A 16-Circuit Essential-Loads ATS';
  } else if (serviceAmps === 100) {
    recommendedAtsAmps = 100;
    recommendedAtsLabel = '100A Service-Entrance Rated ATS';
  } else if (serviceAmps === 400) {
    recommendedAtsAmps = 400;
    recommendedAtsLabel = 'Dual 200A SE-ATS (400A Split-Bus Service)';
  } else {
    recommendedAtsAmps = 200;
    recommendedAtsLabel = '200A Service-Entrance Rated ATS (Whole-House)';
  }

  const generatorAmps240V = round1((requiredSiteFuelKw * 1000) / 240);

  // 7. Quick fuel burn snapshot at 50% load of recommended tier
  const fuelEst = calculateFuelConsumption({
    ratedKw: recommendedTierKw,
    loadPct: 50,
    fuel,
    propaneTankGal: 500,
  });

  // 8. Engineering warnings
  const warnings: string[] = [];
  if (acLraUsed >= 115 && !input.softStarter) {
    warnings.push(
      `High AC inrush (${acLraUsed} LRA = ${acStartStandardKw} kW effective start). Installing a soft starter cuts starting demand by ${softStarterKwSaved} kW and often lets you drop one full generator size.`
    );
  }
  if (fuel === 'ng' && requiredSiteFuelKw >= 19) {
    warnings.push(
      `Natural Gas derating applies: a 22kW LP unit drops to ~19.5kW on NG, and a 26kW Generac drops to 22.5kW NG (Kohler 26RCA / Briggs 26kW deliver 24kW NG). Confirm gas meter capacity (~${fuelEst.ngCfh100} CFH at 100% load).`
    );
  }
  if (exceedsAirCooledCeiling) {
    warnings.push(
      `Demand (${requiredSiteFuelKw} kW on ${fuel.toUpperCase()}) exceeds the 26kW air-cooled ceiling. Either add ${loadShedModulesSuggested} Smart Load-Shedding Module(s) (SMM) on a 24–26kW unit, or step up to a 30kW+ liquid-cooled generator (e.g., Kohler 30RCLA).`
    );
  }
  if (altitudeFt >= 3000) {
    warnings.push(
      `Elevation derating at ${altitudeFt.toLocaleString()} ft reduces available engine output by ${altitudeDeratePct}% (-3.5% per 1,000 ft).`
    );
  }

  return {
    fuel,
    baseEssentialKw,
    hvacRunningKw,
    applianceRunningKw,
    continuousRunningKw,
    acLraUsed,
    acStartDemandKw,
    wellPumpStartKw,
    largestMotorSurgeAdderKw,
    largestMotorSource,
    peakDemandKw,
    designTargetKw,
    altitudeDeratePct,
    ambientDeratePct,
    totalSiteDerateFactor,
    requiredSiteFuelKw,
    equivalentLpClassKw,
    recommendedTierKw,
    coolingRecommendation,
    exceedsAirCooledCeiling,
    loadShedModulesSuggested,
    recommendedAtsAmps,
    recommendedAtsLabel,
    generatorAmps240V,
    softStarterKwSaved,
    estimatedHalfLoadNgCfh: fuelEst.ngCfh50,
    estimatedHalfLoadLpGph: fuelEst.lpGph50,
    tank500RuntimeHours: fuelEst.runtimeHours,
    warnings,
  };
}

export interface FuelConsumptionInput {
  ratedKw: number; // e.g., 14, 18, 22, 24, 26, 30
  loadPct?: number; // 25..100, default 50
  fuel: FuelSource;
  propaneTankGal?: number; // 250, 500, 1000 (80% usable fill)
  lpPricePerGal?: number; // default $2.85/gal
  ngPricePerTherm?: number; // default $1.45/therm (1 therm ≈ 100 CF)
}

export interface FuelConsumptionResult {
  ratedKw: number;
  loadPct: number;
  activeLoadKw: number;
  lpGph50: number;
  lpGph100: number;
  lpGphSelected: number;
  ngCfh50: number;
  ngCfh100: number;
  ngCfhSelected: number;
  btuPerHourSelected: number;
  propaneTankGal: number;
  usableTankGal: number; // 80% fill limit
  runtimeHours: number;
  runtimeDays: number;
  hourlyCostUsd: number;
  dailyCostUsd: number;
  minGasPipeNote: string;
}

/**
 * Natural Gas (CFH) & Liquid Propane (GPH) Fuel Consumption + Propane Tank Runtime Calculator
 * Calibrated against Generac Guardian / Kohler RCA air-cooled V-twin & 30RCLA fuel curves.
 */
export function calculateFuelConsumption(input: FuelConsumptionInput): FuelConsumptionResult {
  const ratedKw = Math.max(8, Math.min(60, Number(input.ratedKw) || 22));
  const loadPct = Math.max(20, Math.min(100, Number(input.loadPct) || 50));
  const tankGal = Math.max(100, Math.min(2000, Number(input.propaneTankGal) || 500));
  const lpPrice = Math.max(0.5, Number(input.lpPricePerGal) || 2.85);
  const ngPrice = Math.max(0.3, Number(input.ngPricePerTherm) || 1.45);

  // Empirical standby engine fuel burn curve (no-load overhead ~32% + linear load slope)
  // Validated at 22kW: 50% ≈ 2.48 GPH LP / 225 CFH NG; 100% ≈ 3.72 GPH LP / 338 CFH NG
  const burnAtFraction = (frac: number) => {
    const effectiveFactor = 0.34 + 0.66 * frac; // accounts for parasitic engine friction + alternator losses
    const btuPerHr = ratedKw * 15500 * effectiveFactor;
    const lpGph = round2(btuPerHr / 91500);
    const ngCfh = Math.round(btuPerHr / 1000);
    return { btuPerHr: Math.round(btuPerHr), lpGph, ngCfh };
  };

  const b50 = burnAtFraction(0.5);
  const b100 = burnAtFraction(1.0);
  const bSel = burnAtFraction(loadPct / 100);

  const usableTankGal = Math.round(tankGal * 0.8);
  const runtimeHours = round1(usableTankGal / bSel.lpGph);
  const runtimeDays = round1(runtimeHours / 24);

  const hourlyCostUsd =
    input.fuel === 'lp' ? round2(bSel.lpGph * lpPrice) : round2((bSel.ngCfh / 100) * ngPrice);
  const dailyCostUsd = round2(hourlyCostUsd * 24);

  const minGasPipeNote =
    b100.ngCfh >= 300
      ? 'Requires 1-1/4" to 1-1/2" schedule-40 black iron (or 2 PSI elevated pressure line) and a 425+ CFH utility meter.'
      : b100.ngCfh >= 220
      ? 'Requires minimum 1" to 1-1/4" pipe run (depending on distance from meter) and a 250–425 CFH utility meter.'
      : 'Typically served by 3/4" to 1" gas line on runs under 30 ft; verify pressure drop stays >= 5" WC at full load.';

  return {
    ratedKw,
    loadPct,
    activeLoadKw: round1((ratedKw * loadPct) / 100),
    lpGph50: b50.lpGph,
    lpGph100: b100.lpGph,
    lpGphSelected: bSel.lpGph,
    ngCfh50: b50.ngCfh,
    ngCfh100: b100.ngCfh,
    ngCfhSelected: bSel.ngCfh,
    btuPerHourSelected: bSel.btuPerHr,
    propaneTankGal: tankGal,
    usableTankGal,
    runtimeHours,
    runtimeDays,
    hourlyCostUsd,
    dailyCostUsd,
    minGasPipeNote,
  };
}

export interface AcLraSurgeInput {
  lra: number; // Locked Rotor Amps from outdoor condenser nameplate
  voltageV?: number; // default 240
  baseRunningKw?: number; // other house loads already running when AC kicks on
  fuel?: FuelSource;
}

export interface AcLraSurgeResult {
  lra: number;
  voltageV: number;
  lockedRotorKva: number;
  standardStartKw: number; // 0.65 factor
  softStarterStartKw: number; // 0.35 factor
  kwSavedBySoftStarter: number;
  softStarterPeakLraEst: number; // ~35% of nameplate LRA
  totalPeakStandardKw: number;
  totalPeakSoftStarterKw: number;
  minGeneratorKwStandard: number; // LP-class tier
  minGeneratorKwSoftStart: number; // LP-class tier
  dropsGeneratorTier: boolean;
}

/**
 * Central AC Locked Rotor Amps (LRA) Starting Surge & Soft-Starter Reduction Calculator
 */
export function calculateAcLraSurge(input: AcLraSurgeInput): AcLraSurgeResult {
  const lra = Math.max(20, Math.min(220, Number(input.lra) || 109));
  const voltageV = Math.max(208, Math.min(250, Number(input.voltageV) || 240));
  const baseRunningKw = Math.max(0, Math.min(25, Number(input.baseRunningKw) || 5.0));
  const fuel: FuelSource = input.fuel === 'lp' ? 'lp' : 'ng';

  const lockedRotorKva = round2((lra * voltageV) / 1000);
  const standardStartKw = round2(lockedRotorKva * STANDARD_LRA_FACTOR);
  const softStarterStartKw = round2(lockedRotorKva * SOFT_STARTER_LRA_FACTOR);
  const kwSavedBySoftStarter = round2(standardStartKw - softStarterStartKw);
  const softStarterPeakLraEst = Math.round(lra * 0.35);

  const totalPeakStandardKw = round1(baseRunningKw + standardStartKw);
  const totalPeakSoftStarterKw = round1(baseRunningKw + softStarterStartKw);

  const pickTier = (neededKw: number) => {
    for (const tier of STANDARD_STANDBY_TIERS_LP) {
      const eff = fuel === 'ng' ? (tier >= 30 ? tier * 0.9 : tier * NG_TO_LP_RATIO) : tier;
      if (eff >= neededKw) return tier;
    }
    return 38;
  };

  const minGeneratorKwStandard = pickTier(totalPeakStandardKw);
  const minGeneratorKwSoftStart = pickTier(totalPeakSoftStarterKw);

  return {
    lra,
    voltageV,
    lockedRotorKva,
    standardStartKw,
    softStarterStartKw,
    kwSavedBySoftStarter,
    softStarterPeakLraEst,
    totalPeakStandardKw,
    totalPeakSoftStarterKw,
    minGeneratorKwStandard,
    minGeneratorKwSoftStart,
    dropsGeneratorTier: minGeneratorKwSoftStart < minGeneratorKwStandard,
  };
}

export interface TransferSwitchInput {
  servicePanelAmps: 100 | 150 | 200 | 400;
  generatorKw: number; // effective kW on chosen fuel
  wholeHouse: boolean;
  managed240VLoadsKw: number; // total kW of high-draw 240V loads (AC, range, dryer, EV, water heater)
  baseEssentialKw?: number;
}

export interface TransferSwitchResult {
  atsAmpRating: number;
  atsArchitecture: string;
  generatorMaxAmps240V: number;
  feederBreakerAmps: number;
  copperFeederAwg: string;
  totalHousePeakKw: number;
  deficitKw: number;
  loadShedModulesRequired: number;
  nec702Compliant: boolean;
  complianceNote: string;
}

/**
 * NEC 702 Automatic Transfer Switch (ATS) Ampacity, Feeder Wire & Load-Shedding Calculator
 */
export function calculateTransferSwitchSpec(input: TransferSwitchInput): TransferSwitchResult {
  const panelAmps = input.servicePanelAmps || 200;
  const genKw = Math.max(8, Math.min(60, Number(input.generatorKw) || 22));
  const baseKw = Math.max(1.5, Number(input.baseEssentialKw) || 4.0);
  const managedKw = Math.max(0, Number(input.managed240VLoadsKw) || 16.0);

  const generatorMaxAmps240V = round1((genKw * 1000) / 240);

  // Standard generator main-line circuit breaker (MLCB) & copper feeder sizing (NEC Table 310.16 75°C)
  let feederBreakerAmps = 100;
  let copperFeederAwg = '3 AWG Copper (or 1 AWG Aluminum)';
  if (generatorMaxAmps240V <= 45) {
    feederBreakerAmps = 50;
    copperFeederAwg = '6 AWG Copper';
  } else if (generatorMaxAmps240V <= 60) {
    feederBreakerAmps = 60;
    copperFeederAwg = '6 AWG Copper';
  } else if (generatorMaxAmps240V <= 80) {
    feederBreakerAmps = 90;
    copperFeederAwg = '3 AWG Copper (or 2 AWG Aluminum)';
  } else if (generatorMaxAmps240V <= 100) {
    feederBreakerAmps = 100;
    copperFeederAwg = '3 AWG Copper (or 1 AWG Aluminum)';
  } else if (generatorMaxAmps240V <= 115) {
    feederBreakerAmps = 125;
    copperFeederAwg = '1 AWG Copper (or 2/0 AWG Aluminum)';
  } else {
    feederBreakerAmps = 150;
    copperFeederAwg = '1/0 AWG Copper (or 3/0 AWG Aluminum)';
  }

  let atsAmpRating = 200;
  let atsArchitecture = '200A Service-Entrance Rated Automatic Transfer Switch (Whole-House)';
  if (!input.wholeHouse) {
    atsAmpRating = 100;
    atsArchitecture = '100A Essential-Circuits Load Center ATS (16-Circuit Subpanel)';
  } else if (panelAmps === 100) {
    atsAmpRating = 100;
    atsArchitecture = '100A Service-Entrance Rated ATS';
  } else if (panelAmps === 150) {
    atsAmpRating = 200;
    atsArchitecture = '200A Service-Entrance Rated ATS (handles 150A service cleanly)';
  } else if (panelAmps === 400) {
    atsAmpRating = 400;
    atsArchitecture = 'Dual 200A Service-Entrance Rated ATS (400A Class-320 Split Service)';
  }

  const totalHousePeakKw = round1(baseKw + managedKw);
  const deficitKw = round1(Math.max(0, totalHousePeakKw - genKw));
  const loadShedModulesRequired =
    input.wholeHouse && deficitKw > 0 ? Math.min(8, Math.ceil(deficitKw / 4.5)) : 0;

  const nec702Compliant = !input.wholeHouse || deficitKw === 0 || loadShedModulesRequired > 0;
  const complianceNote = !input.wholeHouse
    ? `Essential-circuits subpanel isolates selected branch circuits under ${genKw} kW; no automatic load-shedding relays required by NEC 702.4(B)(2).`
    : deficitKw === 0
    ? `Generator capacity (${genKw} kW) covers full calculated house demand (${totalHousePeakKw} kW) without load shedding under NEC 702.4(B)(2)(a).`
    : `Whole-house NEC 702.4(B)(2)(b) requires automatic load management: install ${loadShedModulesRequired} Smart Load-Shedding Module(s) (SMM) / HVAC relays to shed ${deficitKw} kW of non-simultaneous 240V loads.`;

  return {
    atsAmpRating,
    atsArchitecture,
    generatorMaxAmps240V,
    feederBreakerAmps,
    copperFeederAwg,
    totalHousePeakKw,
    deficitKw,
    loadShedModulesRequired,
    nec702Compliant,
    complianceNote,
  };
}

/** Reference table for NG vs LP derating across standard air-cooled & liquid-cooled classes */
export const DERATING_MATRIX_ROWS = [
  { label: '10kW Air-Cooled (Generac 7172)', lpKw: 10.0, ngKw: 9.0, ngLossPct: 10.0, alt5000NgKw: 7.4, typicalHome: '1,200–1,600 sq ft Essential' },
  { label: '14kW Air-Cooled (Generac 7225)', lpKw: 14.0, ngKw: 14.0, ngLossPct: 0.0, alt5000NgKw: 11.6, typicalHome: '1,800–2,200 sq ft + 3-Ton AC' },
  { label: '18kW Air-Cooled (Generac 7228)', lpKw: 18.0, ngKw: 17.0, ngLossPct: 5.6, alt5000NgKw: 14.0, typicalHome: '2,000–2,500 sq ft Gas Heat' },
  { label: '20kW Air-Cooled (Kohler 20RCA / Cummins RS20A)', lpKw: 20.0, ngKw: 18.0, ngLossPct: 10.0, alt5000NgKw: 14.9, typicalHome: '2,200–2,800 sq ft + 3.5-Ton AC' },
  { label: '22kW Air-Cooled (Generac 7043 / Champion 22kW)', lpKw: 22.0, ngKw: 19.5, ngLossPct: 11.4, alt5000NgKw: 16.1, typicalHome: '2,400–3,000 sq ft + 4-Ton AC' },
  { label: '24kW Air-Cooled (Generac 7210)', lpKw: 24.0, ngKw: 21.0, ngLossPct: 12.5, alt5000NgKw: 17.3, typicalHome: '2,600–3,200 sq ft + 4-Ton AC' },
  { label: '26kW Air-Cooled (Generac 7291)', lpKw: 26.0, ngKw: 22.5, ngLossPct: 13.5, alt5000NgKw: 18.6, typicalHome: '3,000–3,600 sq ft + 5-Ton AC' },
  { label: '26kW Air-Cooled (Kohler 26RCA / Briggs 26kW)', lpKw: 26.0, ngKw: 24.0, ngLossPct: 7.7, alt5000NgKw: 19.8, typicalHome: '3,200–4,000 sq ft High-NG Load' },
  { label: '30kW Liquid-Cooled (Kohler 30RCLA)', lpKw: 30.0, ngKw: 27.0, ngLossPct: 10.0, alt5000NgKw: 22.3, typicalHome: '4,000+ sq ft / Dual HVAC Estate' },
];
