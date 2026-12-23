import type { CoolingClass, FuelSource } from './sizing-engine';

export interface GeneratorModelSpec {
  slug: string;
  brand: string;
  model: string;
  lpKw: number;
  ngKw: number;
  amps240LP: number;
  amps240NG: number;
  coolingType: CoolingClass;
  fuelHalfLoadGph: number; // Propane GPH at 50% load
  fuelHalfLoadCfh: number; // Natural Gas CFH at 50% load
  atsIncluded: string;
  soundDb: number;
  priceRange: string;
  bestFor: string;
  warranty: string;
  honestTradeoff: string;
}

export const GENERATOR_MODELS: GeneratorModelSpec[] = [
  {
    slug: 'generac-guardian-10kw-7172',
    brand: 'Generac',
    model: 'Guardian 10kW (7172)',
    lpKw: 10.0,
    ngKw: 9.0,
    amps240LP: 41.7,
    amps240NG: 37.5,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 1.56,
    fuelHalfLoadCfh: 156,
    atsIncluded: '100A 16-Circuit ATS',
    soundDb: 65,
    priceRange: '$3,499–$3,899',
    bestFor: '1,200–1,800 sq ft Essential Circuits',
    warranty: '5-Year Limited',
    honestTradeoff: '9kW NG rating cannot start a 3.5-ton+ central AC without a soft starter and aggressive load shedding.',
  },
  {
    slug: 'generac-guardian-14kw-7225',
    brand: 'Generac',
    model: 'Guardian 14kW (7225)',
    lpKw: 14.0,
    ngKw: 14.0,
    amps240LP: 58.3,
    amps240NG: 58.3,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 1.72,
    fuelHalfLoadCfh: 160,
    atsIncluded: '100A 16-Circuit ATS',
    soundDb: 65,
    priceRange: '$4,399–$4,899',
    bestFor: '1,800–2,200 sq ft + 3-Ton AC',
    warranty: '5-Year Limited',
    honestTradeoff: 'Bundled 100A 16-circuit switch requires moving circuits to a subpanel instead of backing up the entire 200A panel.',
  },
  {
    slug: 'generac-guardian-18kw-7228',
    brand: 'Generac',
    model: 'Guardian 18kW (7228)',
    lpKw: 18.0,
    ngKw: 17.0,
    amps240LP: 75.0,
    amps240NG: 70.8,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.09,
    fuelHalfLoadCfh: 199,
    atsIncluded: '200A SE-ATS',
    soundDb: 65,
    priceRange: '$5,299–$5,849',
    bestFor: '2,000–2,500 sq ft Gas-Heat Homes',
    warranty: '5-Year Limited',
    honestTradeoff: 'Only ~$550 cheaper than the 22kW 7043 while giving up 2.5–4.0 kW of HVAC headroom.',
  },
  {
    slug: 'generac-guardian-22kw-7043',
    brand: 'Generac',
    model: 'Guardian 22kW (7043)',
    lpKw: 22.0,
    ngKw: 19.5,
    amps240LP: 91.7,
    amps240NG: 81.3,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.53,
    fuelHalfLoadCfh: 228,
    atsIncluded: '200A SE-ATS',
    soundDb: 67,
    priceRange: '$5,899–$6,499',
    bestFor: '2,200–2,800 sq ft + 3.5-Ton AC',
    warranty: '5-Year Limited',
    honestTradeoff: 'Derates 11.4% to 19.5kW on Natural Gas and requires 25-hour initial valve-lash inspection.',
  },
  {
    slug: 'generac-guardian-24kw-7210',
    brand: 'Generac',
    model: 'Guardian 24kW (7210)',
    lpKw: 24.0,
    ngKw: 21.0,
    amps240LP: 100.0,
    amps240NG: 87.5,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.50,
    fuelHalfLoadCfh: 203,
    atsIncluded: '200A SE-ATS',
    soundDb: 67,
    priceRange: '$6,199–$6,899',
    bestFor: '2,500–3,200 sq ft + 4-Ton AC',
    warranty: '5-Year Limited',
    honestTradeoff: 'Same 999cc V-twin block as the 22kW; drops 12.5% to 21kW on Natural Gas and needs a 300+ CFH gas meter.',
  },
  {
    slug: 'generac-guardian-26kw-7291',
    brand: 'Generac',
    model: 'Guardian 26kW (7291)',
    lpKw: 26.0,
    ngKw: 22.5,
    amps240LP: 108.3,
    amps240NG: 93.8,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.67,
    fuelHalfLoadCfh: 239,
    atsIncluded: '200A SE-ATS',
    soundDb: 67,
    priceRange: '$6,649–$7,399',
    bestFor: '3,000–3,800 sq ft + 5-Ton AC',
    warranty: '5-Year Limited',
    honestTradeoff: 'Loses 3.5 kW (13.5%) on Natural Gas (22.5kW NG vs Kohler 26RCA 24kW NG) and demands 125A feeder wiring on LP.',
  },
  {
    slug: 'kohler-12resv',
    brand: 'Kohler',
    model: '12RESV',
    lpKw: 12.0,
    ngKw: 11.0,
    amps240LP: 50.0,
    amps240NG: 45.8,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 1.50,
    fuelHalfLoadCfh: 137,
    atsIncluded: 'ATS Sold Separately',
    soundDb: 67,
    priceRange: '$4,250–$4,900',
    bestFor: 'Tight Lot-Line Essential Backup',
    warranty: '5-Year / 2,000-Hr',
    honestTradeoff: 'Vertical footprint saves side-yard space, but ATS is priced separately and 11kW NG caps central AC at 2.5–3 tons.',
  },
  {
    slug: 'kohler-14rca',
    brand: 'Kohler',
    model: '14RCA',
    lpKw: 14.0,
    ngKw: 12.0,
    amps240LP: 58.3,
    amps240NG: 50.0,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 1.85,
    fuelHalfLoadCfh: 172,
    atsIncluded: '200A RXT ATS Bundle',
    soundDb: 67,
    priceRange: '$4,950–$5,650',
    bestFor: 'Coastal 1,800–2,200 sq ft Homes',
    warranty: '5-Year / 2,000-Hr',
    honestTradeoff: 'Derates to 12kW on NG (2kW less NG output than Generac 14kW 7225) at a higher upfront hardware cost.',
  },
  {
    slug: 'kohler-20rca',
    brand: 'Kohler',
    model: '20RCA',
    lpKw: 20.0,
    ngKw: 18.0,
    amps240LP: 83.3,
    amps240NG: 75.0,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.30,
    fuelHalfLoadCfh: 218,
    atsIncluded: '200A RXT ATS Bundle',
    soundDb: 67,
    priceRange: '$6,250–$7,100',
    bestFor: '2,200–2,800 sq ft + Well Pump',
    warranty: '5-Year / 2,000-Hr',
    honestTradeoff: 'Dealer network is smaller than Generac in rural counties and hardware runs ~$600 above comparable 22kW units.',
  },
  {
    slug: 'kohler-26rca',
    brand: 'Kohler',
    model: '26RCA',
    lpKw: 26.0,
    ngKw: 24.0,
    amps240LP: 108.3,
    amps240NG: 100.0,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.60,
    fuelHalfLoadCfh: 252,
    atsIncluded: '200A RXT ATS Bundle',
    soundDb: 67,
    priceRange: '$7,299–$8,399',
    bestFor: '3,000–4,000 sq ft Natural Gas Homes',
    warranty: '5-Year / 2,000-Hr',
    honestTradeoff: 'Costs $700–$1,000 more than Generac 26kW upfront and requires higher peak NG supply (348 CFH at 100% load).',
  },
  {
    slug: 'kohler-30rcla',
    brand: 'Kohler',
    model: '30RCLA',
    lpKw: 30.0,
    ngKw: 27.0,
    amps240LP: 125.0,
    amps240NG: 112.5,
    coolingType: 'Liquid-Cooled',
    fuelHalfLoadGph: 3.20,
    fuelHalfLoadCfh: 285,
    atsIncluded: 'Separate 200A RXT ATS',
    soundDb: 60,
    priceRange: '$13,500–$15,800',
    bestFor: '4,000+ sq ft & All-Electric Estates',
    warranty: '5-Year / 2,000-Hr',
    honestTradeoff: '1800-RPM quiet engine doubles hardware cost vs. 26kW air-cooled and requires coolant service plus a poured concrete pad.',
  },
  {
    slug: 'briggs-powerprotect-13kw',
    brand: 'Briggs & Stratton',
    model: 'PowerProtect 13kW',
    lpKw: 13.0,
    ngKw: 11.7,
    amps240LP: 54.2,
    amps240NG: 48.8,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 1.65,
    fuelHalfLoadCfh: 150,
    atsIncluded: '100A Symphony ATS',
    soundDb: 66,
    priceRange: '$3,999–$4,599',
    bestFor: 'Compact Essential-Circuit Homes',
    warranty: '6-Year Comprehensive',
    honestTradeoff: '11.7kW NG output requires Symphony load management to juggle an electric dryer or 3-ton central AC.',
  },
  {
    slug: 'briggs-powerprotect-20kw',
    brand: 'Briggs & Stratton',
    model: 'PowerProtect 20kW',
    lpKw: 20.0,
    ngKw: 18.0,
    amps240LP: 83.3,
    amps240NG: 75.0,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.26,
    fuelHalfLoadCfh: 206,
    atsIncluded: '200A Symphony II ATS',
    soundDb: 66,
    priceRange: '$5,599–$6,299',
    bestFor: '2,200–2,800 sq ft Managed Loads',
    warranty: '6-Year Comprehensive',
    honestTradeoff: 'Fewer independent service techs stock Briggs controllers compared with Generac Evolution parts.',
  },
  {
    slug: 'briggs-powerprotect-26kw',
    brand: 'Briggs & Stratton',
    model: 'PowerProtect 26kW',
    lpKw: 26.0,
    ngKw: 24.0,
    amps240LP: 108.3,
    amps240NG: 100.0,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.75,
    fuelHalfLoadCfh: 250,
    atsIncluded: '200A Symphony II ATS',
    soundDb: 65,
    priceRange: '$6,599–$7,499',
    bestFor: '3,000–3,800 sq ft High-NG Homes',
    warranty: '6-Year Comprehensive',
    honestTradeoff: 'Slightly higher half-load propane consumption (2.75 GPH) than Kohler 26RCA and Generac 24kW.',
  },
  {
    slug: 'cummins-quietconnect-rs20a',
    brand: 'Cummins',
    model: 'QuietConnect RS20A',
    lpKw: 20.0,
    ngKw: 18.0,
    amps240LP: 83.3,
    amps240NG: 75.0,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.38,
    fuelHalfLoadCfh: 215,
    atsIncluded: 'Separate 200A RA200 ATS',
    soundDb: 65,
    priceRange: '$6,399–$7,299',
    bestFor: 'Sub-Zero Northern Climates',
    warranty: '5-Year / 2,000-Hr',
    honestTradeoff: '200A RA200 transfer switch is usually billed separately, and local residential dealer coverage is thinner outside metros.',
  },
  {
    slug: 'champion-12500w-standby',
    brand: 'Champion',
    model: '12.5kW Home Standby',
    lpKw: 12.5,
    ngKw: 11.0,
    amps240LP: 52.1,
    amps240NG: 45.8,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 1.62,
    fuelHalfLoadCfh: 145,
    atsIncluded: '100A 16-Circuit ATS',
    soundDb: 63,
    priceRange: '$3,499–$3,999',
    bestFor: 'Budget Essential-Circuit Backup',
    warranty: '10-Year Limited',
    honestTradeoff: '10-year warranty covers parts only after year 2; fewer factory-authorized field service fleets than Generac or Kohler.',
  },
  {
    slug: 'champion-14kw-standby',
    brand: 'Champion',
    model: '14kW Home Standby',
    lpKw: 14.0,
    ngKw: 12.5,
    amps240LP: 58.3,
    amps240NG: 52.1,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 1.78,
    fuelHalfLoadCfh: 162,
    atsIncluded: '200A Whole-House ATS',
    soundDb: 64,
    priceRange: '$4,199–$4,799',
    bestFor: 'Value 2,000 sq ft Whole-Home',
    warranty: '10-Year Limited',
    honestTradeoff: '12.5kW NG output requires strict 240V load management if wired to a full 200A panel with central AC.',
  },
  {
    slug: 'champion-22kw-standby',
    brand: 'Champion',
    model: '22kW Home Standby',
    lpKw: 22.0,
    ngKw: 19.5,
    amps240LP: 91.7,
    amps240NG: 81.3,
    coolingType: 'Air-Cooled',
    fuelHalfLoadGph: 2.55,
    fuelHalfLoadCfh: 230,
    atsIncluded: '200A Whole-House ATS',
    soundDb: 67,
    priceRange: '$5,199–$5,899',
    bestFor: 'Cost-Conscious 2,500–3,000 sq ft',
    warranty: '10-Year Limited',
    honestTradeoff: 'Lacks built-in cellular telemetry standard and has a smaller local repair-dealer footprint than Generac/Kohler.',
  },
];

