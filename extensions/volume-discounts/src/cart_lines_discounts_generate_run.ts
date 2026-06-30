import type {
  CartLinesDiscountsGenerateRun as RunInput,
  CartLinesDiscountsGenerateRunResult as FunctionRunResult,
  ProductDiscountCandidate,
  ProductDiscountSelectionStrategy,
} from "../generated/api";

const EMPTY_RESULT: FunctionRunResult = { operations: [] };

// ─── Config types ─────────────────────────────────────────────────────────────

interface TierConfig {
  minQuantity?: number;
  maxQuantity?: number | null;
  minQty?: number;      // backward compat
  maxQty?: number | null; // backward compat
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
}

interface TieredRule {
  id: string;
  title?: string;
  appliesTo: "PRODUCTS" | "COLLECTIONS" | "ALL";
  productIds: string[];
  collectionIds?: string[];
  tiers: TierConfig[];
}

interface BundleProductConfig {
  productId: string;
  quantity?: number;
}

interface BundleRule {
  id: string;
  title?: string;
  products: BundleProductConfig[];
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
}

interface BxgyRule {
  id: string;
  title?: string;
  buyType: "PRODUCTS" | "COLLECTIONS";
  buyProductIds: string[];
  buyQuantity: number;
  getType: "PRODUCTS" | "COLLECTIONS";
  getProductIds: string[];
  getQuantity: number;
  discountType: "PERCENTAGE" | "FREE";
  discountValue: number;
  maxUses?: number | null;
}

