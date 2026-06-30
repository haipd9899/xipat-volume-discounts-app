import { describe, it, expect } from "vitest";
import { DiscountCalculationService } from "@domain/services/DiscountCalculationService";
import { DiscountValidationService } from "@domain/services/DiscountValidationService";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import { TieredPricing } from "@domain/entities/TieredPricing";
import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { ProductSelection } from "@domain/value-objects/ProductSelection";

const now = new Date();

// ===================== DiscountCalculationService =====================

describe("DiscountCalculationService", () => {
  const service = new DiscountCalculationService();

  describe("calculateTieredDiscount", () => {
    const tiers = [
      new DiscountRule({
        id: "t1",
        quantityRange: new QuantityRange(5, 9),
        discountValue: new DiscountValue("PERCENTAGE", 10),
        sortOrder: 0,
      }),
      new DiscountRule({
        id: "t2",
        quantityRange: new QuantityRange(10, 19),
        discountValue: new DiscountValue("PERCENTAGE", 20),
        sortOrder: 1,
      }),
      new DiscountRule({
        id: "t3",
        quantityRange: new QuantityRange(20),
        discountValue: new DiscountValue("FIXED_AMOUNT", 5),
        sortOrder: 2,
      }),
    ];

    it("applies correct tier based on quantity", () => {
      const cartLines = [
        { productId: "p1", quantity: 7, linePrice: 100 },
      ];
      const result = service.calculateTieredDiscount(tiers, cartLines, ["p1"]);
      expect(result).toHaveLength(1);
      expect(result[0].discountAmount).toBe(10); // 10% of 100
    });

    it("applies higher tier for more quantity", () => {
      const cartLines = [
        { productId: "p1", quantity: 15, linePrice: 200 },
      ];
      const result = service.calculateTieredDiscount(tiers, cartLines, ["p1"]);
      expect(result).toHaveLength(1);
      expect(result[0].discountAmount).toBe(40); // 20% of 200
    });

    it("applies fixed amount tier", () => {
      const cartLines = [
        { productId: "p1", quantity: 25, linePrice: 100 },
      ];
      const result = service.calculateTieredDiscount(tiers, cartLines, ["p1"]);
      expect(result).toHaveLength(1);
      expect(result[0].discountAmount).toBe(5); // $5 fixed
    });

    it("returns empty when no tier matches", () => {
      const cartLines = [
        { productId: "p1", quantity: 3, linePrice: 100 },
      ];
      const result = service.calculateTieredDiscount(tiers, cartLines, ["p1"]);
      expect(result).toHaveLength(0);
    });

    it("skips non-applicable products", () => {
      const cartLines = [
        { productId: "p1", quantity: 7, linePrice: 100 },
        { productId: "p2", quantity: 7, linePrice: 100 },
      ];
      const result = service.calculateTieredDiscount(tiers, cartLines, ["p1"]);
      expect(result).toHaveLength(1);
      expect(result[0].productId).toBe("p1");
    });

    it("returns empty for empty cart", () => {
      const result = service.calculateTieredDiscount(tiers, [], ["p1"]);
      expect(result).toHaveLength(0);
    });
  });

  describe("calculateBundleDiscount", () => {
    const requiredProducts = [
      { id: "bp1", productId: "p1", quantity: 1 },
      { id: "bp2", productId: "p2", quantity: 2 },
    ];
    const discountValue = new DiscountValue("PERCENTAGE", 10);

    it("applies discount when bundle is complete", () => {
      const cartLines = [
        { productId: "p1", quantity: 1, linePrice: 50 },
        { productId: "p2", quantity: 2, linePrice: 80 },
      ];
      const result = service.calculateBundleDiscount(requiredProducts, discountValue, cartLines);
      expect(result).toHaveLength(2);
      expect(result[0].discountAmount).toBe(5); // 10% of 50 * (1/1)
      expect(result[1].discountAmount).toBe(8); // 10% of 80 * (2/2)
    });

    it("returns empty when bundle is incomplete", () => {
      const cartLines = [
        { productId: "p1", quantity: 1, linePrice: 50 },
      ];
      const result = service.calculateBundleDiscount(requiredProducts, discountValue, cartLines);
      expect(result).toHaveLength(0);
    });

    it("returns empty when quantity insufficient", () => {
      const cartLines = [
        { productId: "p1", quantity: 1, linePrice: 50 },
        { productId: "p2", quantity: 1, linePrice: 40 }, // needs 2
      ];
      const result = service.calculateBundleDiscount(requiredProducts, discountValue, cartLines);
      expect(result).toHaveLength(0);
    });

    it("works with variant-specific products", () => {
      const variantProducts = [
        { id: "bp1", productId: "p1", variantId: "v1", quantity: 1 },
        { id: "bp2", productId: "p2", quantity: 1 },
      ];
      const cartLines = [
        { productId: "p1", variantId: "v1", quantity: 1, linePrice: 100 },
        { productId: "p2", quantity: 1, linePrice: 50 },
      ];
      const result = service.calculateBundleDiscount(variantProducts, discountValue, cartLines);
      expect(result).toHaveLength(2);
    });
  });
});

