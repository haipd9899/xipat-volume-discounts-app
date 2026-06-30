import { describe, it, expect } from "vitest";
import { TieredPricing } from "@domain/entities/TieredPricing";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import {
  InvalidDiscountError,
  OverlappingTiersError,
  InvalidQuantityRangeError,
  InvalidDiscountValueError,
} from "@domain/errors/DomainError";

// --- Helpers ---

function makeTier(
  min: number,
  max: number | undefined,
  type: "PERCENTAGE" | "FIXED_AMOUNT",
  value: number,
  sortOrder = 0,
): DiscountRule {
  return new DiscountRule({
    id: `tier-${min}-${max ?? "inf"}`,
    quantityRange: new QuantityRange(min, max),
    discountValue: new DiscountValue(type, value),
    sortOrder,
  });
}

function makeTieredPricing(
  overrides: Partial<{
    title: string;
    tiers: DiscountRule[];
    appliesTo: "PRODUCTS" | "COLLECTIONS" | "ALL";
    productIds: string[];
    collectionIds: string[];
    startsAt: Date;
    endsAt: Date;
  }> = {},
): TieredPricing {
  const now = new Date();
  return new TieredPricing({
    id: "tp-1",
    shop: "test.myshopify.com",
    title: overrides.title ?? "Buy More Save More",
    status: DiscountStatus.draft(),
    productSelection: new ProductSelection(
      overrides.appliesTo ?? "ALL",
      overrides.productIds ?? [],
      overrides.collectionIds ?? [],
    ),
    tiers: overrides.tiers ?? [makeTier(5, 10, "PERCENTAGE", 10, 0)],
    startsAt: overrides.startsAt,
    endsAt: overrides.endsAt,
    createdAt: now,
    updatedAt: now,
  });
}

// --- Value Objects ---

describe("QuantityRange", () => {
  it("creates valid range with min and max", () => {
    const range = new QuantityRange(5, 10);
    expect(range.min).toBe(5);
    expect(range.max).toBe(10);
  });

  it("creates valid range with min only (open-ended)", () => {
    const range = new QuantityRange(20);
    expect(range.min).toBe(20);
    expect(range.max).toBeUndefined();
  });

  it("throws on min < 1", () => {
    expect(() => new QuantityRange(0)).toThrow(InvalidQuantityRangeError);
  });

  it("throws on non-integer min", () => {
    expect(() => new QuantityRange(1.5)).toThrow(InvalidQuantityRangeError);
  });

  it("throws on max < min", () => {
    expect(() => new QuantityRange(10, 5)).toThrow(InvalidQuantityRangeError);
  });

  it("contains returns true for quantity within range", () => {
    const range = new QuantityRange(5, 10);
    expect(range.contains(5)).toBe(true);
    expect(range.contains(7)).toBe(true);
    expect(range.contains(10)).toBe(true);
  });

  it("contains returns false for quantity outside range", () => {
    const range = new QuantityRange(5, 10);
    expect(range.contains(4)).toBe(false);
    expect(range.contains(11)).toBe(false);
  });

  it("open-ended range contains any quantity >= min", () => {
    const range = new QuantityRange(20);
    expect(range.contains(20)).toBe(true);
    expect(range.contains(1000)).toBe(true);
    expect(range.contains(19)).toBe(false);
  });

  it("detects overlapping ranges", () => {
    const a = new QuantityRange(5, 10);
    const b = new QuantityRange(8, 15);
    expect(a.overlaps(b)).toBe(true);
  });

  it("detects non-overlapping ranges", () => {
    const a = new QuantityRange(5, 10);
    const b = new QuantityRange(11, 20);
    expect(a.overlaps(b)).toBe(false);
  });
});

describe("DiscountValue", () => {
  it("creates valid percentage", () => {
    const dv = new DiscountValue("PERCENTAGE", 15);
    expect(dv.type).toBe("PERCENTAGE");
    expect(dv.value).toBe(15);
  });

  it("creates valid fixed amount", () => {
    const dv = new DiscountValue("FIXED_AMOUNT", 5);
    expect(dv.type).toBe("FIXED_AMOUNT");
    expect(dv.value).toBe(5);
  });

  it("throws on negative value", () => {
    expect(() => new DiscountValue("PERCENTAGE", -1)).toThrow(
      InvalidDiscountValueError,
    );
  });

  it("throws on percentage > 100", () => {
    expect(() => new DiscountValue("PERCENTAGE", 101)).toThrow(
      InvalidDiscountValueError,
    );
  });

  it("allows percentage = 0 and 100", () => {
    expect(() => new DiscountValue("PERCENTAGE", 0)).not.toThrow();
    expect(() => new DiscountValue("PERCENTAGE", 100)).not.toThrow();
  });

  it("allows fixed amount = 0", () => {
    expect(() => new DiscountValue("FIXED_AMOUNT", 0)).not.toThrow();
  });

  it("applies percentage discount correctly", () => {
    const dv = new DiscountValue("PERCENTAGE", 20);
    expect(dv.applyTo(100)).toBe(20);
  });

  it("applies fixed discount capped at price", () => {
    const dv = new DiscountValue("FIXED_AMOUNT", 50);
    expect(dv.applyTo(30)).toBe(30);
    expect(dv.applyTo(100)).toBe(50);
  });
});

