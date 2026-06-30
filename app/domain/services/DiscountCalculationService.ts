import { DiscountRule } from "../entities/DiscountRule";
import type { BundleProductItem } from "../entities/BundleDiscount";
import { DiscountValue } from "../value-objects/DiscountValue";

export interface CartLineItem {
  productId: string;
  variantId?: string;
  quantity: number;
  linePrice: number;
}

export interface LineDiscount {
  productId: string;
  variantId?: string;
  discountAmount: number;
  discountLabel: string;
}

/**
 * Pure domain service for calculating discounts.
 * No external dependencies - operates only on domain types.
 */
export class DiscountCalculationService {
  /**
   * Calculate tiered pricing discount for cart lines.
   */
  calculateTieredDiscount(
    tiers: DiscountRule[],
    cartLines: CartLineItem[],
    applicableProductIds: string[],
  ): LineDiscount[] {
    const discounts: LineDiscount[] = [];

    for (const line of cartLines) {
      if (!applicableProductIds.includes(line.productId)) continue;

      const applicableTier = tiers.find((t) => t.appliesTo(line.quantity));
      if (!applicableTier) continue;

      const discountAmount = applicableTier.discountValue.applyTo(line.linePrice);
      discounts.push({
        productId: line.productId,
        variantId: line.variantId,
        discountAmount,
        discountLabel: `Buy ${applicableTier.quantityRange.toString()}, save ${applicableTier.discountValue.toString()}`,
      });
    }

    return discounts;
  }

  /**
   * Calculate bundle discount.
   */
  calculateBundleDiscount(
    requiredProducts: BundleProductItem[],
    discountValue: DiscountValue,
    cartLines: CartLineItem[],
  ): LineDiscount[] {
    // Check if all required products are present
    const isComplete = requiredProducts.every((required) => {
      const cartLine = cartLines.find((line) => {
        if (required.variantId) return line.variantId === required.variantId;
        return line.productId === required.productId;
      });
      return cartLine && cartLine.quantity >= required.quantity;
    });

    if (!isComplete) return [];

    // Apply discount to all bundle items
    const discounts: LineDiscount[] = [];
    for (const required of requiredProducts) {
      const cartLine = cartLines.find((line) => {
        if (required.variantId) return line.variantId === required.variantId;
        return line.productId === required.productId;
      });
      if (!cartLine) continue;

      const pricePerItem = cartLine.linePrice / cartLine.quantity;
      const bundleItemPrice = pricePerItem * required.quantity;
      const discountAmount = discountValue.applyTo(bundleItemPrice);

      discounts.push({
        productId: cartLine.productId,
        variantId: cartLine.variantId,
        discountAmount,
        discountLabel: `Bundle discount: ${discountValue.toString()} off`,
      });
    }

    return discounts;
  }
}
