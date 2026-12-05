export interface HomeVisualsSettings {
  heroImageUrl: string | null;
  catAccessoriesImageUrl: string | null;
  catGamingImageUrl: string | null;
  catDigitalImageUrl: string | null;
}

export type HomeThemePreset =
  | 'editorial'
  | 'cyber_dark'
  | 'vitrine_centree'
  | 'bento_moderne'
  | 'catalogue_express'
  | 'minimal_luxe';

export type StoreAccentColor =
  | 'blue'
  | 'emerald'
  | 'red'
  | 'orange'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'slate';

export type StoreSurfaceMode = 'light' | 'warm' | 'graphite' | 'dark';

export type HomeSectionId =
  | 'promo_bar'
  | 'hero'
  | 'collections'
  | 'featured_strip'
  | 'catalog_grid'
  | 'trust_banner';

export interface CodBundleTierConfig {
  id: 1 | 2 | 3;
  enabled: boolean;
  quantity: number;
  discountPercent: number;
  title: string;
  badge: string;
  freeShipping: boolean;
}

export interface CodBundlesConfig {
  enabled: boolean;
  sectionTitle: string;
  sectionSubtitle: string;
  tiers: [CodBundleTierConfig, CodBundleTierConfig, CodBundleTierConfig];
}

export const DEFAULT_COD_BUNDLES_CONFIG: CodBundlesConfig = {
  enabled: true,
  sectionTitle: 'Offres Packs & Remises Quantité (COD)',
  sectionSubtitle: 'Achetez plus, économisez plus',
  tiers: [
    {
      id: 1,
      enabled: true,
      quantity: 1,
      discountPercent: 0,
      title: '1 Unité',
      badge: 'Standard',
      freeShipping: false,
    },
    {
      id: 2,
      enabled: true,
      quantity: 2,
      discountPercent: 10,
      title: '2 Unités',
      badge: 'Populaire',
      freeShipping: false,
    },
    {
      id: 3,
      enabled: true,
      quantity: 3,
      discountPercent: 15,
      title: '3 Unités',
      badge: 'Livraison Offerte',
      freeShipping: true,
    },
  ],
};

export interface StoreThemeConfig {
  homeTheme: HomeThemePreset;
  accentColor: StoreAccentColor;
  surfaceMode: StoreSurfaceMode;
  buttonRadius: 'rounded' | 'pill' | 'sharp';
  sectionOrder: HomeSectionId[];
  enabledSections: Record<HomeSectionId, boolean>;
  promoBarText: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  heroShowSearch: boolean;
  collectionsTitle: string;
  collectionsSubtitle: string;
  catAccessoriesTitle: string;
  catAccessoriesDesc: string;
  catGamingTitle: string;
  catGamingDesc: string;
  catDigitalTitle: string;
  catDigitalDesc: string;
  featuredStripTitle: string;
  catalogTitle: string;
  catalogSubtitle: string;
  catalogColumns: 3 | 4;
  defaultPageSize: 6 | 8 | 9 | 12;
  trustBannerTitle: string;
  codBundles: CodBundlesConfig;
}

