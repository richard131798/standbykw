import { SITE } from '../config/site';

/**
 * Emits accurate WebApplication + BreadcrumbList structured data for StandbyKW's free affiliate calculator model.
 */
export function buildHomeJsonLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${SITE.name} — Whole-House Standby Generator kW & NEC 702 Calculator`,
      description: SITE.description,
      url: `${SITE.url}/`,
      image: `${SITE.url}/og-cover.png`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (Browser-Based)',
      offers: {
        '@type': 'Offer',
        price: '0.00',
        priceCurrency: 'USD',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
      ],
    },
  ];
}
