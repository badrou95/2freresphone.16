import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  MessageCircle,
  Palette,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminFetch } from '../../lib/api';
import {
  DEFAULT_STORE_THEME_CONFIG,
  HomeSectionId,
  HomeThemePreset,
  StoreAccentColor,
  StoreBootstrap,
  StoreProduct,
  StoreSurfaceMode,
  StoreThemeConfig,
} from '../../types';
import { PaginationBar } from '../PaginationBar';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from './StoreSkeletons';

export const DEFAULT_HERO_IMG = '/src/assets/images/hero_2freres_tech_1795096637447.jpg';
export const DEFAULT_CAT_ACC_IMG = '/src/assets/images/cat_phone_accessories_1795096637386.jpg';
export const DEFAULT_CAT_GAMING_IMG = '/src/assets/images/cat_gaming_console_1795096637263.jpg';
export const DEFAULT_CAT_DIGITAL_IMG = '/src/assets/images/cat_digital_cards_1795096637686.jpg';

type HomeVisualKind =
  | 'home_hero'
  | 'home_cat_accessories'
  | 'home_cat_gaming'
  | 'home_cat_digital';

export const HOME_THEME_PRESETS: { id: HomeThemePreset; label: string; desc: string }[] = [
  {
    id: 'editorial',
    label: '1. Éditorial Classique 2FP',
    desc: 'Bannière 2 colonnes équilibrée (texte + recherche à gauche, grande photo à droite)',
  },
  {
    id: 'cyber_dark',
    label: '2. Tech & Gaming Dark',
    desc: 'Bannière sombre haute performance avec contrastes lumineux style gaming & high-tech',
  },
  {
    id: 'vitrine_centree',
    label: '3. Grande Bannière Immersive',
    desc: 'Bannière pleine largeur avec photo en toile de fond et barre de recherche centrale',
  },
  {
    id: 'bento_moderne',
    label: '4. Bento Grid Flagship',
    desc: 'Mosaïque moderne combinant la bannière principale et les cartes visuelles',
  },
  {
    id: 'catalogue_express',
    label: '5. Catalogue Direct & Conversion COD',
    desc: 'En-tête compact et accès immédiat aux produits dès le haut de la page',
  },
  {
    id: 'minimal_luxe',
    label: '6. Minimaliste Boutique Épuré',
    desc: 'Présentation aérée, cadres fins et mise en valeur studio des articles',
  },
];

export const STORE_ACCENT_COLORS: { id: StoreAccentColor; label: string; hex: string }[] = [
  { id: 'blue', label: 'Bleu Officiel 2FP', hex: '#1d4ed8' },
  { id: 'emerald', label: 'Émeraude Algérie', hex: '#059669' },
  { id: 'red', label: 'Rouge Performance', hex: '#dc2626' },
  { id: 'orange', label: 'Orange Énergie', hex: '#ea580c' },
  { id: 'violet', label: 'Violet Gaming', hex: '#7c3aed' },
  { id: 'amber', label: 'Or Prestige', hex: '#d97706' },
  { id: 'rose', label: 'Rose Moderne', hex: '#e11d48' },
  { id: 'slate', label: 'Noir Carbone', hex: '#0f172a' },
];

export const STORE_SURFACE_MODES: { id: StoreSurfaceMode; label: string }[] = [
  { id: 'light', label: 'Clair Classique' },
  { id: 'warm', label: 'Ivoire & Sable' },
  { id: 'graphite', label: 'Graphite & Acier' },
  { id: 'dark', label: 'Mode Sombre (Dark)' },
];

export function mergeStoreThemeConfig(raw?: Partial<StoreThemeConfig> | null): StoreThemeConfig {
  if (!raw) return DEFAULT_STORE_THEME_CONFIG;
  const validSections: HomeSectionId[] = [
    'promo_bar',
    'hero',
    'collections',
    'featured_strip',
    'catalog_grid',
    'trust_banner',
  ];
  const rawOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const mergedOrder: HomeSectionId[] = [
    ...rawOrder.filter((s): s is HomeSectionId => validSections.includes(s as HomeSectionId)),
    ...validSections.filter((s) => !rawOrder.includes(s)),
  ];

  return {
    ...DEFAULT_STORE_THEME_CONFIG,
    ...raw,
    sectionOrder: mergedOrder,
    enabledSections: {
      ...DEFAULT_STORE_THEME_CONFIG.enabledSections,
      ...(raw.enabledSections || {}),
    },
  };
}

