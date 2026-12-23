#!/usr/bin/env node
/**
 * StandbyKW Automated Formula Verification Suite (16 deterministic cases)
 * Verifies NEC Article 702 running loads, Central AC LRA starting surge & soft-starter
 * reduction, well pump 2.5x surge, Natural Gas vs. Propane derating, altitude/ambient
 * derating, 500-gal propane tank runtime (80% fill), ATS/feeder sizing, and 18-model dataset.
 *
 * Run: node projects/standbykw/scripts/verify-formulas.mjs
 */
import assert from 'node:assert/strict';
import * as engine from '../src/lib/sizing-engine.ts';
import * as modelsMod from '../src/lib/models-data.ts';

const cases = [
  ['1. Essential circuits 1,800 sq ft gas-heat home (no AC, NG) -> <=10kW class, 100A essential ATS', () => {
    const r = engine.calculateGeneratorSize({
      homeSqFt: 1800,
      fuel: 'ng',
      acTons: 0,
      hasWellPump: false,
      wholeHouseCoverage: false,
      servicePanelAmps: 100,
    });
    assert.equal(r.baseEssentialKw, 2.64);
    assert.equal(r.continuousRunningKw, 2.64);
    assert.equal(r.recommendedTierKw, 10);
    assert.equal(r.recommendedAtsAmps, 100);
  }],
  ['2. 2,500 sq ft + 3.5-Ton AC (92 LRA) + well pump on NG -> AC surge dominates, recommends 20-24kW', () => {
    const r = engine.calculateGeneratorSize({
      homeSqFt: 2500,
      fuel: 'ng',
      acTons: 3.5,
      hasWellPump: true,
      wholeHouseCoverage: true,
      servicePanelAmps: 200,
    });
    // acStartDemandKw = 92 * 240 / 1000 * 0.65 = 14.35 kW; surge adder = 14.35 - 3.9 = 10.45 kW
    assert.equal(r.acLraUsed, 92);
    assert.equal(r.acStartDemandKw, 14.35);
    assert.ok(r.largestMotorSource.includes('3.5-Ton'));
    assert.ok(r.requiredSiteFuelKw >= 18.0 && r.requiredSiteFuelKw <= 20.0);
    assert.equal(r.recommendedAtsAmps, 200);
  }],
  ['3. Soft starter on 5-Ton AC (134 LRA) cuts effective starting kW from 20.90 kW to 11.26 kW', () => {
    const std = engine.calculateGeneratorSize({
      homeSqFt: 3200,
      fuel: 'ng',
      acTons: 5.0,
      softStarter: false,
      wholeHouseCoverage: true,
    });
    const soft = engine.calculateGeneratorSize({
      homeSqFt: 3200,
      fuel: 'ng',
      acTons: 5.0,
      softStarter: true,
      wholeHouseCoverage: true,
    });
    assert.equal(std.acStartDemandKw, 20.9);
    assert.equal(soft.acStartDemandKw, 11.26);
    assert.ok(std.softStarterKwSaved >= 9.6 && std.softStarterKwSaved <= 9.7);
    assert.ok(soft.requiredSiteFuelKw < std.requiredSiteFuelKw - 8.5);
  }],
  ['4. Well pump 2.5x starting surge when no central AC is present', () => {
    const r = engine.calculateGeneratorSize({
      homeSqFt: 2000,
      fuel: 'lp',
      acTons: 0,
      hasWellPump: true,
      wholeHouseCoverage: true,
    });
    assert.equal(r.wellPumpStartKw, 3.75);
    assert.equal(r.largestMotorSurgeAdderKw, 2.25);
    assert.ok(r.largestMotorSource.includes('Well Pump'));
  }],
  ['5. Natural Gas vs. Liquid Propane derating increases required LP-class nameplate by ~13%', () => {
    const lp = engine.calculateGeneratorSize({ homeSqFt: 2600, fuel: 'lp', acTons: 4.0 });
    const ng = engine.calculateGeneratorSize({ homeSqFt: 2600, fuel: 'ng', acTons: 4.0 });
    assert.equal(lp.requiredSiteFuelKw, ng.requiredSiteFuelKw);
    assert.ok(ng.equivalentLpClassKw > lp.equivalentLpClassKw + 2.0);
    assert.ok(ng.recommendedTierKw >= lp.recommendedTierKw);
  }],
  ['6. Denver 5,280 ft altitude derating applies -3.5% per 1,000 ft (~18.5% loss)', () => {
    const sea = engine.calculateGeneratorSize({ homeSqFt: 2400, fuel: 'ng', acTons: 3.0, altitudeFt: 0 });
    const denver = engine.calculateGeneratorSize({ homeSqFt: 2400, fuel: 'ng', acTons: 3.0, altitudeFt: 5280 });
    assert.equal(denver.altitudeDeratePct, 18.5);
    assert.ok(denver.requiredSiteFuelKw > sea.requiredSiteFuelKw * 1.2);
  }],
  ['7. Phoenix 107°F ambient derating applies -1% per 10°F above 77°F (-3.0%)', () => {
    const mild = engine.calculateGeneratorSize({ homeSqFt: 2200, fuel: 'ng', acTons: 3.5, ambientTempF: 77 });
    const hot = engine.calculateGeneratorSize({ homeSqFt: 2200, fuel: 'ng', acTons: 3.5, ambientTempF: 107 });
    assert.equal(hot.ambientDeratePct, 3.0);
    assert.ok(hot.requiredSiteFuelKw > mild.requiredSiteFuelKw);
  }],
  ['8. All-electric 2,800 sq ft home (heat pump aux + electric range + dryer + water heater) exceeds 26kW air-cooled ceiling', () => {
    const r = engine.calculateGeneratorSize({
      homeSqFt: 2800,
      fuel: 'ng',
      acTons: 4.0,
      hasHeatPumpAux: true,
      hasElectricRange: true,
      hasElectricDryer: true,
      hasElectricWaterHeater: true,
      wholeHouseCoverage: true,
    });
    assert.equal(r.exceedsAirCooledCeiling, true);
    assert.equal(r.coolingRecommendation, 'Liquid-Cooled');
    assert.ok(r.loadShedModulesSuggested >= 2);
  }],
  ['9. 400A split-bus service panel recommends Dual 200A SE-ATS architecture', () => {
    const r = engine.calculateGeneratorSize({
      homeSqFt: 4200,
      fuel: 'ng',
      acTons: 5.0,
      secondAcTons: 3.0,
      servicePanelAmps: 400,
      wholeHouseCoverage: true,
    });
    assert.equal(r.recommendedAtsAmps, 400);
    assert.ok(r.recommendedAtsLabel.includes('Dual 200A'));
  }],
  ['10. Fuel consumption: 22kW at 50% load -> ~2.50 GPH LP / ~228 CFH NG; 500-gal tank (400 usable gal) ~160 hrs', () => {
    const f = engine.calculateFuelConsumption({
      ratedKw: 22,
      loadPct: 50,
      fuel: 'lp',
      propaneTankGal: 500,
    });
    assert.equal(f.usableTankGal, 400);
    assert.ok(f.lpGph50 >= 2.35 && f.lpGph50 <= 2.65);
    assert.ok(f.ngCfh50 >= 215 && f.ngCfh50 <= 245);
    assert.ok(f.runtimeHours >= 150 && f.runtimeHours <= 170);
    assert.ok(f.runtimeDays >= 6.2 && f.runtimeDays <= 7.2);
  }],
  ['11. Fuel consumption: 26kW at 100% load flags 1-1/4" to 1-1/2" gas line & 425+ CFH meter', () => {
    const f = engine.calculateFuelConsumption({
      ratedKw: 26,
      loadPct: 100,
      fuel: 'ng',
      propaneTankGal: 500,
    });
    assert.ok(f.ngCfh100 >= 380 && f.ngCfh100 <= 425);
    assert.ok(f.minGasPipeNote.includes('1-1/4"'));
  }],
  ['12. AC LRA Surge Calculator: 134 LRA (5-Ton) + 6kW base on NG drops tier with soft starter', () => {
    const ac = engine.calculateAcLraSurge({ lra: 134, baseRunningKw: 6.0, fuel: 'ng' });
    assert.equal(ac.lockedRotorKva, 32.16);
    assert.equal(ac.standardStartKw, 20.9);
    assert.equal(ac.softStarterStartKw, 11.26);
    assert.equal(ac.dropsGeneratorTier, true);
    assert.ok(ac.minGeneratorKwSoftStart < ac.minGeneratorKwStandard);
  }],
  ['13. Transfer Switch Calculator: 200A panel + 22kW NG (19.5kW) with 24kW managed loads -> 2 SMM modules', () => {
    const ats = engine.calculateTransferSwitchSpec({
      servicePanelAmps: 200,
      generatorKw: 19.5,
      wholeHouse: true,
      managed240VLoadsKw: 24.0,
      baseEssentialKw: 4.0,
    });
    assert.equal(ats.atsAmpRating, 200);
    assert.equal(ats.feederBreakerAmps, 100);
    assert.equal(ats.loadShedModulesRequired, 2);
    assert.equal(ats.nec702Compliant, true);
  }],
  ['14. Transfer Switch Calculator: 100A essential subpanel needs 0 SMM modules', () => {
    const ats = engine.calculateTransferSwitchSpec({
      servicePanelAmps: 200,
      generatorKw: 14.0,
      wholeHouse: false,
      managed240VLoadsKw: 10.0,
    });
    assert.equal(ats.atsAmpRating, 100);
    assert.equal(ats.loadShedModulesRequired, 0);
  }],
  ['15. Model dataset integrity: exactly 18 real standby models, unique lowercase slugs, valid LP/NG outputs & honest trade-offs', () => {
    assert.equal(modelsMod.GENERATOR_MODELS.length, 18);
    const slugs = new Set(modelsMod.GENERATOR_MODELS.map((m) => m.slug));
    assert.equal(slugs.size, 18);
    for (const m of modelsMod.GENERATOR_MODELS) {
      assert.equal(m.slug, m.slug.toLowerCase(), `Slug must be lowercase: ${m.slug}`);
      assert.ok(m.ngKw <= m.lpKw, `NG kW must be <= LP kW for ${m.slug}`);
      assert.ok(m.amps240LP > 35 && m.amps240NG > 35, `Invalid amps for ${m.slug}`);
      assert.ok(m.honestTradeoff.length >= 25, `Missing honest tradeoff for ${m.slug}`);
    }
  }],
  ['16. Model matcher returns 3 valid standby models across NG 19kW and high-demand 28kW scenarios', () => {
    const mid = modelsMod.matchModelsForStandby(19.0, 'ng');
    assert.equal(mid.models.length, 3);
    assert.ok(mid.models.every((m) => m.ngKw >= 19.0));
    const big = modelsMod.matchModelsForStandby(28.0, 'ng');
    assert.equal(big.models.length, 3);
    assert.ok(big.models.some((m) => m.slug === 'kohler-30rcla'));
  }],
];

let passed = 0;
for (const [label, fn] of cases) {
  try {
    fn();
    console.log(`✅ ${label}`);
    passed++;
  } catch (err) {
    console.error(`❌ ${label}`);
    console.error('   ', err.message);
    process.exitCode = 1;
  }
}
console.log(`\nStandbyKW Formula Verification Summary: ${passed}/${cases.length} PASSED`);
