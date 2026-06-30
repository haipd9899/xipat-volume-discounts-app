import { describe, it, expect } from "vitest";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { Money } from "@domain/value-objects/Money";
import {
  InvalidDiscountValueError,
  InvalidQuantityRangeError,
} from "@domain/errors/DomainError";

// ===================== DiscountValue =====================

describe("DiscountValue", () => {
  it("creates a percentage discount", () => {
    const dv = new DiscountValue("PERCENTAGE", 10);
    expect(dv.type).toBe("PERCENTAGE");
    expect(dv.value).toBe(10);
  });

  it("creates a fixed amount discount", () => {
    const dv = new DiscountValue("FIXED_AMOUNT", 5);
    expect(dv.type).toBe("FIXED_AMOUNT");
    expect(dv.value).toBe(5);
  });

  it("allows 0% discount", () => {
    const dv = new DiscountValue("PERCENTAGE", 0);
    expect(dv.value).toBe(0);
  });

  it("allows 100% discount", () => {
    const dv = new DiscountValue("PERCENTAGE", 100);
    expect(dv.value).toBe(100);
  });

  it("throws on negative discount", () => {
    expect(() => new DiscountValue("PERCENTAGE", -1)).toThrow(InvalidDiscountValueError);
  });

  it("throws on percentage > 100", () => {
    expect(() => new DiscountValue("PERCENTAGE", 101)).toThrow(InvalidDiscountValueError);
  });

  it("throws on negative fixed amount", () => {
    expect(() => new DiscountValue("FIXED_AMOUNT", -5)).toThrow(InvalidDiscountValueError);
  });

  it("allows large fixed amount", () => {
    const dv = new DiscountValue("FIXED_AMOUNT", 1000);
    expect(dv.value).toBe(1000);
  });

  describe("applyTo", () => {
    it("calculates percentage discount correctly", () => {
      const dv = new DiscountValue("PERCENTAGE", 20);
      expect(dv.applyTo(100)).toBe(20);
      expect(dv.applyTo(50)).toBe(10);
    });

    it("calculates fixed amount discount correctly", () => {
      const dv = new DiscountValue("FIXED_AMOUNT", 15);
      expect(dv.applyTo(100)).toBe(15);
    });

    it("caps fixed amount at price", () => {
      const dv = new DiscountValue("FIXED_AMOUNT", 20);
      expect(dv.applyTo(10)).toBe(10);
    });
  });

  describe("equals", () => {
    it("returns true for same type and value", () => {
      const a = new DiscountValue("PERCENTAGE", 10);
      const b = new DiscountValue("PERCENTAGE", 10);
      expect(a.equals(b)).toBe(true);
    });

    it("returns false for different type", () => {
      const a = new DiscountValue("PERCENTAGE", 10);
      const b = new DiscountValue("FIXED_AMOUNT", 10);
      expect(a.equals(b)).toBe(false);
    });

    it("returns false for different value", () => {
      const a = new DiscountValue("PERCENTAGE", 10);
      const b = new DiscountValue("PERCENTAGE", 20);
      expect(a.equals(b)).toBe(false);
    });
  });

  describe("toString", () => {
    it("formats percentage", () => {
      expect(new DiscountValue("PERCENTAGE", 15).toString()).toBe("15%");
    });

    it("formats fixed amount", () => {
      expect(new DiscountValue("FIXED_AMOUNT", 5).toString()).toBe("$5");
    });
  });
});

// ===================== QuantityRange =====================

