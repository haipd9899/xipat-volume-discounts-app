import { describe, it, expect } from "vitest";
import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import { InvalidDiscountError } from "@domain/errors/DomainError";

const now = new Date();

// ===================== DiscountRule =====================

describe("DiscountRule", () => {
  const makeRule = (min: number, max?: number, value = 10) =>
    new DiscountRule({
      id: "rule-1",
      quantityRange: new QuantityRange(min, max),
      discountValue: new DiscountValue("PERCENTAGE", value),
      sortOrder: 0,
    });

  it("creates a rule", () => {
    const rule = makeRule(5, 10);
    expect(rule.id).toBe("rule-1");
    expect(rule.sortOrder).toBe(0);
  });

  it("checks if quantity applies", () => {
    const rule = makeRule(5, 10);
    expect(rule.appliesTo(5)).toBe(true);
    expect(rule.appliesTo(7)).toBe(true);
    expect(rule.appliesTo(10)).toBe(true);
    expect(rule.appliesTo(4)).toBe(false);
    expect(rule.appliesTo(11)).toBe(false);
  });

  it("checks open-ended range", () => {
    const rule = makeRule(20);
    expect(rule.appliesTo(20)).toBe(true);
    expect(rule.appliesTo(100)).toBe(true);
    expect(rule.appliesTo(19)).toBe(false);
  });

  it("detects overlapping rules", () => {
    const a = makeRule(1, 10);
    const b = makeRule(8, 20);
    expect(a.overlaps(b)).toBe(true);
  });

  it("detects non-overlapping rules", () => {
    const a = makeRule(1, 5);
    const b = makeRule(6, 10);
    expect(a.overlaps(b)).toBe(false);
  });

  it("checks equality", () => {
    const a = makeRule(5, 10, 15);
    const b = makeRule(5, 10, 15);
    expect(a.equals(b)).toBe(true);
  });
});

// ===================== BundleDiscount =====================

describe("BundleDiscount", () => {
  function makeBundle(overrides = {}) {
    return new BundleDiscount({
      id: "bundle-1",
      shop: "test.myshopify.com",
      title: "Summer Bundle",
      status: DiscountStatus.draft(),
      discountValue: new DiscountValue("PERCENTAGE", 15),
      requiredProducts: [
        { id: "bp1", productId: "p1", quantity: 1 },
        { id: "bp2", productId: "p2", quantity: 2 },
      ],
      createdAt: now,
      updatedAt: now,
      ...overrides,
    });
  }

  it("creates a valid bundle", () => {
    const bundle = makeBundle();
    expect(bundle.title).toBe("Summer Bundle");
    expect(bundle.requiredProducts).toHaveLength(2);
  });

  it("validates successfully with 2+ products", () => {
    expect(() => makeBundle().validate()).not.toThrow();
  });

  it("throws on empty title", () => {
    const bundle = makeBundle({ title: "   " });
    expect(() => bundle.validate()).toThrow(InvalidDiscountError);
  });

  it("throws when fewer than 2 products", () => {
    const bundle = makeBundle({
      requiredProducts: [{ id: "bp1", productId: "p1", quantity: 1 }],
    });
    expect(() => bundle.validate()).toThrow("at least 2 products");
  });

  it("throws when end date before start date", () => {
    const bundle = makeBundle({
      startsAt: new Date("2025-02-01"),
      endsAt: new Date("2025-01-01"),
    });
    expect(() => bundle.validate()).toThrow("End date must be after start date");
  });

  describe("isBundleComplete", () => {
    it("returns true when all products present with enough quantity", () => {
      const bundle = makeBundle();
      const cart = [
        { productId: "p1", quantity: 1 },
        { productId: "p2", quantity: 3 },
      ];
      expect(bundle.isBundleComplete(cart)).toBe(true);
    });

    it("returns false when a product is missing", () => {
      const bundle = makeBundle();
      const cart = [{ productId: "p1", quantity: 1 }];
      expect(bundle.isBundleComplete(cart)).toBe(false);
    });

    it("returns false when quantity is insufficient", () => {
      const bundle = makeBundle();
      const cart = [
        { productId: "p1", quantity: 1 },
        { productId: "p2", quantity: 1 }, // needs 2
      ];
      expect(bundle.isBundleComplete(cart)).toBe(false);
    });

    it("matches by variantId when specified", () => {
      const bundle = makeBundle({
        requiredProducts: [
          { id: "bp1", productId: "p1", variantId: "v1", quantity: 1 },
          { id: "bp2", productId: "p2", quantity: 1 },
        ],
      });
      // Wrong variant
      expect(
        bundle.isBundleComplete([
          { productId: "p1", variantId: "v2", quantity: 1 },
          { productId: "p2", quantity: 1 },
        ]),
      ).toBe(false);
      // Correct variant
      expect(
        bundle.isBundleComplete([
          { productId: "p1", variantId: "v1", quantity: 1 },
          { productId: "p2", quantity: 1 },
        ]),
      ).toBe(true);
    });
  });

  it("adds a product", () => {
    const bundle = makeBundle();
    bundle.addProduct({ id: "bp3", productId: "p3", quantity: 1 });
    expect(bundle.requiredProducts).toHaveLength(3);
  });

  it("removes a product by item ID", () => {
    const bundle = makeBundle();
    bundle.removeProduct("bp1");
    expect(bundle.requiredProducts).toHaveLength(1);
    expect(bundle.requiredProducts[0].id).toBe("bp2");
  });

  it("activates from draft", () => {
    const bundle = makeBundle();
    bundle.activate();
    expect(bundle.status.isActive()).toBe(true);
  });

  it("deactivates from active", () => {
    const bundle = makeBundle({ status: DiscountStatus.active() });
    bundle.deactivate();
    expect(bundle.status.isDraft()).toBe(true);
  });

  it("activation validates first", () => {
    const bundle = makeBundle({ title: "" });
    expect(() => bundle.activate()).toThrow(InvalidDiscountError);
  });
});