// ===================== DiscountValidationService =====================

describe("DiscountValidationService", () => {
  const service = new DiscountValidationService();

  function makeTieredPricing(tiers: DiscountRule[], overrides = {}) {
    return new TieredPricing({
      id: "tp-1",
      shop: "test.myshopify.com",
      title: "Test",
      status: DiscountStatus.draft(),
      productSelection: new ProductSelection("ALL"),
      tiers,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    });
  }

  describe("validateTieredPricing", () => {
    it("returns valid for correct entity", () => {
      const tiers = [
        new DiscountRule({ id: "t1", quantityRange: new QuantityRange(5, 9), discountValue: new DiscountValue("PERCENTAGE", 10), sortOrder: 0 }),
        new DiscountRule({ id: "t2", quantityRange: new QuantityRange(10, 19), discountValue: new DiscountValue("PERCENTAGE", 20), sortOrder: 1 }),
      ];
      const result = service.validateTieredPricing(makeTieredPricing(tiers));
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("catches non-increasing discounts", () => {
      const tiers = [
        new DiscountRule({ id: "t1", quantityRange: new QuantityRange(5, 9), discountValue: new DiscountValue("PERCENTAGE", 20), sortOrder: 0 }),
        new DiscountRule({ id: "t2", quantityRange: new QuantityRange(10, 19), discountValue: new DiscountValue("PERCENTAGE", 10), sortOrder: 1 }),
      ];
      const result = service.validateTieredPricing(makeTieredPricing(tiers));
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain("higher or equal discount");
    });

    it("catches empty title via entity validation", () => {
      const tiers = [
        new DiscountRule({ id: "t1", quantityRange: new QuantityRange(5), discountValue: new DiscountValue("PERCENTAGE", 10), sortOrder: 0 }),
      ];
      const result = service.validateTieredPricing(makeTieredPricing(tiers, { title: "" }));
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain("Title is required");
    });
  });

  describe("validateBundleDiscount", () => {
    function makeBundle(overrides = {}) {
      return new BundleDiscount({
        id: "b-1",
        shop: "test.myshopify.com",
        title: "Bundle",
        status: DiscountStatus.draft(),
        discountValue: new DiscountValue("PERCENTAGE", 15),
        requiredProducts: [
          { id: "bp1", productId: "p1", quantity: 1 },
          { id: "bp2", productId: "p2", quantity: 1 },
        ],
        createdAt: now,
        updatedAt: now,
        ...overrides,
      });
    }

    it("returns valid for correct bundle", () => {
      const result = service.validateBundleDiscount(makeBundle());
      expect(result.isValid).toBe(true);
    });

    it("catches duplicate products", () => {
      const result = service.validateBundleDiscount(
        makeBundle({
          requiredProducts: [
            { id: "bp1", productId: "p1", quantity: 1 },
            { id: "bp2", productId: "p1", quantity: 2 },
          ],
        }),
      );
      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain("duplicate products");
    });

    it("catches too few products", () => {
      const result = service.validateBundleDiscount(
        makeBundle({ requiredProducts: [{ id: "bp1", productId: "p1", quantity: 1 }] }),
      );
      expect(result.isValid).toBe(false);
    });
  });

  describe("validateBuyXGetY", () => {
    function makeBxgy(overrides = {}) {
      return new BuyXGetY({
        id: "bxgy-1",
        shop: "test.myshopify.com",
        title: "BXGY",
        status: DiscountStatus.draft(),
        buySelection: new ProductSelection("PRODUCTS", ["p1"]),
        buyQuantity: 2,
        getSelection: new ProductSelection("PRODUCTS", ["p2"]),
        getQuantity: 1,
        discountValue: new DiscountValue("PERCENTAGE", 100),
        createdAt: now,
        updatedAt: now,
        ...overrides,
      });
    }

    it("returns valid for correct entity", () => {
      const result = service.validateBuyXGetY(makeBxgy());
      expect(result.isValid).toBe(true);
    });

    it("catches invalid buy quantity", () => {
      const result = service.validateBuyXGetY(makeBxgy({ buyQuantity: 0 }));
      expect(result.isValid).toBe(false);
    });

    it("catches empty title", () => {
      const result = service.validateBuyXGetY(makeBxgy({ title: "" }));
      expect(result.isValid).toBe(false);
    });
  });
});
