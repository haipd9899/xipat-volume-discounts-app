import { describe, it, expect } from "vitest";

// Import the function directly - it's a plain JS module
// @ts-expect-error - JS extension has no type declarations
const { run } = await import("../../extensions/volume-discounts/src/index.js");

const EMPTY = { discountApplicationStrategy: "FIRST", discounts: [] };

function makeInput(metafieldValue: string | null, cartLines: any[] = []) {
  return {
    cart: { lines: cartLines },
    discountNode: {
      metafield: metafieldValue ? { value: metafieldValue } : null,
    },
  };
}

function makeCartLine(productId: string, quantity: number, variantId = "v-default", inAnyCollection = false) {
  return {
    quantity,
    merchandise: {
      id: variantId,
      product: { id: productId, inAnyCollection },
    },
  };
}

// ===================== General =====================

describe("Shopify Function - run()", () => {
  it("returns empty when no metafield", () => {
    const result = run(makeInput(null));
    expect(result).toEqual(EMPTY);
  });

  it("returns empty on invalid JSON", () => {
    const result = run(makeInput("not-json"));
    expect(result).toEqual(EMPTY);
  });

  it("returns empty on unknown type", () => {
    const result = run(makeInput(JSON.stringify({ type: "UNKNOWN" })));
    expect(result).toEqual(EMPTY);
  });
});

// ===================== Tiered Pricing =====================

