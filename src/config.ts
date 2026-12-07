// Vogatech Data Packs — checkout links (Gumroad).
// Replace with the live product URLs after publishing on Gumroad.
export interface PackConfig {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  priceUsd: number;
  checkoutUrl: string;
  accent: string;
  source: string;
}

export const PACKS: PackConfig[] = [
  {
    id: 'funded-startups',
    slug: 'funded-startups',
    title: 'Newly Funded US Tech Startups',
    tagline: 'Last 30 days — SEC Form D + founders & contacts',
    priceUsd: 99,
    checkoutUrl: 'https://vogatech.gumroad.com/l/funded-startups',
    accent: '#4f8cff',
    source: 'US SEC EDGAR Form D',
  },
  {
    id: 'clinic-owners',
    slug: 'clinic-owners',
    title: 'US Dental & Aesthetic Clinic Owners',
    tagline: 'Direct authorized official name & phone — FL/TX/CA',
    priceUsd: 79,
    checkoutUrl: 'https://vogatech.gumroad.com/l/clinic-owners',
    accent: '#39c2a5',
    source: 'CMS NPPES (official registry)',
  },
  {
    id: 'shopify-ads',
    slug: 'shopify-ads',
    title: 'Verified Shopify DTC Brands Running Ads',
    tagline: 'App stack + active Google Ads activity',
    priceUsd: 89,
    checkoutUrl: 'https://vogatech.gumroad.com/l/shopify-ads',
    accent: '#c28ae6',
    source: 'Shopify Storefront + Google Ads Transparency',
  },
  {
    id: 'solar-roofing',
    slug: 'solar-roofing',
    title: 'US Solar & Roofing Permits + Contractors',
    tagline: '6 major metros — contractor names & phones',
    priceUsd: 79,
    checkoutUrl: 'https://vogatech.gumroad.com/l/solar-roofing',
    accent: '#f0a84e',
    source: 'Municipal open-data portals (Socrata)',
  },
];
