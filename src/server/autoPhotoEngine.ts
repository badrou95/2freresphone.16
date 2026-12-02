import { asc, desc, eq, inArray, like } from 'drizzle-orm';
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

// 11 High-Resolution Real Commercial Studio Photographs (.jpg)
export const REAL_STUDIO_PHOTOS = {
  case: '/src/assets/images/real_phone_case_studio_1796241460116.jpg',
  screen_protector: '/src/assets/images/real_tempered_glass_studio_1796241462678.jpg',
  charger: '/src/assets/images/real_fast_charger_studio_1796241464184.jpg',
  cable: '/src/assets/images/real_usbc_cable_studio_1796241464157.jpg',
  earphones_wired: '/src/assets/images/real_wired_earphones_studio_1796241464427.jpg',
  holder: '/src/assets/images/real_phone_holder_watch_studio_1796241465850.jpg',
  earbuds_powerbank: '/src/assets/images/prod_earbuds_powerbank_1795096637141.jpg',
  accessories_collection: '/src/assets/images/cat_phone_accessories_1795096637386.jpg',
  gaming: '/src/assets/images/cat_gaming_console_1795096637263.jpg',
  digital: '/src/assets/images/cat_digital_cards_1795096637686.jpg',
  tech_hero: '/src/assets/images/hero_2freres_tech_1795096637447.jpg',
} as const;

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

export function detectProductVisualKind(
  name: string,
  sku: string,
  categoryName = '',
  productType = 'physical',
): {
  kind: DetectedProductVisualKind;
  badgeLabel: string;
  primaryPhotoUrl: string;
  secondaryPhotoUrl: string;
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
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.digital,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.gaming,
    };
  }

  if (
    /ps5|ps4|playstation|xbox|nintendo|switch|manette|dualshock|dualsense|gaming|jeu\s+vid|fc\s*2[456]|fifa|gta/.test(
      hay,
    )
  ) {
    return {
      kind: 'gaming',
      badgeLabel: 'GAMING & CONSOLE',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.gaming,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.digital,
    };
  }

  if (
    /verre\s*tremp|incassable|anti[\s-]*espion|privacy|ceramic|c[eé]ramique|film\s*hydrogel|9h|9d|lentille\s*cam|protection\s*[eé]cran|ver-/.test(
      hay,
    )
  ) {
    return {
      kind: 'screen_protector',
      badgeLabel: 'PROTECTION ÉCRAN 9H',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.screen_protector,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.accessories_collection,
    };
  }

  if (/coque|pochette|[eé]tui|silicon|magsafe|antichoc|case|cover|bumper|coq-/.test(hay)) {
    return {
      kind: 'case',
      badgeLabel: 'COQUE & PROTECTION',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.case,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.accessories_collection,
    };
  }

  if (
    /kit\s*oreillette|filaire|jack\s*3\.?5|earpods|ecouteur.*fil|écouteur.*fil|hf\s|handsfree|pi[eé]ton/.test(
      hay,
    )
  ) {
    return {
      kind: 'earphones_wired',
      badgeLabel: 'KIT OREILLETTE FILAIRE',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.earphones_wired,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.earbuds_powerbank,
    };
  }

  if (
    /airpods|tws|bluetooth|[eé]couteur|ecouteur|casque|buds|earbuds|audio|baffle|speaker|enceinte|eco-/.test(
      hay,
    )
  ) {
    return {
      kind: 'earbuds_wireless',
      badgeLabel: 'AUDIO & BLUETOOTH TWS',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.earbuds_powerbank,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.earphones_wired,
    };
  }

  if (
    /power\s*bank|batterie\s*externe|10000\s*mah|20000\s*mah|30000\s*mah|5000\s*mah|magsafe\s*bat|pwr-/.test(
      hay,
    )
  ) {
    return {
      kind: 'powerbank',
      badgeLabel: 'BATTERIE EXTERNE POWERBANK',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.earbuds_powerbank,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.cable,
    };
  }

  if (
    /c[aâ]ble|cordon|lightning|type[\s-]*c\s*to|usb[\s-]*c\s*to|micro[\s-]*usb|data\s*cable|cbl-/.test(
      hay,
    ) &&
    !/chargeur\s*complet|bo[iî]tier/.test(hay)
  ) {
    return {
      kind: 'cable',
      badgeLabel: 'CÂBLE CHARGE & DATA',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.cable,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.charger,
    };
  }

  if (
    /chargeur|adaptateur|secteur|gan|fast\s*charge|super\s*fast|20w|25w|33w|45w|65w|67w|120w|allume[\s-]*cigare|charge\s*sans\s*fil|induct|chg-/.test(
      hay,
    )
  ) {
    return {
      kind: 'charger',
      badgeLabel: 'CHARGEUR RAPIDE PRO',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.charger,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.cable,
    };
  }

  if (
    /support|holder|voiture|tr[eé]pied|ring\s*light|stabilisateur|ventouse|magn[eé]tique\s*auto|bureau|sup-/.test(
      hay,
    )
  ) {
    return {
      kind: 'holder',
      badgeLabel: 'SUPPORT SMARTPHONE',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.holder,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.accessories_collection,
    };
  }

  if (/montre|watch|smartwatch|bracelet|band\s*[0-9]/.test(hay)) {
    return {
      kind: 'smartwatch',
      badgeLabel: 'MONTRE CONNECTÉE',
      primaryPhotoUrl: REAL_STUDIO_PHOTOS.tech_hero,
      secondaryPhotoUrl: REAL_STUDIO_PHOTOS.holder,
    };
  }

  return {
    kind: 'accessory_generic',
    badgeLabel: 'ACCESSOIRE TÉLÉPHONIE PRO',
    primaryPhotoUrl: REAL_STUDIO_PHOTOS.accessories_collection,
    secondaryPhotoUrl: REAL_STUDIO_PHOTOS.tech_hero,
  };
}