describe("Shopify Function - Tiered Pricing", () => {
  const config = {
    type: "TIERED",
    appliesTo: "ALL",
    tiers: [
      { minQuantity: 5, maxQuantity: 9, discountType: "PERCENTAGE", discountValue: 10 },
      { minQuantity: 10, maxQuantity: 19, discountType: "PERCENTAGE", discountValue: 20 },
      { minQuantity: 20, discountType: "PERCENTAGE", discountValue: 30 },
    ],
  };

  it("applies 10% for quantity 7", () => {
    const input = makeInput(
      JSON.stringify(config),
      [makeCartLine("p1", 7)],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(1);
    expect(result.discounts[0].value.percentage.value).toBe("10");
  });

  it("applies 20% for quantity 15", () => {
    const input = makeInput(
      JSON.stringify(config),
      [makeCartLine("p1", 15)],
    );
    const result = run(input);
    expect(result.discounts[0].value.percentage.value).toBe("20");
  });

  it("applies 30% for quantity 25", () => {
    const input = makeInput(
      JSON.stringify(config),
      [makeCartLine("p1", 25)],
    );
    const result = run(input);
    expect(result.discounts[0].value.percentage.value).toBe("30");
  });

  it("returns empty when quantity below any tier", () => {
    const input = makeInput(
      JSON.stringify(config),
      [makeCartLine("p1", 3)],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });

  it("filters by product IDs when appliesTo=PRODUCTS", () => {
    const productConfig = {
      ...config,
      appliesTo: "PRODUCTS",
      productIds: ["p1"],
    };
    const input = makeInput(
      JSON.stringify(productConfig),
      [makeCartLine("p1", 7), makeCartLine("p2", 10)],
    );
    const result = run(input);
    // Only p1 should get discount, and total qty for p1 is 7
    expect(result.discounts).toHaveLength(1);
    expect(result.discounts[0].targets).toHaveLength(1);
  });

  it("returns empty for empty cart", () => {
    const input = makeInput(JSON.stringify(config), []);
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });

  it("returns empty when no tiers defined", () => {
    const input = makeInput(
      JSON.stringify({ type: "TIERED", appliesTo: "ALL", tiers: [] }),
      [makeCartLine("p1", 10)],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });

  it("handles fixed amount tier", () => {
    const fixedConfig = {
      type: "TIERED",
      appliesTo: "ALL",
      tiers: [{ minQuantity: 5, discountType: "FIXED_AMOUNT", discountValue: 3.5 }],
    };
    const input = makeInput(JSON.stringify(fixedConfig), [makeCartLine("p1", 5)]);
    const result = run(input);
    expect(result.discounts[0].value.fixedAmount.amount).toBe("3.5");
  });
});

// ===================== Bundle =====================

describe("Shopify Function - Bundle", () => {
  const config = {
    type: "BUNDLE",
    products: [
      { productId: "p1", quantity: 1 },
      { productId: "p2", quantity: 2 },
    ],
    discountType: "PERCENTAGE",
    discountValue: 15,
  };

  it("applies discount when all products present", () => {
    const input = makeInput(
      JSON.stringify(config),
      [
        makeCartLine("p1", 1, "v1"),
        makeCartLine("p2", 3, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(1);
    expect(result.discounts[0].value.percentage.value).toBe("15");
    expect(result.discounts[0].targets).toHaveLength(2);
  });

  it("returns empty when a product is missing", () => {
    const input = makeInput(
      JSON.stringify(config),
      [makeCartLine("p1", 1, "v1")],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });

  it("returns empty when quantity insufficient", () => {
    const input = makeInput(
      JSON.stringify(config),
      [
        makeCartLine("p1", 1, "v1"),
        makeCartLine("p2", 1, "v2"), // needs 2
      ],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });

  it("handles fixed amount discount", () => {
    const fixedConfig = { ...config, discountType: "FIXED_AMOUNT", discountValue: 5 };
    const input = makeInput(
      JSON.stringify(fixedConfig),
      [
        makeCartLine("p1", 1, "v1"),
        makeCartLine("p2", 2, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts[0].value.fixedAmount.amount).toBe("5");
  });

  it("returns empty when no products defined", () => {
    const input = makeInput(
      JSON.stringify({ type: "BUNDLE", products: [], discountType: "PERCENTAGE", discountValue: 10 }),
      [makeCartLine("p1", 1)],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });
});

// ===================== Buy X Get Y =====================

describe("Shopify Function - Buy X Get Y", () => {
  const config = {
    type: "BUY_X_GET_Y",
    buyType: "PRODUCTS",
    buyProductIds: ["p1"],
    buyQuantity: 2,
    getType: "PRODUCTS",
    getProductIds: ["p2"],
    getQuantity: 1,
    discountType: "FREE",
    discountValue: 100,
  };

  it("applies free discount when buy condition met", () => {
    const input = makeInput(
      JSON.stringify(config),
      [
        makeCartLine("p1", 2, "v1"),
        makeCartLine("p2", 1, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(1);
    expect(result.discounts[0].value.percentage.value).toBe("100");
    expect(result.discounts[0].message).toContain("free");
  });

  it("returns empty when buy quantity insufficient", () => {
    const input = makeInput(
      JSON.stringify(config),
      [
        makeCartLine("p1", 1, "v1"), // needs 2
        makeCartLine("p2", 1, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });

  it("returns empty when get product not in cart", () => {
    const input = makeInput(
      JSON.stringify(config),
      [makeCartLine("p1", 2, "v1")],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(0);
  });

  it("applies percentage discount", () => {
    const pctConfig = { ...config, discountType: "PERCENTAGE", discountValue: 50 };
    const input = makeInput(
      JSON.stringify(pctConfig),
      [
        makeCartLine("p1", 2, "v1"),
        makeCartLine("p2", 1, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts[0].value.percentage.value).toBe("50");
    expect(result.discounts[0].message).toContain("50% off");
  });

  it("respects maxUses", () => {
    const limitedConfig = {
      ...config,
      maxUses: 1,
    };
    const input = makeInput(
      JSON.stringify(limitedConfig),
      [
        makeCartLine("p1", 4, "v1"), // meets buy condition 2x
        makeCartLine("p2", 3, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(1);
    // With maxUses=1, only 1 get item should be discounted
    expect(result.discounts[0].targets).toHaveLength(1);
  });

  it("handles multiple uses without maxUses", () => {
    const input = makeInput(
      JSON.stringify(config),
      [
        makeCartLine("p1", 4, "v1"), // meets buy condition 2x
        makeCartLine("p2", 3, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(1);
  });

  it("handles collection-based buy type", () => {
    const collectionConfig = {
      ...config,
      buyType: "COLLECTIONS",
      buyProductIds: [],
      buyCollectionIds: ["c1"],
    };
    const input = makeInput(
      JSON.stringify(collectionConfig),
      [
        makeCartLine("p1", 2, "v1", true), // inAnyCollection = true
        makeCartLine("p2", 1, "v2"),
      ],
    );
    const result = run(input);
    expect(result.discounts).toHaveLength(1);
  });
});