// ===================== BuyXGetY =====================

describe("BuyXGetY", () => {
  function makeBxgy(overrides = {}) {
    return new BuyXGetY({
      id: "bxgy-1",
      shop: "test.myshopify.com",
      title: "Buy 2 Get 1 Free",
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

  it("creates a valid BXGY", () => {
    const bxgy = makeBxgy();
    expect(bxgy.title).toBe("Buy 2 Get 1 Free");
    expect(bxgy.buyQuantity).toBe(2);
    expect(bxgy.getQuantity).toBe(1);
  });

  it("validates successfully", () => {
    expect(() => makeBxgy().validate()).not.toThrow();
  });

  it("throws on empty title", () => {
    expect(() => makeBxgy({ title: "" }).validate()).toThrow(InvalidDiscountError);
  });

  it("throws on buyQuantity < 1", () => {
    expect(() => makeBxgy({ buyQuantity: 0 }).validate()).toThrow(
      "Buy quantity must be at least 1",
    );
  });

  it("throws on getQuantity < 1", () => {
    expect(() => makeBxgy({ getQuantity: 0 }).validate()).toThrow(
      "Get quantity must be at least 1",
    );
  });

  it("throws on maxUses < 1", () => {
    expect(() => makeBxgy({ maxUses: 0 }).validate()).toThrow(
      "Max uses must be at least 1",
    );
  });

  it("allows maxUses undefined (unlimited)", () => {
    expect(() => makeBxgy({ maxUses: undefined }).validate()).not.toThrow();
  });

  it("throws when end date before start date", () => {
    expect(() =>
      makeBxgy({
        startsAt: new Date("2025-06-01"),
        endsAt: new Date("2025-05-01"),
      }).validate(),
    ).toThrow("End date must be after start date");
  });

  describe("isFreeGift", () => {
    it("returns true for 100% discount", () => {
      expect(makeBxgy().isFreeGift()).toBe(true);
    });

    it("returns false for partial discount", () => {
      expect(
        makeBxgy({ discountValue: new DiscountValue("PERCENTAGE", 50) }).isFreeGift(),
      ).toBe(false);
    });
  });

  it("activates from draft", () => {
    const bxgy = makeBxgy();
    bxgy.activate();
    expect(bxgy.status.isActive()).toBe(true);
  });

  it("deactivates from active", () => {
    const bxgy = makeBxgy({ status: DiscountStatus.active() });
    bxgy.deactivate();
    expect(bxgy.status.isDraft()).toBe(true);
  });
});