describe("QuantityRange", () => {
  it("creates with min only", () => {
    const qr = new QuantityRange(5);
    expect(qr.min).toBe(5);
    expect(qr.max).toBeUndefined();
  });

  it("creates with min and max", () => {
    const qr = new QuantityRange(5, 10);
    expect(qr.min).toBe(5);
    expect(qr.max).toBe(10);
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

  it("throws on non-integer max", () => {
    expect(() => new QuantityRange(1, 5.5)).toThrow(InvalidQuantityRangeError);
  });

  it("allows min === max", () => {
    const qr = new QuantityRange(5, 5);
    expect(qr.min).toBe(5);
    expect(qr.max).toBe(5);
  });

  describe("contains", () => {
    it("returns true when quantity is within range", () => {
      const qr = new QuantityRange(5, 10);
      expect(qr.contains(5)).toBe(true);
      expect(qr.contains(7)).toBe(true);
      expect(qr.contains(10)).toBe(true);
    });

    it("returns false when below min", () => {
      expect(new QuantityRange(5, 10).contains(4)).toBe(false);
    });

    it("returns false when above max", () => {
      expect(new QuantityRange(5, 10).contains(11)).toBe(false);
    });

    it("handles open-ended range (no max)", () => {
      const qr = new QuantityRange(5);
      expect(qr.contains(5)).toBe(true);
      expect(qr.contains(999)).toBe(true);
      expect(qr.contains(4)).toBe(false);
    });
  });

  describe("overlaps", () => {
    it("detects overlapping ranges", () => {
      const a = new QuantityRange(1, 10);
      const b = new QuantityRange(8, 20);
      expect(a.overlaps(b)).toBe(true);
    });

    it("detects non-overlapping ranges", () => {
      const a = new QuantityRange(1, 5);
      const b = new QuantityRange(6, 10);
      expect(a.overlaps(b)).toBe(false);
    });

    it("adjacent ranges do not overlap", () => {
      const a = new QuantityRange(1, 5);
      const b = new QuantityRange(6, 10);
      expect(a.overlaps(b)).toBe(false);
    });

    it("touching at boundary overlaps", () => {
      const a = new QuantityRange(1, 5);
      const b = new QuantityRange(5, 10);
      expect(a.overlaps(b)).toBe(true);
    });

    it("open-ended ranges overlap with bounded ranges", () => {
      const a = new QuantityRange(10);
      const b = new QuantityRange(5, 15);
      expect(a.overlaps(b)).toBe(true);
    });

    it("two open-ended ranges always overlap", () => {
      const a = new QuantityRange(5);
      const b = new QuantityRange(10);
      expect(a.overlaps(b)).toBe(true);
    });
  });

  describe("equals", () => {
    it("returns true for same range", () => {
      expect(new QuantityRange(5, 10).equals(new QuantityRange(5, 10))).toBe(true);
    });

    it("returns true for same open-ended range", () => {
      expect(new QuantityRange(5).equals(new QuantityRange(5))).toBe(true);
    });

    it("returns false for different ranges", () => {
      expect(new QuantityRange(5, 10).equals(new QuantityRange(5, 11))).toBe(false);
    });
  });

  describe("toString", () => {
    it("formats bounded range", () => {
      expect(new QuantityRange(5, 10).toString()).toBe("5-10");
    });

    it("formats open-ended range", () => {
      expect(new QuantityRange(20).toString()).toBe("20+");
    });
  });
});

// ===================== ProductSelection =====================

describe("ProductSelection", () => {
  it("creates ALL selection without IDs", () => {
    const ps = new ProductSelection("ALL");
    expect(ps.type).toBe("ALL");
    expect(ps.productIds).toEqual([]);
  });

  it("creates PRODUCTS selection with product IDs", () => {
    const ps = new ProductSelection("PRODUCTS", ["p1", "p2"]);
    expect(ps.productIds).toEqual(["p1", "p2"]);
  });

  it("creates COLLECTIONS selection with collection IDs", () => {
    const ps = new ProductSelection("COLLECTIONS", [], ["c1"]);
    expect(ps.collectionIds).toEqual(["c1"]);
  });

  it("throws when PRODUCTS has no product IDs", () => {
    expect(() => new ProductSelection("PRODUCTS", [])).toThrow(
      "PRODUCTS selection must have at least one product",
    );
  });

  it("throws when COLLECTIONS has no collection IDs", () => {
    expect(() => new ProductSelection("COLLECTIONS", [], [])).toThrow(
      "COLLECTIONS selection must have at least one collection",
    );
  });

  describe("containsProduct", () => {
    it("ALL contains any product", () => {
      const ps = new ProductSelection("ALL");
      expect(ps.containsProduct("anything")).toBe(true);
    });

    it("PRODUCTS contains listed product", () => {
      const ps = new ProductSelection("PRODUCTS", ["p1", "p2"]);
      expect(ps.containsProduct("p1")).toBe(true);
      expect(ps.containsProduct("p3")).toBe(false);
    });

    it("COLLECTIONS returns false (needs external lookup)", () => {
      const ps = new ProductSelection("COLLECTIONS", [], ["c1"]);
      expect(ps.containsProduct("p1")).toBe(false);
    });
  });

  describe("equals", () => {
    it("returns true for same selection", () => {
      const a = new ProductSelection("PRODUCTS", ["p1", "p2"]);
      const b = new ProductSelection("PRODUCTS", ["p2", "p1"]);
      expect(a.equals(b)).toBe(true);
    });

    it("returns false for different type", () => {
      const a = new ProductSelection("ALL");
      const b = new ProductSelection("PRODUCTS", ["p1"]);
      expect(a.equals(b)).toBe(false);
    });
  });
});

// ===================== DiscountStatus =====================

describe("DiscountStatus", () => {
  it("creates draft status", () => {
    const s = DiscountStatus.draft();
    expect(s.value).toBe("DRAFT");
    expect(s.isDraft()).toBe(true);
    expect(s.isActive()).toBe(false);
  });

  it("creates active status", () => {
    const s = DiscountStatus.active();
    expect(s.isActive()).toBe(true);
    expect(s.isDraft()).toBe(false);
  });

  describe("transitions", () => {
    it("allows DRAFT -> ACTIVE", () => {
      const s = DiscountStatus.draft().transitionTo("ACTIVE");
      expect(s.value).toBe("ACTIVE");
    });

    it("allows DRAFT -> SCHEDULED", () => {
      const s = DiscountStatus.draft().transitionTo("SCHEDULED");
      expect(s.value).toBe("SCHEDULED");
    });

    it("allows ACTIVE -> DRAFT", () => {
      const s = DiscountStatus.active().transitionTo("DRAFT");
      expect(s.value).toBe("DRAFT");
    });

    it("allows ACTIVE -> EXPIRED", () => {
      const s = DiscountStatus.active().transitionTo("EXPIRED");
      expect(s.value).toBe("EXPIRED");
    });

    it("allows EXPIRED -> DRAFT", () => {
      const s = new DiscountStatus("EXPIRED").transitionTo("DRAFT");
      expect(s.value).toBe("DRAFT");
    });

    it("rejects DRAFT -> EXPIRED", () => {
      expect(() => DiscountStatus.draft().transitionTo("EXPIRED")).toThrow(
        "Invalid status transition",
      );
    });

    it("rejects EXPIRED -> ACTIVE", () => {
      expect(() => new DiscountStatus("EXPIRED").transitionTo("ACTIVE")).toThrow(
        "Invalid status transition",
      );
    });
  });

  describe("canTransitionTo", () => {
    it("reports valid transitions", () => {
      expect(DiscountStatus.draft().canTransitionTo("ACTIVE")).toBe(true);
      expect(DiscountStatus.draft().canTransitionTo("EXPIRED")).toBe(false);
    });
  });

  describe("fromDates", () => {
    it("returns ACTIVE when no dates", () => {
      expect(DiscountStatus.fromDates().value).toBe("ACTIVE");
    });

    it("returns SCHEDULED when starts in future", () => {
      const future = new Date(Date.now() + 86400000);
      expect(DiscountStatus.fromDates(future).value).toBe("SCHEDULED");
    });

    it("returns EXPIRED when ended in past", () => {
      const past = new Date(Date.now() - 86400000);
      expect(DiscountStatus.fromDates(undefined, past).value).toBe("EXPIRED");
    });

    it("returns ACTIVE when started in past, no end", () => {
      const past = new Date(Date.now() - 86400000);
      expect(DiscountStatus.fromDates(past).value).toBe("ACTIVE");
    });
  });

  describe("equals", () => {
    it("returns true for same status", () => {
      expect(DiscountStatus.draft().equals(DiscountStatus.draft())).toBe(true);
    });

    it("returns false for different status", () => {
      expect(DiscountStatus.draft().equals(DiscountStatus.active())).toBe(false);
    });
  });
});

// ===================== Money =====================

describe("Money", () => {
  it("creates money with amount and currency", () => {
    const m = new Money(10.5, "USD");
    expect(m.amount).toBe(10.5);
    expect(m.currencyCode).toBe("USD");
  });

  it("throws on negative amount", () => {
    expect(() => new Money(-1, "USD")).toThrow("Money amount cannot be negative");
  });

  it("allows zero amount", () => {
    const m = new Money(0, "USD");
    expect(m.amount).toBe(0);
  });

  describe("add", () => {
    it("adds same currency", () => {
      const result = new Money(10, "USD").add(new Money(5, "USD"));
      expect(result.amount).toBe(15);
      expect(result.currencyCode).toBe("USD");
    });

    it("throws on different currency", () => {
      expect(() => new Money(10, "USD").add(new Money(5, "EUR"))).toThrow(
        "Cannot operate on different currencies",
      );
    });
  });

  describe("subtract", () => {
    it("subtracts same currency", () => {
      const result = new Money(10, "USD").subtract(new Money(3, "USD"));
      expect(result.amount).toBe(7);
    });

    it("throws on negative result (constructor validation)", () => {
      expect(() => new Money(5, "USD").subtract(new Money(10, "USD"))).toThrow(
        "Money amount cannot be negative",
      );
    });
  });

  describe("multiply", () => {
    it("multiplies amount", () => {
      const result = new Money(10, "USD").multiply(3);
      expect(result.amount).toBe(30);
    });
  });

  describe("isGreaterThan", () => {
    it("compares amounts", () => {
      expect(new Money(10, "USD").isGreaterThan(new Money(5, "USD"))).toBe(true);
      expect(new Money(5, "USD").isGreaterThan(new Money(10, "USD"))).toBe(false);
    });
  });

  describe("equals", () => {
    it("returns true for same amount and currency", () => {
      expect(new Money(10, "USD").equals(new Money(10, "USD"))).toBe(true);
    });

    it("returns false for different currency", () => {
      expect(new Money(10, "USD").equals(new Money(10, "EUR"))).toBe(false);
    });
  });
});