/**
 * Returns a real commercial studio photograph URL (.jpg) matched to the product's
 * Reference (SKU / Barcode / ExternalRef), Name, Brand, and Category.
 * - Photo #1: Main real studio packshot of the product family.
 * - Photo #2: Complementary real studio photograph / secondary view.
 */
export function resolveRealStudioPhotoUrl(
  product: ProductRecordForPhoto,
  photoNumber: 1 | 2,
): string {
  const refCode = (
    product.sku ||
    product.barcode ||
    product.externalRef ||
    `2FP-${product.id}`
  ).trim();
  const categoryName = (product.categoryName || 'Catalogue 2Frères Phone').trim();
  const detected = detectProductVisualKind(
    product.name,
    refCode,
    categoryName,
    product.productType,
  );

  return photoNumber === 1 ? detected.primaryPhotoUrl : detected.secondaryPhotoUrl;
}

/**
 * Automatically populates 1 or 2 REAL photographs maximum for products in stock
 * based on their Reference (SKU/Barcode/ExternalRef) and Name.
 * - Purges any old SVG vector illustrations (`data:image/svg+xml...`) so only 100% real photographs remain.
 * - Reuses existing verified real photos if another product shares the same barcode/reference prefix.
 * - Assigns high-resolution real studio photographs (.jpg) for Photo #1 and Photo #2 (1 or 2 photos max).
 * - Never overwrites user-uploaded real photos unless `forceRegenerate` is true.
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

  // Always purge any legacy SVG vector drawings so the catalog only contains 100% real photographs
  await db.delete(productImages).where(like(productImages.url, 'data:image/svg+xml%'));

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

  // Build reference lookup map from products that already have real photos
  const referencePhotoMap = new Map<string, string[]>();
  const allProdsForRef =
    options.productIds && options.productIds.length > 0
      ? await db.select().from(products)
      : targetProducts;

  for (const p of allProdsForRef) {
    const imgs = imagesByProductId.get(p.id) || [];
    const realUrls = imgs
      .map((i) => i.url)
      .filter((u) => u && !u.startsWith('data:image/svg+xml'));
    if (realUrls.length > 0) {
      if (p.barcode && p.barcode.trim()) {
        referencePhotoMap.set(`BAR:${p.barcode.trim().toLowerCase()}`, realUrls);
      }
      if (p.externalRef && p.externalRef.trim()) {
        referencePhotoMap.set(`EXT:${p.externalRef.trim().toLowerCase()}`, realUrls);
      }
      if (p.sku && p.sku.trim()) {
        const cleanSku = p.sku.trim().toLowerCase().replace(/-\d+-\d+$/, '');
        referencePhotoMap.set(`SKU:${cleanSku}`, realUrls);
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

    // 1. Check if a matching reference in the stock already has real photo URLs
    const cleanSkuKey = prod.sku
      ? `SKU:${prod.sku.trim().toLowerCase().replace(/-\d+-\d+$/, '')}`
      : '';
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
      if (
        !currentImgs.some((i) => i.url === refUrl) &&
        !candidateUrls.some((c) => c.url === refUrl)
      ) {
        candidateUrls.push({
          url: refUrl,
          altText: `${prod.name} (${prod.sku})`,
        });
      }
    }

    // 2. Fill remaining up to maxPhotos (1 or 2 max) with Real Studio Photographs (.jpg)
    const primaryRealUrl = resolveRealStudioPhotoUrl(record, 1);
    const secondaryRealUrl = resolveRealStudioPhotoUrl(record, 2);

    for (const realPhotoCandidate of [
      {
        url: primaryRealUrl,
        altText: `${prod.name} — Photo Studio Principale (${prod.sku})`,
      },
      {
        url: secondaryRealUrl,
        altText: `${prod.name} — Vue Complémentaire (${prod.sku})`,
      },
    ]) {
      if (candidateUrls.length >= neededCount) break;
      if (
        !currentImgs.some((i) => i.url === realPhotoCandidate.url) &&
        !candidateUrls.some((c) => c.url === realPhotoCandidate.url)
      ) {
        candidateUrls.push(realPhotoCandidate);
      }
    }

    // Ensure at least 1 photo is added if all candidate URLs matched an already-present image
    if (candidateUrls.length === 0 && currentImgs.length === 0) {
      candidateUrls.push({
        url: primaryRealUrl,
        altText: `${prod.name} — Photo Studio (${prod.sku})`,
      });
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