interface CombinedConfig {
  tiered?: TieredRule[];
  bundle?: BundleRule[];
  bxgy?: BxgyRule[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

type CartLine = {
  cartLineId: string;
  quantity: number;
  productId: string;
};

function getEligibleLines(input: RunInput): CartLine[] {
  const lines: CartLine[] = [];
  for (const line of input.cart.lines) {
    if (line.merchandise.__typename !== "ProductVariant") continue;
    if (line.merchandise.product.isGiftCard) continue;
    lines.push({
      cartLineId: line.id,
      quantity: line.quantity,
      productId: line.merchandise.product.id,
    });
  }
  return lines;
}

function makeCandidate(
  targets: { cartLine: { id: string; quantity?: number } }[],
  discountType: string,
  discountValue: number,
  message: string,
): ProductDiscountCandidate {
  const value =
    discountType === "PERCENTAGE" || discountType === "FREE"
      ? { percentage: { value: String(discountType === "FREE" ? 100 : discountValue) } }
      : { fixedAmount: { amount: String(discountValue), appliesToEachItem: true } };

  return { targets, value, message };
}

// ─── Tiered ───────────────────────────────────────────────────────────────────

function applyTieredRules(input: RunInput, rules: TieredRule[]): ProductDiscountCandidate[] {
  const allLines = getEligibleLines(input);
  const candidates: ProductDiscountCandidate[] = [];

  for (const rule of rules) {
    const eligible = allLines.filter((line) => {
      if (rule.appliesTo === "ALL") return true;
      if (rule.appliesTo === "PRODUCTS") return rule.productIds.includes(line.productId);
      return false;
    });
    if (!eligible.length) continue;

    const totalQty = eligible.reduce((s, l) => s + l.quantity, 0);
    const sorted = [...rule.tiers].sort((a, b) => (b.minQuantity ?? b.minQty ?? 0) - (a.minQuantity ?? a.minQty ?? 0));
    const tier = sorted.find((t) => {
      const min = t.minQuantity ?? t.minQty ?? 0;
      const max = t.maxQuantity ?? t.maxQty ?? null;
      return totalQty >= min && (max == null || totalQty <= max);
    });
    if (!tier) continue;

    const tierMin = tier.minQuantity ?? tier.minQty ?? 0;
    candidates.push(
      makeCandidate(
        eligible.map((l) => ({ cartLine: { id: l.cartLineId } })),
        tier.discountType,
        tier.discountValue,
        rule.title ?? `Buy ${tierMin}+ save ${tier.discountType === "PERCENTAGE" ? `${tier.discountValue}%` : `$${tier.discountValue}`}`,
      ),
    );
  }

  return candidates;
}

// ─── Bundle ───────────────────────────────────────────────────────────────────

function applyBundleRules(input: RunInput, rules: BundleRule[]): ProductDiscountCandidate[] {
  const allLines = getEligibleLines(input);
  const candidates: ProductDiscountCandidate[] = [];

  for (const rule of rules) {
    const cartMap = new Map<string, { quantity: number; cartLineId: string }>();
    for (const line of allLines) {
      const cur = cartMap.get(line.productId) ?? { quantity: 0, cartLineId: "" };
      cur.quantity += line.quantity;
      cur.cartLineId = line.cartLineId;
      cartMap.set(line.productId, cur);
    }

    const allPresent = rule.products.every((req) => {
      const inCart = cartMap.get(req.productId);
      return inCart && inCart.quantity >= (req.quantity ?? 1);
    });
    if (!allPresent) continue;

    const targets = rule.products
      .map((req) => {
        const inCart = cartMap.get(req.productId);
        return inCart ? { cartLine: { id: inCart.cartLineId } } : null;
      })
      .filter((t): t is { cartLine: { id: string } } => t !== null);

    candidates.push(
      makeCandidate(
        targets,
        rule.discountType,
        rule.discountValue,
        rule.title ?? `Bundle: ${rule.discountType === "PERCENTAGE" ? `${rule.discountValue}% off` : `$${rule.discountValue} off`}`,
      ),
    );
  }

  return candidates;
}

// ─── Buy X Get Y ──────────────────────────────────────────────────────────────

function applyBxgyRules(input: RunInput, rules: BxgyRule[]): ProductDiscountCandidate[] {
  const allLines = getEligibleLines(input);
  const candidates: ProductDiscountCandidate[] = [];

  for (const rule of rules) {
    let buyCount = 0;
    for (const line of allLines) {
      if (rule.buyType === "PRODUCTS" && rule.buyProductIds.includes(line.productId)) {
        buyCount += line.quantity;
      }
    }
    if (buyCount < rule.buyQuantity) continue;

    const timesMet = Math.floor(buyCount / rule.buyQuantity);
    const uses = rule.maxUses ? Math.min(timesMet, rule.maxUses) : timesMet;
    const maxGetQty = uses * rule.getQuantity;

    const targets: { cartLine: { id: string; quantity: number } }[] = [];
    let applied = 0;

    for (const line of allLines) {
      if (applied >= maxGetQty) break;
      if (rule.getType === "PRODUCTS" && rule.getProductIds.includes(line.productId)) {
        const qty = Math.min(line.quantity, maxGetQty - applied);
        targets.push({ cartLine: { id: line.cartLineId, quantity: qty } });
        applied += qty;
      }
    }

    if (!targets.length) continue;

    candidates.push(
      makeCandidate(
        targets,
        rule.discountType,
        rule.discountValue,
        rule.title ?? (rule.discountType === "FREE"
          ? `Buy ${rule.buyQuantity}, get ${rule.getQuantity} free!`
          : `Buy ${rule.buyQuantity}, get ${rule.getQuantity} at ${rule.discountValue}% off`),
      ),
    );
  }

  return candidates;
}

// ─── Entry point ──────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseConfig(raw: any): CombinedConfig {
  // New combined format: { tiered: [...], bundle: [...], bxgy: [...] }
  if (raw.tiered !== undefined || raw.bundle !== undefined || raw.bxgy !== undefined) {
    return raw as CombinedConfig;
  }
  // Old single-type format: { type: "TIERED", tiers: [...], appliesTo: "ALL", ... }
  if (raw.type === "TIERED") {
    return {
      tiered: [{
        id: "legacy",
        appliesTo: raw.appliesTo ?? "ALL",
        productIds: raw.productIds ?? [],
        collectionIds: raw.collectionIds ?? [],
        tiers: raw.tiers ?? [],
      }],
    };
  }
  if (raw.type === "BUNDLE") {
    return { bundle: [{ id: "legacy", products: raw.products ?? [], discountType: raw.discountType, discountValue: raw.discountValue }] };
  }
  if (raw.type === "BXGY") {
    return { bxgy: [{ id: "legacy", ...raw }] };
  }
  return {};
}

export function cartLinesDiscountsGenerateRun(input: RunInput): FunctionRunResult {
  const metafieldValue = input?.discount?.metafield?.value;
  if (!metafieldValue) return EMPTY_RESULT;

  let config: CombinedConfig;
  try {
    config = parseConfig(JSON.parse(metafieldValue));
  } catch {
    return EMPTY_RESULT;
  }

  let candidates: ProductDiscountCandidate[] = applyTieredRules(input, config.tiered ?? []);
  if (!candidates.length) candidates = applyBundleRules(input, config.bundle ?? []);
  if (!candidates.length) candidates = applyBxgyRules(input, config.bxgy ?? []);

  if (!candidates.length) return EMPTY_RESULT;

  return {
    operations: [
      {
        productDiscountsAdd: {
          candidates,
          selectionStrategy: "ALL" as ProductDiscountSelectionStrategy,
        },
      },
    ],
  };
}
