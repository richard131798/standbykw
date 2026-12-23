import type { McpToolDef } from '@mf/core/functions/api/_mcp';
import {
  calculateGeneratorSize,
  calculateFuelConsumption,
  calculateAcLraSurge,
  calculateTransferSwitchSpec,
  type FuelSource,
} from './sizing-engine';

export const SITE_MCP_QUERIES: string[] = [
  'whole-house standby generator kW sizing calculator NEC 702',
  'natural gas CFH and propane GPH generator fuel consumption and 500-gal tank runtime',
  'central AC locked rotor amps LRA starting kW and soft starter reduction calculator',
  '100A vs 200A automatic transfer switch sizing and smart load shedding modules',
  '18 standby generator models Generac Kohler Briggs Stratton Cummins Champion specs',
];

export const SITE_MCP_TOOLS: McpToolDef[] = [
  {
    name: 'calculate_standby_generator_kw',
    description:
      'Calculate whole-house standby generator kW under NEC Article 702 including continuous running loads, Central AC LRA starting surge (with optional soft starter), Natural Gas vs. Propane derating, altitude/ambient derating, ATS ampacity, and load-shedding module count.',
    inputSchema: {
      type: 'object',
      properties: {
        homeSqFt: { type: 'number', description: 'Conditioned home floor area in sq ft (e.g., 2500).' },
        fuel: { type: 'string', enum: ['ng', 'lp'], description: 'Fuel type: ng (Natural Gas) or lp (Liquid Propane).' },
        acTons: { type: 'number', description: 'Largest Central AC tonnage (0, 2, 2.5, 3, 3.5, 4, or 5).' },
        customAcLra: { type: 'number', description: 'Optional outdoor condenser nameplate LRA override.' },
        softStarter: { type: 'boolean', description: 'True if an electronic soft starter is installed on the central AC.' },
        hasWellPump: { type: 'boolean', description: 'True if home has a submersible well pump (2.5x start surge).' },
        hasElectricWaterHeater: { type: 'boolean', description: 'True if home has an electric tank water heater (4.5 kW).' },
        hasElectricDryer: { type: 'boolean', description: 'True if home has an electric clothes dryer (5.4 kW).' },
        hasElectricRange: { type: 'boolean', description: 'True if home has an electric cooking range/oven.' },
        altitudeFt: { type: 'number', description: 'Site elevation in feet above sea level (-3.5% per 1,000 ft).' },
        ambientTempF: { type: 'number', description: 'Peak summer ambient temperature in °F (-1% per 10°F above 77°F).' },
      },
      required: ['homeSqFt', 'fuel', 'acTons'],
    },
    handler: async (args: Record<string, unknown>) => {
      return calculateGeneratorSize({
        homeSqFt: Number(args.homeSqFt) || 2500,
        fuel: (String(args.fuel || 'ng') === 'lp' ? 'lp' : 'ng') as FuelSource,
        acTons: Number(args.acTons) || 0,
        customAcLra: args.customAcLra !== undefined ? Number(args.customAcLra) : undefined,
        softStarter: Boolean(args.softStarter),
        hasWellPump: Boolean(args.hasWellPump),
        hasElectricWaterHeater: Boolean(args.hasElectricWaterHeater),
        hasElectricDryer: Boolean(args.hasElectricDryer),
        hasElectricRange: Boolean(args.hasElectricRange),
        altitudeFt: args.altitudeFt !== undefined ? Number(args.altitudeFt) : 0,
        ambientTempF: args.ambientTempF !== undefined ? Number(args.ambientTempF) : 77,
      });
    },
  },
  {
    name: 'calculate_generator_fuel_consumption',
    description:
      'Estimate standby generator Natural Gas consumption (CFH), Liquid Propane consumption (GPH), 50%/100% load burn rates, and usable propane tank outage runtime hours (80% fill rule).',
    inputSchema: {
      type: 'object',
      properties: {
        ratedKw: { type: 'number', description: 'Generator nameplate size in kW (e.g., 14, 18, 22, 24, 26, 30).' },
        loadPct: { type: 'number', description: 'Average outage load percentage (25 to 100, default 50).' },
        fuel: { type: 'string', enum: ['ng', 'lp'], description: 'Primary fuel type.' },
        propaneTankGal: { type: 'number', description: 'Propane tank nominal gallons (e.g., 250, 500, 1000).' },
      },
      required: ['ratedKw', 'fuel'],
    },
    handler: async (args: Record<string, unknown>) => {
      return calculateFuelConsumption({
        ratedKw: Number(args.ratedKw) || 22,
        loadPct: args.loadPct !== undefined ? Number(args.loadPct) : 50,
        fuel: (String(args.fuel || 'ng') === 'lp' ? 'lp' : 'ng') as FuelSource,
        propaneTankGal: args.propaneTankGal !== undefined ? Number(args.propaneTankGal) : 500,
      });
    },
  },
  {
    name: 'calculate_ac_lra_surge',
    description:
      'Convert Central AC Locked Rotor Amps (LRA) at 240V into effective starting kW/kVA with and without a soft starter, and check whether a soft starter drops the required generator tier.',
    inputSchema: {
      type: 'object',
      properties: {
        lra: { type: 'number', description: 'Condenser nameplate Locked Rotor Amps (e.g., 109 for 4-ton or 134 for 5-ton).' },
        baseRunningKw: { type: 'number', description: 'Existing house running load in kW before AC starts (default 5.0).' },
        fuel: { type: 'string', enum: ['ng', 'lp'], description: 'Generator fuel source (default ng).' },
      },
      required: ['lra'],
    },
    handler: async (args: Record<string, unknown>) => {
      return calculateAcLraSurge({
        lra: Number(args.lra) || 109,
        baseRunningKw: args.baseRunningKw !== undefined ? Number(args.baseRunningKw) : 5.0,
        fuel: (String(args.fuel || 'ng') === 'lp' ? 'lp' : 'ng') as FuelSource,
      });
    },
  },
  {
    name: 'calculate_transfer_switch_spec',
    description:
      'Determine 100A vs. 200A Automatic Transfer Switch (ATS) ampacity, generator feeder breaker/copper AWG wire gauge, and NEC 702.4(B)(2) smart load-shedding module count.',
    inputSchema: {
      type: 'object',
      properties: {
        servicePanelAmps: { type: 'number', enum: [100, 150, 200, 400], description: 'Main utility service entrance panel rating in Amps.' },
        generatorKw: { type: 'number', description: 'Effective generator kW output on chosen fuel.' },
        wholeHouse: { type: 'boolean', description: 'True for whole-house service-entrance ATS, false for 100A essential-circuits subpanel.' },
        managed240VLoadsKw: { type: 'number', description: 'Combined kW of 240V heavy appliances (AC, range, dryer, water heater, EV).' },
      },
      required: ['servicePanelAmps', 'generatorKw', 'wholeHouse', 'managed240VLoadsKw'],
    },
    handler: async (args: Record<string, unknown>) => {
      return calculateTransferSwitchSpec({
        servicePanelAmps: (Number(args.servicePanelAmps) as 100 | 150 | 200 | 400) || 200,
        generatorKw: Number(args.generatorKw) || 22,
        wholeHouse: Boolean(args.wholeHouse),
        managed240VLoadsKw: Number(args.managed240VLoadsKw) || 16,
      });
    },
  },
];
