// Vogatech Data Packs — checkout links (Gumroad).
// Replace with the live product URLs after publishing on Gumroad.
export interface PackConfig {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  audience: string;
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
    audience:
      'For B2B outbound teams, recruiters, and investors: companies with fresh budget, the founders and executives behind them, deal terms, and verified contact data.',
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
    audience:
      'For marketing agencies, equipment vendors, and staffing firms selling to clinics: the owner\u2019s direct name and phone, not the front desk, plus address and registration date.',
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
    audience:
      'For Shopify agencies and app vendors: physical-product stores with real SKU operations, their app stack, published emails, and who is running active Google Ads right now.',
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
    audience:
      'For solar, roofing, and HVAC installers and lead resellers: recent permits auto-classified by trade, project values, and the contractor\u2019s name and phone where published.',
    priceUsd: 79,
    checkoutUrl: 'https://vogatech.gumroad.com/l/solar-roofing',
    accent: '#f0a84e',
    source: 'Municipal open-data portals (Socrata)',
  },
];