interface StoreHomeProps {
  bootstrap: StoreBootstrap;
  products: StoreProduct[];
  loading?: boolean;
  navigate: (path: string) => void;
  onAddToCart: (product: StoreProduct) => void;
  onVisualUpdated?: () => void;
}

export function StoreHome({
  bootstrap,
  products,
  loading = false,
  navigate,
  onAddToCart,
  onVisualUpdated,
}: StoreHomeProps) {
  const { admin } = useAuth();
  const isAdmin = Boolean(admin);

  const theme = useMemo(
    () => mergeStoreThemeConfig(bootstrap.settings.themeConfig),
    [bootstrap.settings.themeConfig],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [homePage, setHomePage] = useState<number>(1);
  const [homePageSize, setHomePageSize] = useState<number>(theme.defaultPageSize || 6);
  const [uploadingSlot, setUploadingSlot] = useState<HomeVisualKind | null>(null);
  const [savingQuickTheme, setSavingQuickTheme] = useState(false);
  const [visualFeedback, setVisualFeedback] = useState<string | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (theme.defaultPageSize) {
      setHomePageSize(theme.defaultPageSize);
    }
  }, [theme.defaultPageSize]);

  const hv = bootstrap.settings.homeVisuals;
  const heroImageUrl = hv?.heroImageUrl || DEFAULT_HERO_IMG;
  const catAccImageUrl = hv?.catAccessoriesImageUrl || DEFAULT_CAT_ACC_IMG;
  const catGamingImageUrl = hv?.catGamingImageUrl || DEFAULT_CAT_GAMING_IMG;
  const catDigitalImageUrl = hv?.catDigitalImageUrl || DEFAULT_CAT_DIGITAL_IMG;

  const handleQuickThemeUpdate = async (patch: Partial<StoreThemeConfig>) => {
    setSavingQuickTheme(true);
    setVisualFeedback(null);
    try {
      const nextTheme: StoreThemeConfig = {
        ...theme,
        ...patch,
      };
      await adminFetch('/api/admin/store-theme', {
        method: 'POST',
        body: JSON.stringify({ themeConfig: nextTheme }),
      });
      setVisualFeedback('Thème et couleurs de la boutique appliqués en direct.');
      onVisualUpdated?.();
    } catch (err: any) {
      setVisualFeedback(err?.message || 'Erreur lors de la mise à jour du thème.');
    } finally {
      setSavingQuickTheme(false);
    }
  };

  const handleUploadSlotPhoto = async (slotKind: HomeVisualKind, file: File | undefined) => {
    if (!file) return;
    setUploadingSlot(slotKind);
    setVisualFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('kind', slotKind);
      await adminFetch('/api/admin/media/upload', {
        method: 'POST',
        body: fd,
      });
      setVisualFeedback('Photo mise à jour avec succès sur la page d’accueil.');
      onVisualUpdated?.();
    } catch (err: any) {
      setVisualFeedback(err?.message || 'Erreur lors du changement de photo.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleResetSlotPhoto = async (slotKind: HomeVisualKind) => {
    setUploadingSlot(slotKind);
    setVisualFeedback(null);
    try {
      await adminFetch('/api/admin/home-visuals', {
        method: 'POST',
        body: JSON.stringify({ kind: slotKind, url: null }),
      });
      setVisualFeedback('Photo d’accueil réinitialisée par défaut.');
      onVisualUpdated?.();
    } catch (err: any) {
      setVisualFeedback(err?.message || 'Erreur lors de la réinitialisation.');
    } finally {
      setUploadingSlot(null);
    }
  };

  // Order featured products first, followed by the rest of the catalog
  const orderedProducts = useMemo(() => {
    const featured = products.filter((p) => p.isFeatured);
    const others = products.filter((p) => !p.isFeatured);
    return [...featured, ...others];
  }, [products]);

  const featuredProducts = useMemo(() => {
    const feat = products.filter((p) => p.isFeatured);
    return (feat.length > 0 ? feat : products).slice(0, theme.catalogColumns === 4 ? 4 : 3);
  }, [products, theme.catalogColumns]);

  const totalHomePages = Math.max(1, Math.ceil(orderedProducts.length / homePageSize));
  const safeHomePage = Math.min(homePage, totalHomePages);

  const displayProducts = useMemo(() => {
    const start = (safeHomePage - 1) * homePageSize;
    return orderedProducts.slice(start, start + homePageSize);
  }, [orderedProducts, safeHomePage, homePageSize]);

  const handleHomePageChange = (nextPage: number) => {
    setHomePage(nextPage);
    if (showcaseRef.current) {
      showcaseRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue');
  };

  const collections: {
    slotKind: HomeVisualKind;
    isCustomized: boolean;
    title: string;
    description: string;
    image: string;
    path: string;
    count: number;
  }[] = [
    {
      slotKind: 'home_cat_accessories',
      isCustomized: Boolean(hv?.catAccessoriesImageUrl),
      title: theme.catAccessoriesTitle || 'Accessoires téléphoniques',
      description:
        theme.catAccessoriesDesc ||
        'Coques, verres trempés, chargeurs rapides GaN, câbles, écouteurs Bluetooth et batteries externes.',
      image: catAccImageUrl,
      path: '/catalogue?group=accessories',
      count: products.filter((p) => p.categoryGroup === 'accessories').length,
    },
    {
      slotKind: 'home_cat_gaming',
      isCustomized: Boolean(hv?.catGamingImageUrl),
      title: theme.catGamingTitle || 'Jeux vidéo & Gaming',
      description:
        theme.catGamingDesc ||
        'Jeux Xbox & PlayStation, comptes vérifiés, abonnements gaming et cartes cadeaux.',
      image: catGamingImageUrl,
      path: '/catalogue?group=gaming',
      count: products.filter((p) => p.categoryGroup === 'gaming').length,
    },
    {
      slotKind: 'home_cat_digital',
      isCustomized: Boolean(hv?.catDigitalImageUrl),
      title: theme.catDigitalTitle || 'Abonnements numériques',
      description:
        theme.catDigitalDesc ||
        'Netflix 4K, Snapchat+ et services numériques activés après validation de votre commande.',
      image: catDigitalImageUrl,
      path: '/catalogue?group=digital',
      count: products.filter((p) => p.categoryGroup === 'digital').length,
    },
  ];

  const renderHeroPhotoActionOverlay = () => {
    if (!isAdmin) return null;
    return (
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-blue-700 text-white text-xs font-bold shadow-lg cursor-pointer transition-colors">
          <Camera className="w-3.5 h-3.5" />
          <span>{uploadingSlot === 'home_hero' ? 'Envoi...' : 'Changer la photo'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploadingSlot !== null}
            className="hidden"
            onChange={(e) => {
              handleUploadSlotPhoto('home_hero', e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        {hv?.heroImageUrl && (
          <button
            type="button"
            disabled={uploadingSlot !== null}
            onClick={() => handleResetSlotPhoto('home_hero')}
            title="Réinitialiser la photo par défaut"
            className="p-1.5 rounded-lg bg-white/90 hover:bg-red-50 text-slate-700 hover:text-red-600 shadow-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  // Render Hero Section according to selected theme (`theme.homeTheme`)
  const renderHeroSection = () => {
    const heroTitle =
      theme.heroTitle ||
      'Accessoires mobile, gaming et abonnements livrés partout en Algérie.';
    const heroSubtitle =
      theme.heroSubtitle ||
      `${bootstrap.settings.tagline}. Commandez en quelques secondes sans créer de compte, avec livraison à domicile ou en STOP DESK dans les 58 wilayas.`;
    const heroBadge =
      theme.heroBadge || 'Boutique officielle en Algérie · Paiement à la livraison (DZD)';

    if (theme.homeTheme === 'cyber_dark') {
      return (
        <section className="bg-slate-950 text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{heroBadge}</span>
                </span>
                <h1
                  className="font-display font-extrabold tracking-tight leading-[1.08] text-white"
                  style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.3rem)' }}
                >
                  {heroTitle}
                </h1>
                <p className="text-base text-slate-300 leading-relaxed max-w-xl">{heroSubtitle}</p>

                {theme.heroShowSearch !== false && (
                  <form onSubmit={handleSearch} className="flex gap-2 max-w-lg pt-1">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Coque iPhone, chargeur 65W, Game Pass, Netflix..."
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-700 bg-slate-900 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors shrink-0"
                    >
                      Rechercher
                    </button>
                  </form>
                )}

                <div className="pt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/catalogue')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <span>{theme.heroCtaLabel || 'Explorer le catalogue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-slate-400">
                    ✓ 58 Wilayas · ✓ Paiement 100% à la livraison (COD)
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative rounded-2xl overflow-hidden bg-slate-900 border-2 border-blue-600/40 shadow-2xl h-full min-h-[300px]">
                  <img
                    src={heroImageUrl}
                    alt={heroTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {renderHeroPhotoActionOverlay()}
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (theme.homeTheme === 'vitrine_centree') {
      return (
        <section className="relative bg-slate-900 text-white overflow-hidden border-b border-slate-800">
          <img
            src={heroImageUrl}
            alt={heroTitle}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-900/60" />
          {renderHeroPhotoActionOverlay()}

          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 text-center space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-600 text-white text-xs font-bold shadow">
              {heroBadge}
            </span>
            <h1
              className="font-display font-extrabold tracking-tight text-white leading-[1.1] text-balance"
              style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.6rem)' }}
            >
              {heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
              {heroSubtitle}
            </p>

            {theme.heroShowSearch !== false && (
              <form onSubmit={handleSearch} className="flex gap-2 max-w-xl mx-auto pt-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un produit, une référence ou une marque..."
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl bg-white text-sm text-slate-900 placeholder:text-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold shadow-lg shrink-0"
                >
                  Rechercher
                </button>
              </form>
            )}

            <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-blue-400" />
                58 Wilayas Domicile &amp; Stop Desk
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Paiement à la livraison (COD)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-300" />
                Activation numérique rapide
              </span>
            </div>
          </div>
        </section>
      );
    }

    if (theme.homeTheme === 'bento_moderne') {
      return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-7 lg:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="inline-block px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                  {heroBadge}
                </span>
                <h1
                  className="font-display font-bold text-slate-900 tracking-tight leading-[1.1]"
                  style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.85rem)' }}
                >
                  {heroTitle}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {heroSubtitle}
                </p>
              </div>

              {theme.heroShowSearch !== false && (
                <form onSubmit={handleSearch} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Coque, chargeur, PS5, Netflix..."
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold shrink-0"
                  >
                    Rechercher
                  </button>
                </form>
              )}

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>58 Wilayas</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>100% COD</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Garanti 2FP</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 min-h-[280px]">
              <img
                src={heroImageUrl}
                alt={heroTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {renderHeroPhotoActionOverlay()}
              <div className="absolute bottom-3 left-3 right-3 p-4 rounded-xl bg-slate-900/85 text-white backdrop-blur-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">{bootstrap.settings.storeName}</p>
                  <p className="text-[11px] text-slate-300">
                    {products.length} articles disponibles en stock
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/catalogue')}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  {theme.heroCtaLabel || 'Voir tout'}
                </button>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (theme.homeTheme === 'catalogue_express') {
      return (
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-700 text-white text-[11px] font-bold">
                    COMMANDE EXPRESS COD
                  </span>
                  <span className="text-xs font-medium text-slate-600">{heroBadge}</span>
                </div>
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                  {heroTitle}
                </h1>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/catalogue')}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-bold"
                  >
                    Tous les produits ({products.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/catalogue?group=accessories')}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-blue-600 text-xs font-semibold text-slate-700"
                  >
                    {theme.catAccessoriesTitle || 'Accessoires'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/catalogue?group=gaming')}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-blue-600 text-xs font-semibold text-slate-700"
                  >
                    {theme.catGamingTitle || 'Gaming'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/catalogue?group=digital')}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-blue-600 text-xs font-semibold text-slate-700"
                  >
                    {theme.catDigitalTitle || 'Abonnements'}
                  </button>
                </div>
              </div>
              <div className="lg:col-span-4">
                <div className="relative rounded-xl overflow-hidden border border-slate-200 h-36 bg-slate-100">
                  <img
                    src={heroImageUrl}
                    alt={heroTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {renderHeroPhotoActionOverlay()}
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (theme.homeTheme === 'minimal_luxe') {
      return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                {heroBadge}
              </p>
              <h1
                className="font-display font-bold text-slate-900 tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(2rem, 3.5vw, 3rem)' }}
              >
                {heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{heroSubtitle}</p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/catalogue')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
                >
                  <span>{theme.heroCtaLabel || 'Explorer le catalogue'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="relative rounded-xl overflow-hidden border border-slate-200 aspect-[16/11] bg-slate-50">
                <img
                  src={heroImageUrl}
                  alt={heroTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {renderHeroPhotoActionOverlay()}
              </div>
            </div>
          </div>
        </section>
      );
    }

    // Default: 'editorial' (1. Éditorial Classique 2FP)
    return (
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-blue-700 tracking-wide">{heroBadge}</p>
              <h1
                className="mt-3 font-display font-bold text-slate-900 tracking-tight leading-[1.1] text-balance"
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
              >
                {heroTitle}
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                {heroSubtitle}
              </p>

              {theme.heroShowSearch !== false && (
                <form onSubmit={handleSearch} className="mt-7 flex gap-2 max-w-lg">
                  <label htmlFor="home-search" className="sr-only">
                    Rechercher un produit
                  </label>
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="home-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Coque iPhone, chargeur 65W, Game Pass, Netflix..."
                      className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Rechercher
                  </button>
                </form>
              )}

              <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>58 wilayas Domicile &amp; Stop Desk</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Paiement à la livraison (COD)</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0" />
                  <span>Produits numériques protégés</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-xl overflow-hidden bg-slate-100 border border-slate-200 h-full min-h-[280px] group">
                <img
                  src={heroImageUrl}
                  alt={heroTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {renderHeroPhotoActionOverlay()}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  };

  // Render each homepage section ("étage") by its ID
  const renderSectionById = (sectionId: HomeSectionId) => {
    if (theme.enabledSections?.[sectionId] === false) return null;

    switch (sectionId) {
      case 'promo_bar':
        return (
          <div key="promo_bar" className="bg-blue-700 text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{theme.promoBarText || DEFAULT_STORE_THEME_CONFIG.promoBarText}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/catalogue')}
                className="underline font-bold hover:opacity-90"
              >
                Voir les offres →
              </button>
            </div>
          </div>
        );

      case 'hero':
        return <React.Fragment key="hero">{renderHeroSection()}</React.Fragment>;

      case 'collections':
        return (
          <section key="collections" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display font-bold text-2xl text-slate-900 tracking-tight">
                  {theme.collectionsTitle || 'Nos rayons'}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {theme.collectionsSubtitle ||
                    'Trois pôles spécialisés gérés directement en stock par 2Frères Phone.'}
                </p>
              </div>
              <a
                href="/catalogue"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/catalogue');
                }}
                className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Tout voir</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {collections.map((col) => (
                <div
                  key={col.slotKind}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors relative"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    <a
                      href={col.path}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(col.path);
                      }}
                      className="block w-full h-full"
                    >
                      <img
                        src={col.image}
                        alt={col.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </a>

                    {isAdmin && (
                      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                        <label
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/90 hover:bg-blue-700 text-white text-[11px] font-bold shadow-lg cursor-pointer transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>
                            {uploadingSlot === col.slotKind ? 'Envoi...' : 'Changer la photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot !== null}
                            className="hidden"
                            onChange={(e) => {
                              handleUploadSlotPhoto(col.slotKind, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {col.isCustomized && (
                          <button
                            type="button"
                            disabled={uploadingSlot !== null}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleResetSlotPhoto(col.slotKind);
                            }}
                            title="Réinitialiser la photo par défaut"
                            className="p-1.5 rounded-lg bg-white/90 hover:bg-red-50 text-slate-700 hover:text-red-600 shadow-lg"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <a
                    href={col.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(col.path);
                    }}
                    className="p-5 flex-1 flex flex-col"
                  >
                    <p className="text-xs text-slate-500 tabular-nums">
                      {col.count} article{col.count > 1 ? 's' : ''} disponibles
                    </p>
                    <h3 className="mt-1 font-display font-semibold text-lg text-slate-900 group-hover:text-blue-700 transition-colors">
                      {col.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed flex-1">
                      {col.description}
                    </p>
                  </a>
                </div>
              ))}
            </div>
          </section>
        );

      case 'featured_strip':
        if (featuredProducts.length === 0) return null;
        return (
          <section key="featured_strip" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-700" />
                  <h2 className="font-display font-bold text-xl text-slate-900">
                    {theme.featuredStripTitle || 'Sélection Vedette & Meilleures Ventes'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/catalogue')}
                  className="text-xs font-bold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
                >
                  <span>Voir tout le stock</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  theme.catalogColumns === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                } gap-5`}
              >
                {featuredProducts.map((product) => (
                  <ProductCard
                    key={`feat-${product.id}`}
                    product={product}
                    onSelect={(slug) => navigate(`/produit/${slug}`)}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            </div>
          </section>
        );

      case 'catalog_grid':
        return (
          <section
            key="catalog_grid"
            ref={showcaseRef}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-2xl text-slate-900 tracking-tight">
                  {theme.catalogTitle || 'Sélection & Catalogue'}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {theme.catalogSubtitle ||
                    `Prix transparents en Dinars algériens (DZD) · Navigation par pages (${homePageSize} produits par page).`}
                </p>
              </div>
              <a
                href="/catalogue"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/catalogue');
                }}
                className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Filtres avancés du catalogue</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                theme.catalogColumns === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
              } gap-6`}
            >
              {loading
                ? Array.from({ length: 6 }).map((_, idx) => <ProductCardSkeleton key={idx} />)
                : displayProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={(slug) => navigate(`/produit/${slug}`)}
                      onAddToCart={onAddToCart}
                    />
                  ))}
            </div>

            {!loading && orderedProducts.length > 0 && (
              <PaginationBar
                currentPage={safeHomePage}
                totalItems={orderedProducts.length}
                pageSize={homePageSize}
                pageSizeOptions={[6, 8, 9, 12]}
                onPageChange={handleHomePageChange}
                onPageSizeChange={(size) => {
                  setHomePageSize(size);
                  setHomePage(1);
                }}
              />
            )}
          </section>
        );

      case 'trust_banner': {
        const whatsappDigits = bootstrap.settings.whatsappPhone.replace(/\D/g, '');
        return (
          <section key="trust_banner" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900">
                    {theme.trustBannerTitle || 'Pourquoi commander chez 2Frères Phone Algérie ?'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Expédition rapide 58 Wilayas · Paiement à la livraison en Dinars algériens (DZD)
                  </p>
                </div>
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Assistance &amp; Commande WhatsApp</span>
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-700 font-bold text-sm">
                    <Truck className="w-4 h-4" />
                    <span>Livraison 58 Wilayas</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Livraison à domicile ou en bureau Stop Desk partout en Algérie avec suivi de colis en temps réel.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Paiement 100% à la livraison</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Aucune carte bancaire requise pour vos accessoires physiques : réglez en espèces en DZD à la réception.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                    <ShieldCheck className="w-4 h-4 text-blue-700" />
                    <span>Garantie &amp; Support 2Frères Phone</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Articles contrôlés en stock et accompagnement client réactif sur WhatsApp 7j/7.
                  </p>
                </div>
              </div>
            </div>
          </section>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="space-y-14 pb-20">
      {/* Live Admin Theme & Homepage Customizer Bar (Visible only to logged-in Admins) */}
      {isAdmin && (
        <div className="bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-xs font-bold">
                2FP ThemeStudio (Mode Admin) :
              </span>
              <select
                value={theme.homeTheme}
                disabled={savingQuickTheme}
                onChange={(e) =>
                  handleQuickThemeUpdate({ homeTheme: e.target.value as HomeThemePreset })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white"
              >
                {HOME_THEME_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              <select
                value={theme.surfaceMode}
                disabled={savingQuickTheme}
                onChange={(e) =>
                  handleQuickThemeUpdate({ surfaceMode: e.target.value as StoreSurfaceMode })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white"
              >
                {STORE_SURFACE_MODES.map((s) => (
                  <option key={s.id} value={s.id}>
                    Fond : {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-400">Couleur :</span>
              <div className="flex items-center gap-1.5">
                {STORE_ACCENT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={savingQuickTheme}
                    onClick={() => handleQuickThemeUpdate({ accentColor: c.id })}
                    title={c.label}
                    className={`w-5 h-5 rounded-full border-2 transition-transform ${
                      theme.accentColor === c.id
                        ? 'border-white scale-115 ring-2 ring-white/40'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="ml-2 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Modifier les étages &amp; textes →
              </button>
            </div>
          </div>
        </div>
      )}

      {isAdmin && visualFeedback && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center justify-between">
            <span>{visualFeedback}</span>
            <button
              type="button"
              onClick={() => setVisualFeedback(null)}
              className="underline font-bold"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* Render Homepage Sections ("Étages") in the configured order */}
      {theme.sectionOrder.map((sectionId) => renderSectionById(sectionId))}
    </div>
  );
}