export interface ModelMatchResult {
  models: GeneratorModelSpec[];
  note: string;
}

/**
 * Deterministic top-3 model matcher based on required kW on selected fuel (NG or LP).
 */
export function matchModelsForStandby(
  requiredSiteFuelKw: number,
  fuel: FuelSource
): ModelMatchResult {
  const getOutput = (m: GeneratorModelSpec) => (fuel === 'ng' ? m.ngKw : m.lpKw);
  const eligible = GENERATOR_MODELS.filter((m) => getOutput(m) >= requiredSiteFuelKw).sort(
    (a, b) => getOutput(a) - getOutput(b) || a.soundDb - b.soundDb
  );

  if (eligible.length >= 3) {
    // Pick diverse brands where possible among closest-fit models
    const picked: GeneratorModelSpec[] = [];
    const seenBrands = new Set<string>();
    for (const m of eligible) {
      if (picked.length === 3) break;
      if (!seenBrands.has(m.brand)) {
        picked.push(m);
        seenBrands.add(m.brand);
      }
    }
    for (const m of eligible) {
      if (picked.length === 3) break;
      if (!picked.includes(m)) picked.push(m);
    }
    return {
      models: picked,
      note: `Matched to >= ${requiredSiteFuelKw} kW real output on ${fuel === 'ng' ? 'Natural Gas' : 'Liquid Propane'}.`,
    };
  }

  // If demand exceeds 26kW air-cooled, return Kohler 30RCLA + top 26kW units (with load-shedding)
  const topUnits = [...GENERATOR_MODELS]
    .sort((a, b) => getOutput(b) - getOutput(a))
    .slice(0, 3);
  return {
    models: topUnits,
    note: `Peak demand (${requiredSiteFuelKw} kW) reaches the top residential class — compare 30kW liquid-cooled vs. 26kW air-cooled with Smart Load-Shedding Modules.`,
  };
}
