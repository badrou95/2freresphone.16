import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { categories, productImages, products } from '../db/schema.ts';

export type DetectedProductVisualKind =
  | 'case'
  | 'screen_protector'
  | 'charger'
  | 'cable'
  | 'earbuds_wireless'
  | 'earphones_wired'
  | 'powerbank'
  | 'holder'
  | 'smartwatch'
  | 'gaming'
  | 'digital'
  | 'accessory_generic';

interface ProductRecordForPhoto {
  id: number;
  sku: string;
  barcode: string | null;
  externalRef: string | null;
  name: string;
  brand: string | null;
  categoryId: number | null;
  categoryName?: string;
  productType: string;
  priceDzd: number;
}

function escapeXml(unsafe: string): string {
  return String(unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function detectProductVisualKind(
  name: string,
  sku: string,
  categoryName = '',
  productType = 'physical',
): {
  kind: DetectedProductVisualKind;
  badgeLabel: string;
  accentHex: string;
  secondaryHex: string;
  specBadges: string[];
} {
  const hay = `${name} ${sku} ${categoryName}`.toLowerCase();

  if (
    productType === 'digital' ||
    /netflix|snapchat|iptv|abonnement|spotify|shahid|gift\s*card|carte\s*cadeau|code\s*num|psn|steam|apple\s*id|icloud/.test(
      hay,
    )
  ) {
    return {
      kind: 'digital',
      badgeLabel: 'CARTE & ABONNEMENT NUMÉRIQUE',
      accentHex: '#7c3aed',
      secondaryHex: '#4f46e5',
      specBadges: ['Activation Rapide', 'Code Officiel', 'Garanti 2FP'],
    };
  }

  if (/ps5|ps4|playstation|xbox|nintendo|switch|manette|dualshock|dualsense|gaming|jeu\s+vid|fc\s*2[456]|fifa|gta/.test(hay)) {
    return {
      kind: 'gaming',
      badgeLabel: 'GAMING & CONSOLE',
      accentHex: '#1d4ed8',
      secondaryHex: '#1e3a8a',
      specBadges: ['Édition Officielle', 'Haute Performance', 'Compatible Console'],
    };
  }

  if (/verre\s*tremp|incassable|anti[\s-]*espion|privacy|ceramic|c[eé]ramique|film\s*hydrogel|9h|9d|lentille\s*cam|protection\s*[eé]cran/.test(hay)) {
    return {
      kind: 'screen_protector',
      badgeLabel: 'PROTECTION ÉCRAN 9H',
      accentHex: '#0284c7',
      secondaryHex: '#0369a1',
      specBadges: ['Dureté 9H Intégral', 'Anti-Traces HD', 'Pose Sans Bulles'],
    };
  }

  if (/coque|pochette|[eé]tui|silicon|magsafe|antichoc|case|cover|bumper/.test(hay)) {
    return {
      kind: 'case',
      badgeLabel: 'COQUE & PROTECTION',
      accentHex: '#2563eb',
      secondaryHex: '#1e40af',
      specBadges: ['Protection Antichoc', 'Découpes Précises', 'Finition Premium'],
    };
  }

  if (/kit\s*oreillette|filaire|jack\s*3\.?5|earpods|ecouteur.*fil|écouteur.*fil|hf\s|handsfree|pi[eé]ton/.test(hay)) {
    return {
      kind: 'earphones_wired',
      badgeLabel: 'KIT OREILLETTE FILAIRE',
      accentHex: '#0891b2',
      secondaryHex: '#155e75',
      specBadges: ['Son Haute Clarté', 'Micro HD Intégré', 'Câble Renforcé'],
    };
  }

  if (/airpods|tws|bluetooth|[eé]couteur|ecouteur|casque|buds|earbuds|audio|baffle|speaker|enceinte/.test(hay)) {
    return {
      kind: 'earbuds_wireless',
      badgeLabel: 'AUDIO & BLUETOOTH TWS',
      accentHex: '#1d4ed8',
      secondaryHex: '#0f172a',
      specBadges: ['Bluetooth 5.3', 'Basses Puissantes', 'Autonomie Longue Durée'],
    };
  }

  if (/power\s*bank|batterie\s*externe|10000\s*mah|20000\s*mah|30000\s*mah|5000\s*mah|magsafe\s*bat/.test(hay)) {
    return {
      kind: 'powerbank',
      badgeLabel: 'BATTERIE EXTERNE POWERBANK',
      accentHex: '#059669',
      secondaryHex: '#065f46',
      specBadges: ['Haute Capacité mAh', 'Fast Charge PD', 'Protection Multi-Surtension'],
    };
  }

  if (/c[aâ]ble|cordon|lightning|type[\s-]*c\s*to|usb[\s-]*c\s*to|micro[\s-]*usb|data\s*cable/.test(hay) && !/chargeur\s*complet|bo[iî]tier/.test(hay)) {
    return {
      kind: 'cable',
      badgeLabel: 'CÂBLE CHARGE & DATA',
      accentHex: '#ea580c',
      secondaryHex: '#9a3412',
      specBadges: ['Charge Rapide & Sync', 'Gaine Renforcée', 'Connecteurs Métal'],
    };
  }

  if (/chargeur|adaptateur|secteur|gan|fast\s*charge|super\s*fast|20w|25w|33w|45w|65w|67w|120w|allume[\s-]*cigare|charge\s*sans\s*fil|induct/.test(hay)) {
    return {
      kind: 'charger',
      badgeLabel: 'CHARGEUR RAPIDE PRO',
      accentHex: '#16a34a',
      secondaryHex: '#166534',
      specBadges: ['Power Delivery Fast', 'Anti-Surchauffe', 'Charge Intelligente'],
    };
  }

  if (/support|holder|voiture|tr[eé]pied|ring\s*light|stabilisateur|ventouse|magn[eé]tique\s*auto|bureau/.test(hay)) {
    return {
      kind: 'holder',
      badgeLabel: 'SUPPORT SMARTPHONE',
      accentHex: '#475569',
      secondaryHex: '#1e293b',
      specBadges: ['Maintien Ultra-Stable', 'Rotation 360°', 'Universel Smartphone'],
    };
  }

  if (/montre|watch|smartwatch|bracelet|band\s*[0-9]/.test(hay)) {
    return {
      kind: 'smartwatch',
      badgeLabel: 'MONTRE CONNECTÉE',
      accentHex: '#0f172a',
      secondaryHex: '#334155',
      specBadges: ['Écran HD Tactile', 'Notifications & Sport', 'Étanche IP68'],
    };
  }

  return {
    kind: 'accessory_generic',
    badgeLabel: 'ACCESSOIRE TÉLÉPHONIE PRO',
    accentHex: '#1d4ed8',
    secondaryHex: '#0f172a',
    specBadges: ['Qualité Vérifiée', 'Référence Certifiée', 'Stock 2Frères Phone'],
  };
}

function renderCenterIllustrationSvg(
  kind: DetectedProductVisualKind,
  accentHex: string,
  secondaryHex: string,
  refLabel: string,
  brandLabel: string,
  variantAngle: 1 | 2,
): string {
  const safeRef = escapeXml(refLabel.slice(0, 22));
  const safeBrand = escapeXml((brandLabel || '2FRÈRES PHONE').toUpperCase().slice(0, 18));

  switch (kind) {
    case 'case':
      return variantAngle === 1
        ? `
        <!-- Studio Phone Case Front/Back Packshot -->
        <g transform="translate(250, 135)">
          <rect x="20" y="15" width="260" height="470" rx="44" fill="#0f172a" opacity="0.08" />
          <rect x="10" y="5" width="260" height="470" rx="42" fill="url(#prodGrad)" stroke="${accentHex}" stroke-width="5" />
          <rect x="22" y="17" width="236" height="446" rx="34" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2" />
          <!-- Camera Island -->
          <rect x="34" y="32" width="98" height="102" rx="22" fill="${secondaryHex}" stroke="#ffffff" stroke-opacity="0.4" stroke-width="2.5" />
          <circle cx="62" cy="60" r="18" fill="#0f172a" stroke="#cbd5e1" stroke-width="3" />
          <circle cx="62" cy="60" r="7" fill="#38bdf8" opacity="0.7" />
          <circle cx="62" cy="105" r="18" fill="#0f172a" stroke="#cbd5e1" stroke-width="3" />
          <circle cx="62" cy="105" r="7" fill="#38bdf8" opacity="0.7" />
          <circle cx="104" cy="82" r="15" fill="#0f172a" stroke="#cbd5e1" stroke-width="2.5" />
          <circle cx="104" cy="52" r="6" fill="#fef08a" />
          <!-- MagSafe Ring -->
          <circle cx="140" cy="255" r="66" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="10" />
          <rect x="135" y="335" width="10" height="36" rx="5" fill="#ffffff" opacity="0.75" />
          <text x="140" y="425" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="2" opacity="0.9">${safeBrand}</text>
        </g>`
        : `
        <!-- Dual Angle Case + Bumper Shock Protection -->
        <g transform="translate(185, 145)">
          <rect x="0" y="30" width="220" height="420" rx="38" fill="#f8fafc" stroke="#94a3b8" stroke-width="4" />
          <rect x="18" y="55" width="184" height="365" rx="24" fill="#e2e8f0" />
          <text x="110" y="235" text-anchor="middle" fill="#334155" font-family="monospace" font-size="15" font-weight="700">${safeRef}</text>
          <g transform="translate(190, 0)">
            <rect x="0" y="0" width="235" height="445" rx="40" fill="url(#prodGrad)" stroke="${accentHex}" stroke-width="5" />
            <rect x="26" y="26" width="86" height="88" rx="18" fill="${secondaryHex}" stroke="#ffffff" stroke-opacity="0.5" stroke-width="2" />
            <circle cx="52" cy="52" r="14" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.5" />
            <circle cx="52" cy="88" r="14" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.5" />
            <circle cx="88" cy="70" r="12" fill="#0f172a" stroke="#e2e8f0" stroke-width="2" />
            <circle cx="118" cy="240" r="56" fill="none" stroke="#ffffff" stroke-opacity="0.8" stroke-width="9" />
          </g>
        </g>`;

    case 'screen_protector':
      return `
        <!-- 9H Tempered Glass Studio Packshot -->
        <g transform="translate(215, 130)">
          <!-- Phone Base -->
          <rect x="25" y="25" width="245" height="465" rx="38" fill="#1e293b" stroke="#475569" stroke-width="4" />
          <rect x="37" y="37" width="221" height="441" rx="30" fill="#0f172a" />
          <!-- Floating Tempered Glass Layer -->
          <g transform="translate(105, -10)">
            <rect x="10" y="15" width="240" height="460" rx="36" fill="#38bdf8" fill-opacity="0.16" stroke="#0284c7" stroke-width="4" />
            <rect x="20" y="25" width="220" height="440" rx="30" fill="url(#glassSheen)" stroke="#38bdf8" stroke-width="1.5" />
            <rect x="95" y="36" width="70" height="14" rx="7" fill="#0f172a" opacity="0.6" />
            <!-- 9H Shield Badge -->
            <circle cx="130" cy="235" r="56" fill="#0284c7" stroke="#ffffff" stroke-width="4" />
            <text x="130" y="247" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="34" font-weight="900">9H</text>
            <text x="130" y="325" text-anchor="middle" fill="#0369a1" font-family="system-ui, sans-serif" font-size="15" font-weight="800" letter-spacing="1.5">HD GLASS PRO</text>
          </g>
        </g>`;

    case 'charger':
      return `
        <!-- Fast Charger Adapter Studio Packshot -->
        <g transform="translate(230, 145)">
          <!-- EU Pins -->
          <rect x="115" y="15" width="16" height="75" rx="8" fill="#94a3b8" stroke="#64748b" stroke-width="2" />
          <rect x="209" y="15" width="16" height="75" rx="8" fill="#94a348" stroke="#64748b" stroke-width="2" />
          <path d="M95 85 L245 85 L265 135 L75 135 Z" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="3" />
          <!-- Charger Body -->
          <rect x="45" y="125" width="250" height="310" rx="36" fill="#ffffff" stroke="#cbd5e1" stroke-width="5" />
          <rect x="65" y="145" width="210" height="270" rx="26" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />
          <!-- USB-C & USB-A Ports Panel -->
          <rect x="95" y="175" width="150" height="82" rx="18" fill="#0f172a" />
          <rect x="135" y="196" width="70" height="18" rx="9" fill="#38bdf8" stroke="#94a3b8" stroke-width="2" />
          <rect x="125" y="226" width="90" height="20" rx="4" fill="#f97316" stroke="#94a3b8" stroke-width="2" />
          <!-- Fast Charge Watt Badge -->
          <circle cx="170" cy="330" r="46" fill="${accentHex}" />
          <path d="M174 300 L154 332 L171 332 L166 360 L188 326 L171 326 Z" fill="#ffffff" />
          <text x="170" y="402" text-anchor="middle" fill="#0f172a" font-family="system-ui, sans-serif" font-size="15" font-weight="800" letter-spacing="1.5">${safeBrand} FAST PD</text>
        </g>`;

    case 'cable':
      return `
        <!-- Braided Fast Charge Cable Studio Packshot -->
        <g transform="translate(180, 150)">
          <!-- Coiled Cable Loop -->
          <ellipse cx="220" cy="245" rx="155" ry="135" fill="none" stroke="#1e293b" stroke-width="26" />
          <ellipse cx="220" cy="245" rx="155" ry="135" fill="none" stroke="${accentHex}" stroke-width="20" stroke-dasharray="14 10" />
          <!-- Left Connector (USB-C) -->
          <g transform="translate(55, 75)">
            <rect x="0" y="0" width="54" height="36" rx="6" fill="#94a3b8" stroke="#475569" stroke-width="2.5" />
            <rect x="-12" y="36" width="78" height="92" rx="14" fill="#0f172a" stroke="${accentHex}" stroke-width="3" />
            <text x="27" y="88" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="13" font-weight="800">USB-C</text>
          </g>
          <!-- Right Connector (Lightning / Type-C) -->
          <g transform="translate(325, 75)">
            <rect x="0" y="0" width="54" height="36" rx="6" fill="#cbd5e1" stroke="#64748b" stroke-width="2.5" />
            <rect x="-12" y="36" width="78" height="92" rx="14" fill="#0f172a" stroke="${accentHex}" stroke-width="3" />
            <path d="M30 62 L18 84 L28 84 L24 104 L38 80 L28 80 Z" fill="#38bdf8" />
          </g>
          <rect x="130" y="220" width="180" height="50" rx="25" fill="#ffffff" stroke="#cbd5e1" stroke-width="3" />
          <text x="220" y="251" text-anchor="middle" fill="#0f172a" font-family="monospace" font-size="16" font-weight="800">${safeRef}</text>
        </g>`;

    case 'earbuds_wireless':
      return `
        <!-- Wireless TWS Earbuds + Charging Case Studio Packshot -->
        <g transform="translate(210, 145)">
          <!-- Left Earbud -->
          <g transform="translate(65, 10)">
            <rect x="28" y="55" width="28" height="95" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="4" />
            <ellipse cx="52" cy="48" rx="44" ry="36" fill="#ffffff" stroke="#cbd5e1" stroke-width="4" />
            <ellipse cx="68" cy="48" rx="16" ry="22" fill="#0f172a" />
          </g>
          <!-- Right Earbud -->
          <g transform="translate(215, 10)">
            <rect x="44" y="55" width="28" height="95" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="4" />
            <ellipse cx="48" cy="48" rx="44" ry="36" fill="#ffffff" stroke="#cbd5e1" stroke-width="4" />
            <ellipse cx="32" cy="48" rx="16" ry="22" fill="#0f172a" />
          </g>
          <!-- Charging Case -->
          <rect x="45" y="155" width="290" height="260" rx="68" fill="#ffffff" stroke="#cbd5e1" stroke-width="6" />
          <line x1="48" y1="245" x2="332" y2="245" stroke="#cbd5e1" stroke-width="4" />
          <rect x="155" y="233" width="70" height="24" rx="12" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2" />
          <!-- Status LED -->
          <circle cx="190" cy="305" r="8" fill="#22c55e" />
          <circle cx="190" cy="305" r="15" fill="#22c55e" opacity="0.25" />
          <text x="190" y="365" text-anchor="middle" fill="#334155" font-family="system-ui, sans-serif" font-size="15" font-weight="800" letter-spacing="2">${safeBrand} PRO TWS</text>
        </g>`;

    case 'earphones_wired':
      return `
        <!-- Wired Earphones / Kit Oreillette Studio Packshot -->
        <g transform="translate(190, 140)">
          <!-- Y-Cord & Loop -->
          <path d="M115 120 Q115 280 210 330 Q305 280 305 120" fill="none" stroke="#334155" stroke-width="8" stroke-linecap="round" />
          <line x1="210" y1="330" x2="210" y2="430" stroke="#334155" stroke-width="9" stroke-linecap="round" />
          <!-- Left Earphone Head -->
          <g transform="translate(60, 40)">
            <ellipse cx="55" cy="52" rx="46" ry="36" fill="#ffffff" stroke="#94a3b8" stroke-width="4" />
            <circle cx="72" cy="52" r="14" fill="#0f172a" />
            <rect x="46" y="84" width="18" height="44" rx="9" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3" />
          </g>
          <!-- Right Earphone Head -->
          <g transform="translate(250, 40)">
            <ellipse cx="55" cy="52" rx="46" ry="36" fill="#ffffff" stroke="#94a3b8" stroke-width="4" />
            <circle cx="38" cy="52" r="14" fill="#0f172a" />
            <rect x="46" y="84" width="18" height="44" rx="9" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3" />
          </g>
          <!-- Inline Remote Control & Mic -->
          <rect x="278" y="210" width="32" height="86" rx="12" fill="#ffffff" stroke="#64748b" stroke-width="3" />
          <circle cx="294" cy="253" r="6" fill="${accentHex}" />
          <!-- Connector Plug (Jack 3.5 / Type-C / Lightning) -->
          <rect x="182" y="420" width="56" height="48" rx="10" fill="#0f172a" stroke="${accentHex}" stroke-width="3" />
          <text x="210" y="449" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="11" font-weight="800">AUDIO HD</text>
        </g>`;

    case 'powerbank':
      return `
        <!-- PowerBank External Battery Studio Packshot -->
        <g transform="translate(245, 130)">
          <rect x="15" y="15" width="280" height="465" rx="38" fill="url(#prodGrad)" stroke="#0f172a" stroke-width="5" />
          <rect x="33" y="33" width="244" height="429" rx="28" fill="none" stroke="#ffffff" stroke-opacity="0.25" stroke-width="2" />
          <!-- Digital Percentage LED Screen -->
          <rect x="75" y="65" width="160" height="86" rx="20" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5" />
          <text x="155" y="122" text-anchor="middle" fill="#22c55e" font-family="monospace" font-size="40" font-weight="900">100%</text>
          <!-- Fast Charge Magnetic Ring -->
          <circle cx="155" cy="280" r="66" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="8" stroke-dasharray="18 10" />
          <path d="M160 248 L138 282 L156 282 L150 314 L174 278 L156 278 Z" fill="#fef08a" />
          <text x="155" y="418" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="16" font-weight="800" letter-spacing="2">${safeBrand}</text>
        </g>`;

    default:
      return `
        <!-- High-Tech Product Box & Device Packshot -->
        <g transform="translate(215, 135)">
          <rect x="20" y="15" width="330" height="450" rx="32" fill="url(#prodGrad)" stroke="${accentHex}" stroke-width="5" />
          <rect x="42" y="38" width="286" height="404" rx="22" fill="#0f172a" fill-opacity="0.22" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2" />
          <circle cx="185" cy="195" r="72" fill="#ffffff" fill-opacity="0.16" stroke="#ffffff" stroke-width="4" />
          <text x="185" y="206" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="34" font-weight="900">2FP</text>
          <rect x="65" y="305" width="240" height="46" rx="14" fill="#ffffff" />
          <text x="185" y="334" text-anchor="middle" fill="#0f172a" font-family="monospace" font-size="16" font-weight="800">${safeRef}</text>
          <text x="185" y="395" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="15" font-weight="800" letter-spacing="2">${safeBrand}</text>
        </g>`;
  }
}

export function generateStudioProductPhotoDataUri(
  product: ProductRecordForPhoto,
  photoNumber: 1 | 2,
): string {
  const refCode = (product.sku || product.barcode || product.externalRef || `2FP-${product.id}`).trim();
  const brandName = (product.brand || '2Frères Phone').trim();
  const categoryName = (product.categoryName || 'Catalogue 2Frères Phone').trim();
  const detected = detectProductVisualKind(
    product.name,
    refCode,
    categoryName,
    product.productType,
  );

  const cleanName = product.name.trim();
  const titleLine1 = escapeXml(cleanName.slice(0, 38));
  const titleLine2 = escapeXml(cleanName.length > 38 ? cleanName.slice(38, 76) : '');
  const safeRef = escapeXml(refCode.slice(0, 28));
  const safeBarcode = escapeXml((product.barcode || refCode).slice(0, 24));
  const safeBrand = escapeXml(brandName.slice(0, 24));
  const safeCat = escapeXml(categoryName.slice(0, 30));
  const safeBadge = escapeXml(detected.badgeLabel);

  if (photoNumber === 1) {
    // PHOTO 1: Pure White Studio Packshot (Main Catalog Image)
    const centerArt = renderCenterIllustrationSvg(
      detected.kind,
      detected.accentHex,
      detected.secondaryHex,
      refCode,
      brandName,
      1,
    );

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <linearGradient id="prodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${detected.accentHex}" />
      <stop offset="100%" stop-color="${detected.secondaryHex}" />
    </linearGradient>
    <linearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.85" />
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.8" />
    </linearGradient>
    <radialGradient id="studioFloor" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#cbd5e1" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Pure White Studio Background -->
  <rect width="800" height="800" fill="#ffffff" />
  <rect x="16" y="16" width="768" height="768" rx="28" fill="none" stroke="#e2e8f0" stroke-width="3" />

  <!-- Top Header Bar: Category Badge + Reference SKU Pill -->
  <rect x="44" y="42" width="310" height="38" rx="19" fill="${detected.accentHex}" />
  <text x="199" y="66" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="800" letter-spacing="1.2">${safeBadge}</text>

  <rect x="520" y="42" width="236" height="38" rx="12" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2" />
  <text x="638" y="66" text-anchor="middle" fill="#0f172a" font-family="monospace" font-size="14" font-weight="800">RÉF: ${safeRef}</text>

  <!-- Studio Floor Soft Shadow -->
  <ellipse cx="400" cy="615" rx="210" ry="24" fill="url(#studioFloor)" />

  <!-- Main Product Studio Vector Packshot -->
  ${centerArt}

  <!-- Bottom Product Designation & Brand Studio Card -->
  <rect x="44" y="645" width="712" height="115" rx="20" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2.5" />
  <text x="72" y="684" fill="#0f172a" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800">${titleLine1}</text>
  ${
    titleLine2
      ? `<text x="72" y="712" fill="#334155" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700">${titleLine2}</text>`
      : `<text x="72" y="712" fill="#475569" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600">${safeCat} · Marque : ${safeBrand}</text>`
  }
  <text x="72" y="742" fill="${detected.accentHex}" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="800" letter-spacing="0.8">2FRÈRES PHONE · PHOTO STUDIO AUTO-GÉNÉRÉE VIA RÉFÉRENCE</text>
</svg>`;

    return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
  }

  // PHOTO 2: Technical Reference Sheet & Dual-Angle Studio View
  const secondArt = renderCenterIllustrationSvg(
    detected.kind,
    detected.secondaryHex,
    detected.accentHex,
    refCode,
    brandName,
    2,
  );
  const spec1 = escapeXml(detected.specBadges[0] || 'Qualité Certifiée');
  const spec2 = escapeXml(detected.specBadges[1] || 'Référence Officielle');
  const spec3 = escapeXml(detected.specBadges[2] || 'Livraison 58 Wilayas');

  const svg2 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <linearGradient id="prodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${detected.secondaryHex}" />
      <stop offset="100%" stop-color="${detected.accentHex}" />
    </linearGradient>
    <linearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.8" />
    </linearGradient>
  </defs>

  <rect width="800" height="800" fill="#ffffff" />
  <rect x="16" y="16" width="768" height="768" rx="28" fill="#f8fafc" stroke="#cbd5e1" stroke-width="3" />

  <!-- Top Technical Banner -->
  <rect x="44" y="42" width="712" height="64" rx="16" fill="#0f172a" />
  <text x="72" y="72" fill="#38bdf8" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="800" letter-spacing="1.5">FICHE TECHNIQUE &amp; RÉFÉRENCE STOCK · VUE #2</text>
  <text x="72" y="94" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="800">${titleLine1}</text>
  <rect x="555" y="55" width="180" height="38" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5" />
  <text x="645" y="79" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="14" font-weight="800">${safeRef}</text>

  <!-- Secondary Angle Illustration -->
  <g transform="translate(-45, 5) scale(0.88)">
    ${secondArt}
  </g>

  <!-- Right Side Technical Specs & Barcode Box -->
  <g transform="translate(475, 155)">
    <rect x="0" y="0" width="280" height="430" rx="20" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" />
    <text x="24" y="38" fill="#64748b" font-family="system-ui, sans-serif" font-size="11" font-weight="800" letter-spacing="1">RÉFÉRENCE CATALOGUE</text>
    <text x="24" y="64" fill="#0f172a" font-family="monospace" font-size="18" font-weight="800">${safeRef}</text>

    <line x1="24" y1="84" x2="256" y2="84" stroke="#e2e8f0" stroke-width="1.5" />

    <text x="24" y="112" fill="#64748b" font-family="system-ui, sans-serif" font-size="11" font-weight="800" letter-spacing="1">MARQUE / RAYON</text>
    <text x="24" y="136" fill="#0f172a" font-family="system-ui, sans-serif" font-size="15" font-weight="700">${safeBrand}</text>
    <text x="24" y="158" fill="#475569" font-family="system-ui, sans-serif" font-size="13" font-weight="600">${safeCat}</text>

    <line x1="24" y1="178" x2="256" y2="178" stroke="#e2e8f0" stroke-width="1.5" />

    <!-- 3 Key Feature Pills -->
    <rect x="24" y="198" width="232" height="36" rx="10" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1.5" />
    <text x="40" y="221" fill="#1e40af" font-family="system-ui, sans-serif" font-size="13" font-weight="700">✓ ${spec1}</text>

    <rect x="24" y="246" width="232" height="36" rx="10" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="1.5" />
    <text x="40" y="269" fill="#065f46" font-family="system-ui, sans-serif" font-size="13" font-weight="700">✓ ${spec2}</text>

    <rect x="24" y="294" width="232" height="36" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5" />
    <text x="40" y="317" fill="#334155" font-family="system-ui, sans-serif" font-size="13" font-weight="700">✓ ${spec3}</text>

    <!-- Visual Barcode Bars -->
    <g transform="translate(38, 350)">
      <rect x="0" y="0" width="4" height="38" fill="#0f172a" />
      <rect x="8" y="0" width="2" height="38" fill="#0f172a" />
      <rect x="14" y="0" width="6" height="38" fill="#0f172a" />
      <rect x="24" y="0" width="3" height="38" fill="#0f172a" />
      <rect x="32" y="0" width="5" height="38" fill="#0f172a" />
      <rect x="42" y="0" width="2" height="38" fill="#0f172a" />
      <rect x="48" y="0" width="6" height="38" fill="#0f172a" />
      <rect x="60" y="0" width="3" height="38" fill="#0f172a" />
      <rect x="68" y="0" width="4" height="38" fill="#0f172a" />
      <rect x="76" y="0" width="7" height="38" fill="#0f172a" />
      <rect x="88" y="0" width="2" height="38" fill="#0f172a" />
      <rect x="94" y="0" width="5" height="38" fill="#0f172a" />
      <rect x="104" y="0" width="3" height="38" fill="#0f172a" />
      <rect x="112" y="0" width="6" height="38" fill="#0f172a" />
      <rect x="122" y="0" width="2" height="38" fill="#0f172a" />
      <rect x="128" y="0" width="5" height="38" fill="#0f172a" />
      <rect x="138" y="0" width="4" height="38" fill="#0f172a" />
      <rect x="146" y="0" width="6" height="38" fill="#0f172a" />
      <rect x="156" y="0" width="3" height="38" fill="#0f172a" />
      <rect x="164" y="0" width="5" height="38" fill="#0f172a" />
      <rect x="174" y="0" width="2" height="38" fill="#0f172a" />
      <rect x="180" y="0" width="6" height="38" fill="#0f172a" />
      <rect x="190" y="0" width="4" height="38" fill="#0f172a" />
      <text x="98" y="54" text-anchor="middle" fill="#475569" font-family="monospace" font-size="12" font-weight="700">${safeBarcode}</text>
    </g>
  </g>

  <!-- Footer Note -->
  <rect x="44" y="650" width="712" height="96" rx="18" fill="#ffffff" stroke="#e2e8f0" stroke-width="2" />
  <text x="72" y="690" fill="#0f172a" font-family="system-ui, sans-serif" font-size="18" font-weight="800">Garantie &amp; Conformité 2Frères Phone Algérie</text>
  <text x="72" y="718" fill="#475569" font-family="system-ui, sans-serif" font-size="14" font-weight="600">Expédition 58 Wilayas · Paiement 100% à la livraison après vérification du colis</text>
</svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg2, 'utf8').toString('base64')}`;
}

/**
 * Automatically populates 1 or 2 photos maximum for products in stock based on their Reference (SKU/Barcode) and Name.
 * - Reuses existing verified photos if another product shares the same barcode/reference prefix.
 * - Generates high-definition studio packshot photos (Photo #1 Main White Studio + Photo #2 Reference & Detail view) up to `maxPhotosPerProduct` (1 or 2).
 * - Never overwrites user-uploaded photos unless `forceRegenerate` is true.
 */
export async function autoGeneratePhotosForProducts(options: {
  productIds?: number[];
  maxPhotosPerProduct?: 1 | 2;
  mode?: 'missing_only' | 'up_to_max' | 'selected_ids';
  forceRegenerate?: boolean;
}): Promise<{
  processedProductsCount: number;
  addedPhotosCount: number;
  maxPhotosPerProduct: 1 | 2;
}> {
  const maxPhotos: 1 | 2 = options.maxPhotosPerProduct === 1 ? 1 : 2;
  const mode = options.mode || 'missing_only';
  const forceRegenerate = Boolean(options.forceRegenerate);

  const allCats = await db.select().from(categories);
  const catMap = new Map<number, string>(allCats.map((c) => [c.id, c.name]));

  const targetProducts =
    options.productIds && options.productIds.length > 0
      ? await db.select().from(products).where(inArray(products.id, options.productIds))
      : await db.select().from(products).orderBy(desc(products.id));

  if (targetProducts.length === 0) {
    return { processedProductsCount: 0, addedPhotosCount: 0, maxPhotosPerProduct: maxPhotos };
  }

  const allExistingImages = await db
    .select()
    .from(productImages)
    .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder));

  const imagesByProductId = new Map<number, typeof allExistingImages>();
  for (const img of allExistingImages) {
    const arr = imagesByProductId.get(img.productId) || [];
    arr.push(img);
    imagesByProductId.set(img.productId, arr);
  }

  // Build reference lookup map from products that already have real/custom photos
  const referencePhotoMap = new Map<string, string[]>();
  const allProdsForRef =
    options.productIds && options.productIds.length > 0
      ? await db.select().from(products)
      : targetProducts;

  for (const p of allProdsForRef) {
    const imgs = imagesByProductId.get(p.id) || [];
    const nonAutoUrls = imgs
      .map((i) => i.url)
      .filter((u) => u && !u.startsWith('data:image/svg+xml'));
    if (nonAutoUrls.length > 0) {
      if (p.barcode && p.barcode.trim()) {
        referencePhotoMap.set(`BAR:${p.barcode.trim().toLowerCase()}`, nonAutoUrls);
      }
      if (p.externalRef && p.externalRef.trim()) {
        referencePhotoMap.set(`EXT:${p.externalRef.trim().toLowerCase()}`, nonAutoUrls);
      }
      if (p.sku && p.sku.trim()) {
        const cleanSku = p.sku.trim().toLowerCase().replace(/-\d+-\d+$/, '');
        referencePhotoMap.set(`SKU:${cleanSku}`, nonAutoUrls);
      }
    }
  }

  let processedProductsCount = 0;
  let addedPhotosCount = 0;
  const rowsToInsert: {
    productId: number;
    url: string;
    altText: string;
    sortOrder: number;
    isPrimary: boolean;
  }[] = [];

  for (const prod of targetProducts) {
    let currentImgs = imagesByProductId.get(prod.id) || [];

    if (forceRegenerate) {
      await db.delete(productImages).where(eq(productImages.productId, prod.id));
      currentImgs = [];
    }

    if (mode === 'missing_only' && !forceRegenerate && currentImgs.length > 0) {
      continue;
    }

    if (currentImgs.length >= maxPhotos) {
      continue;
    }

    const neededCount = maxPhotos - currentImgs.length;
    if (neededCount <= 0) continue;

    const record: ProductRecordForPhoto = {
      id: prod.id,
      sku: prod.sku,
      barcode: prod.barcode,
      externalRef: prod.externalRef,
      name: prod.name,
      brand: prod.brand,
      categoryId: prod.categoryId,
      categoryName: prod.categoryId ? catMap.get(prod.categoryId) || 'Catalogue' : 'Catalogue',
      productType: prod.productType,
      priceDzd: prod.priceDzd,
    };

    // 1. Check if a matching reference in the stock already has photo URLs
    const cleanSkuKey = prod.sku ? `SKU:${prod.sku.trim().toLowerCase().replace(/-\d+-\d+$/, '')}` : '';
    const barKey = prod.barcode ? `BAR:${prod.barcode.trim().toLowerCase()}` : '';
    const extKey = prod.externalRef ? `EXT:${prod.externalRef.trim().toLowerCase()}` : '';

    const matchedRefUrls =
      (barKey && referencePhotoMap.get(barKey)) ||
      (extKey && referencePhotoMap.get(extKey)) ||
      (cleanSkuKey && referencePhotoMap.get(cleanSkuKey)) ||
      [];

    const candidateUrls: { url: string; altText: string }[] = [];

    for (const refUrl of matchedRefUrls) {
      if (candidateUrls.length >= neededCount) break;
      if (!currentImgs.some((i) => i.url === refUrl)) {
        candidateUrls.push({
          url: refUrl,
          altText: `${prod.name} (${prod.sku})`,
        });
      }
    }

    // 2. Fill remaining up to maxPhotos (1 or 2 max) with 2FP AutoPhoto Studio Reference Packshots
    let nextPhotoAngle: 1 | 2 = currentImgs.length === 0 && candidateUrls.length === 0 ? 1 : 2;
    while (candidateUrls.length < neededCount) {
      const dataUri = generateStudioProductPhotoDataUri(record, nextPhotoAngle);
      candidateUrls.push({
        url: dataUri,
        altText:
          nextPhotoAngle === 1
            ? `${prod.name} — Photo Principale Studio (${prod.sku})`
            : `${prod.name} — Fiche Référence & Détail (${prod.sku})`,
      });
      nextPhotoAngle = nextPhotoAngle === 1 ? 2 : 1;
    }

    const hasPrimaryAlready = currentImgs.some((i) => i.isPrimary);
    candidateUrls.forEach((cand, idx) => {
      rowsToInsert.push({
        productId: prod.id,
        url: cand.url,
        altText: cand.altText,
        sortOrder: currentImgs.length + idx,
        isPrimary: !hasPrimaryAlready && idx === 0,
      });
      addedPhotosCount += 1;
    });

    processedProductsCount += 1;
  }

  const CHUNK_SIZE = 80;
  for (let i = 0; i < rowsToInsert.length; i += CHUNK_SIZE) {
    const chunk = rowsToInsert.slice(i, i + CHUNK_SIZE);
    await db.insert(productImages).values(chunk);
  }

  return {
    processedProductsCount,
    addedPhotosCount,
    maxPhotosPerProduct: maxPhotos,
  };
}
