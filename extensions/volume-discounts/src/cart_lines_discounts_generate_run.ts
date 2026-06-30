import type {
  CartLinesDiscountsGenerateRun as RunInput,
  CartLinesDiscountsGenerateRunResult as FunctionRunResult,
  ProductDiscountCandidate,
  ProductDiscountSelectionStrategy,
} from "../generated/api";

const EMPTY_RESULT: FunctionRunResult = { operations: [] };

interface TierConfig {
  minQuantity: number;
  maxQuantity?: number | null;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
}

interface BundleProductConfig {
  productId: string;
  quantity?: number;
}

interface DiscountConfig {
  type: "TIERED" | "BUNDLE" | "BUY_X_GET_Y";
  tiers?: TierConfig[];
  appliesTo?: "PRODUCTS" | "COLLECTIONS" | "ALL";
  productIds?: string[];
  products?: BundleProductConfig[];
  discountType?: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE";
  discountValue?: number;
  buyProductIds?: string[];
  buyType?: "PRODUCTS" | "COLLECTIONS";
  buyQuantity?: number;
  getProductIds?: string[];
  getType?: "PRODUCTS" | "COLLECTIONS";
  getQuantity?: number;
  maxUses?: number;
}

type EligibleLine = {
  cartLineId: string;
  quantity: number;
  productId: string;
};

export function cartLinesDiscountsGenerateRun(input: RunInput): FunctionRunResult {
  const metafieldValue = input?.discount?.metafield?.value;
  if (!metafieldValue) return EMPTY_RESULT;

  let config: DiscountConfig;
  try {
    config = JSON.parse(metafieldValue);
  } catch {
    return EMPTY_RESULT;
  }

  switch (config.type) {
    case "TIERED":
      return handleTieredPricing(input, config);
    case "BUNDLE":
      return handleBundle(input, config);
    case "BUY_X_GET_Y":
      return handleBuyXGetY(input, config);
    default:
      return EMPTY_RESULT;
  }
}

function getEligibleLines(input: RunInput): EligibleLine[] {
  const lines: EligibleLine[] = [];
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

function makeResult(candidates: ProductDiscountCandidate[]): FunctionRunResult {
  if (candidates.length === 0) return EMPTY_RESULT;
  return {
    operations: [
      {
        productDiscountsAdd: {
          candidates,
          selectionStrategy: "FIRST" as ProductDiscountSelectionStrategy,
        },
      },
    ],
  };
}

function handleTieredPricing(input: RunInput, config: DiscountConfig): FunctionRunResult {
  const { tiers, appliesTo, productIds } = config;
  if (!tiers || tiers.length === 0) return EMPTY_RESULT;

  const allLines = getEligibleLines(input);
  const eligibleLines = allLines.filter((line) => {
    if (appliesTo === "ALL") return true;
    if (appliesTo === "PRODUCTS") return productIds?.includes(line.productId);
    return false;
  });

  if (eligibleLines.length === 0) return EMPTY_RESULT;

  const totalQuantity = eligibleLines.reduce((sum, line) => sum + line.quantity, 0);

  const sortedTiers = [...tiers].sort((a, b) => b.minQuantity - a.minQuantity);
  const applicableTier = sortedTiers.find(
    (tier) =>
      totalQuantity >= tier.minQuantity &&
      (tier.maxQuantity == null || totalQuantity <= tier.maxQuantity),
  );

  if (!applicableTier) return EMPTY_RESULT;

  const value =
    applicableTier.discountType === "PERCENTAGE"
      ? { percentage: { value: String(applicableTier.discountValue) } }
      : { fixedAmount: { amount: String(applicableTier.discountValue), appliesToEachItem: true } };

  const candidate: ProductDiscountCandidate = {
    targets: eligibleLines.map((line) => ({ cartLine: { id: line.cartLineId } })),
    value,
    message: `Buy ${applicableTier.minQuantity}+ save ${
      applicableTier.discountType === "PERCENTAGE"
        ? `${applicableTier.discountValue}%`
        : `$${applicableTier.discountValue}`
    }`,
  };

  return makeResult([candidate]);
}

function handleBundle(input: RunInput, config: DiscountConfig): FunctionRunResult {
  const { products, discountType, discountValue } = config;
  if (!products || products.length === 0) return EMPTY_RESULT;

  const allLines = getEligibleLines(input);

  const cartProductMap = new Map<string, { quantity: number; cartLineId: string }>();
  for (const line of allLines) {
    const existing = cartProductMap.get(line.productId) || { quantity: 0, cartLineId: "" };
    existing.quantity += line.quantity;
    existing.cartLineId = line.cartLineId;
    cartProductMap.set(line.productId, existing);
  }

  const allPresent = products.every((req) => {
    const inCart = cartProductMap.get(req.productId);
    return inCart && inCart.quantity >= (req.quantity || 1);
  });

  if (!allPresent) return EMPTY_RESULT;

  const targets = products
    .map((req) => {
      const inCart = cartProductMap.get(req.productId);
      return inCart ? { cartLine: { id: inCart.cartLineId } } : null;
    })
    .filter((t): t is { cartLine: { id: string } } => t !== null);

  const value =
    discountType === "PERCENTAGE"
      ? { percentage: { value: String(discountValue) } }
      : { fixedAmount: { amount: String(discountValue), appliesToEachItem: true } };

  const candidate: ProductDiscountCandidate = {
    targets,
    value,
    message: `Bundle discount: ${
      discountType === "PERCENTAGE" ? `${discountValue}% off` : `$${discountValue} off`
    }`,
  };

  return makeResult([candidate]);
}

function handleBuyXGetY(input: RunInput, config: DiscountConfig): FunctionRunResult {
  const {
    buyProductIds,
    buyType,
    buyQuantity,
    getProductIds,
    getType,
    getQuantity,
    discountType,
    discountValue,
    maxUses,
  } = config;

  const allLines = getEligibleLines(input);

  let buyCount = 0;
  for (const line of allLines) {
    if (buyType === "PRODUCTS" && buyProductIds?.includes(line.productId)) {
      buyCount += line.quantity;
    }
  }

  if (buyCount < (buyQuantity || 1)) return EMPTY_RESULT;

  const timesMet = Math.floor(buyCount / (buyQuantity || 1));
  const applicableUses = maxUses ? Math.min(timesMet, maxUses) : timesMet;

  const getTargets: { cartLineId: string; qty: number }[] = [];
  let getApplied = 0;
  const maxGetQuantity = applicableUses * (getQuantity || 1);

  for (const line of allLines) {
    if (getApplied >= maxGetQuantity) break;

    let isGetProduct = false;
    if (getType === "PRODUCTS" && getProductIds?.includes(line.productId)) {
      isGetProduct = true;
    }

    if (isGetProduct) {
      const qtyToDiscount = Math.min(line.quantity, maxGetQuantity - getApplied);
      getTargets.push({ cartLineId: line.cartLineId, qty: qtyToDiscount });
      getApplied += qtyToDiscount;
    }
  }

  if (getTargets.length === 0) return EMPTY_RESULT;

  const pctValue = discountType === "FREE" ? 100 : (discountValue || 0);
  const value = { percentage: { value: String(pctValue) } };

  const candidate: ProductDiscountCandidate = {
    targets: getTargets.map((t) => ({
      cartLine: { id: t.cartLineId, quantity: t.qty },
    })),
    value,
    message:
      discountType === "FREE"
        ? `Buy ${buyQuantity}, get ${getQuantity} free!`
        : `Buy ${buyQuantity}, get ${getQuantity} at ${discountValue}% off`,
  };

  return makeResult([candidate]);
}