export const DEFAULT_STORE_THEME_CONFIG: StoreThemeConfig = {
  homeTheme: 'editorial',
  accentColor: 'blue',
  surfaceMode: 'light',
  buttonRadius: 'rounded',
  sectionOrder: [
    'promo_bar',
    'hero',
    'collections',
    'featured_strip',
    'catalog_grid',
    'trust_banner',
  ],
  enabledSections: {
    promo_bar: true,
    hero: true,
    collections: true,
    featured_strip: true,
    catalog_grid: true,
    trust_banner: true,
  },
  promoBarText:
    'Livraison Express 58 Wilayas · Paiement 100% à la livraison (DZD) après vérification du colis',
  heroBadge: 'Boutique officielle en Algérie · Paiement à la livraison (DZD)',
  heroTitle: 'Accessoires mobile, gaming et abonnements livrés partout en Algérie.',
  heroSubtitle:
    'Commandez en quelques secondes sans créer de compte, avec livraison à domicile ou en STOP DESK dans les 58 wilayas.',
  heroCtaLabel: 'Explorer le catalogue',
  heroShowSearch: true,
  collectionsTitle: 'Nos rayons',
  collectionsSubtitle: 'Trois pôles spécialisés gérés directement en stock par 2Frères Phone.',
  catAccessoriesTitle: 'Accessoires téléphoniques',
  catAccessoriesDesc:
    'Coques, verres trempés, chargeurs rapides GaN, câbles, écouteurs Bluetooth et batteries externes.',
  catGamingTitle: 'Jeux vidéo & Gaming',
  catGamingDesc:
    'Jeux Xbox & PlayStation, comptes vérifiés, abonnements gaming et cartes cadeaux.',
  catDigitalTitle: 'Abonnements numériques',
  catDigitalDesc:
    'Netflix 4K, Snapchat+ et services numériques activés après validation de votre commande.',
  featuredStripTitle: 'Sélection Vedette & Meilleures Ventes',
  catalogTitle: 'Sélection & Catalogue',
  catalogSubtitle: 'Prix transparents en Dinars algériens (DZD) · Livraison rapide 58 Wilayas.',
  catalogColumns: 3,
  defaultPageSize: 6,
  trustBannerTitle: 'Pourquoi commander chez 2Frères Phone Algérie ?',
  codBundles: DEFAULT_COD_BUNDLES_CONFIG,
};

export interface StoreSettings {
  storeName: string;
  tagline: string;
  logoUrl: string | null;
  whatsappPhone: string;
  supportEmail: string;
  adminAlertEmail?: string;
  defaultLowStockThreshold?: number;
  currency: string;
  storeAddress: string;
  codEnabled: boolean;
  digitalOrderNote: string;
  homeVisuals?: HomeVisualsSettings;
  themeConfig?: StoreThemeConfig;
}

export interface Category {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
  categoryGroup: 'accessories' | 'gaming' | 'digital' | string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductImageItem {
  id: number;
  productId?: number;
  url: string;
  altText: string;
  sortOrder?: number;
  isPrimary: boolean;
}

export interface ProductColorOption {
  name: string;
  hex: string;
  imageUrl?: string;
}

export interface StoreProduct {
  id: number;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  shortDescription: string | null;
  description: string;
  productType: 'physical' | 'digital';
  priceDzd: number;
  compareAtPriceDzd: number | null;
  stockQuantity: number;
  isFeatured: boolean;
  digitalAvailability: string | null;
  digitalActivationNote?: string | null;
  categoryId: number | null;
  categoryName: string;
  categorySlug: string;
  categoryGroup: string;
  primaryImage: string | null;
  images: ProductImageItem[];
  colors?: ProductColorOption[];
  averageRating: number;
  reviewCount: number;
  ratingDistribution?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface PublicReview {
  id: number;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  adminReply: string | null;
  createdAt: string;
}

export interface CarrierSummary {
  id: number;
  name: string;
  code: string;
  supportsHome: boolean;
  supportsStopDesk: boolean;
}

export interface ShippingRate {
  id: number;
  carrierId: number;
  wilayaCode: string;
  wilayaName: string;
  homePriceDzd: number;
  stopDeskPriceDzd: number;
  estimatedDays: string;
  isActive: boolean;
}

export interface SocialLinkItem {
  id: number;
  platform: string;
  label: string;
  urlOrHandle: string;
  pixelId?: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface StoreBootstrap {
  settings: StoreSettings;
  categories: Category[];
  socialLinks: SocialLinkItem[];
  carriers: CarrierSummary[];
  shippingRates: ShippingRate[];
  wilayas: { code: string; name: string; region: string }[];
}

export interface CartItem {
  productId: number;
  sku: string;
  name: string;
  slug: string;
  priceDzd: number;
  productType: 'physical' | 'digital';
  image: string | null;
  quantity: number;
  maxStock: number;
  selectedColor?: string;
}

export interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  role: string;
}