describe("ProductSelection", () => {
  it("creates ALL selection without product/collection ids", () => {
    const ps = new ProductSelection("ALL");
    expect(ps.type).toBe("ALL");
    expect(ps.containsProduct("any-id")).toBe(true);
  });

  it("creates PRODUCTS selection with product ids", () => {
    const ps = new ProductSelection("PRODUCTS", ["p1", "p2"]);
    expect(ps.containsProduct("p1")).toBe(true);
    expect(ps.containsProduct("p3")).toBe(false);
  });

  it("throws on PRODUCTS selection with no products", () => {
    expect(() => new ProductSelection("PRODUCTS", [])).toThrow();
  });

  it("throws on COLLECTIONS selection with no collections", () => {
    expect(() => new ProductSelection("COLLECTIONS", [], [])).toThrow();
  });
});

describe("DiscountStatus", () => {
  it("creates draft status", () => {
    const status = DiscountStatus.draft();
    expect(status.value).toBe("DRAFT");
    expect(status.isDraft()).toBe(true);
  });

  it("allows valid transition DRAFT → ACTIVE", () => {
    const draft = DiscountStatus.draft();
    const active = draft.transitionTo("ACTIVE");
    expect(active.value).toBe("ACTIVE");
  });

  it("throws on invalid transition DRAFT → EXPIRED", () => {
    const draft = DiscountStatus.draft();
    expect(() => draft.transitionTo("EXPIRED")).toThrow();
  });
});

// --- TieredPricing Entity ---

describe("TieredPricing", () => {
  describe("validate", () => {
    it("passes with valid data", () => {
      const tp = makeTieredPricing();
      expect(() => tp.validate()).not.toThrow();
    });

    it("throws on empty title", () => {
      const tp = makeTieredPricing({ title: "   " });
      expect(() => tp.validate()).toThrow(InvalidDiscountError);
    });

    it("throws on zero tiers", () => {
      const tp = makeTieredPricing({ tiers: [] });
      expect(() => tp.validate()).toThrow(InvalidDiscountError);
    });

    it("throws on overlapping tiers", () => {
      const tiers = [
        makeTier(1, 10, "PERCENTAGE", 10, 0),
        makeTier(8, 20, "PERCENTAGE", 20, 1),
      ];
      const tp = makeTieredPricing({ tiers });
      expect(() => tp.validate()).toThrow(OverlappingTiersError);
    });

    it("passes with non-overlapping tiers", () => {
      const tiers = [
        makeTier(1, 9, "PERCENTAGE", 10, 0),
        makeTier(10, 19, "PERCENTAGE", 20, 1),
        makeTier(20, undefined, "PERCENTAGE", 30, 2),
      ];
      const tp = makeTieredPricing({ tiers });
      expect(() => tp.validate()).not.toThrow();
    });

    it("throws when endDate is before startDate", () => {
      const tp = makeTieredPricing({
        startsAt: new Date("2026-07-01"),
        endsAt: new Date("2026-06-01"),
      });
      expect(() => tp.validate()).toThrow(InvalidDiscountError);
    });
  });

  describe("addTier", () => {
    it("adds a non-overlapping tier", () => {
      const tp = makeTieredPricing({
        tiers: [makeTier(1, 5, "PERCENTAGE", 10, 0)],
      });
      const newTier = makeTier(6, 10, "PERCENTAGE", 20, 1);
      tp.addTier(newTier);
      expect(tp.tiers).toHaveLength(2);
    });

    it("throws when adding an overlapping tier", () => {
      const tp = makeTieredPricing({
        tiers: [makeTier(1, 10, "PERCENTAGE", 10, 0)],
      });
      const overlapping = makeTier(5, 15, "PERCENTAGE", 20, 1);
      expect(() => tp.addTier(overlapping)).toThrow(OverlappingTiersError);
    });
  });

  describe("removeTier", () => {
    it("removes a tier by id", () => {
      const tier = makeTier(1, 10, "PERCENTAGE", 10, 0);
      const tp = makeTieredPricing({ tiers: [tier] });
      tp.removeTier(tier.id);
      expect(tp.tiers).toHaveLength(0);
    });
  });

  describe("findApplicableTier", () => {
    it("returns correct tier for given quantity", () => {
      const tiers = [
        makeTier(1, 9, "PERCENTAGE", 10, 0),
        makeTier(10, 19, "PERCENTAGE", 20, 1),
      ];
      const tp = makeTieredPricing({ tiers });
      const tier = tp.findApplicableTier(15);
      expect(tier?.discountValue.value).toBe(20);
    });

    it("returns undefined when no tier matches", () => {
      const tp = makeTieredPricing({
        tiers: [makeTier(5, 10, "PERCENTAGE", 10, 0)],
      });
      expect(tp.findApplicableTier(3)).toBeUndefined();
    });
  });

  describe("activate / deactivate", () => {
    it("activates a valid draft discount", () => {
      const tp = makeTieredPricing();
      tp.activate();
      expect(tp.status.value).toBe("ACTIVE");
    });

    it("deactivates an active discount to draft", () => {
      const tp = makeTieredPricing();
      tp.activate();
      tp.deactivate();
      expect(tp.status.value).toBe("DRAFT");
    });
  });
});
