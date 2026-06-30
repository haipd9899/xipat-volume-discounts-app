import type { TieredPricing } from "../entities/TieredPricing";
import type { BundleDiscount } from "../entities/BundleDiscount";
import type { BuyXGetY } from "../entities/BuyXGetY";

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Domain service for validating discount configurations.
 */
export class DiscountValidationService {
  validateTieredPricing(entity: TieredPricing): ValidationResult {
    const errors: string[] = [];

    try {
      entity.validate();
    } catch (error) {
      if (error instanceof Error) {
        errors.push(error.message);
      }
    }

    // Additional business rules
    const sorted = [...entity.tiers].sort(
      (a, b) => a.quantityRange.min - b.quantityRange.min,
    );

    // Check that discounts increase with quantity (optional business rule)
    for (let i = 0; i < sorted.length - 1; i++) {
      if (
        sorted[i].discountValue.type === sorted[i + 1].discountValue.type &&
        sorted[i].discountValue.value >= sorted[i + 1].discountValue.value
      ) {
        errors.push(
          `Tier ${sorted[i].quantityRange.toString()} has a higher or equal discount than tier ${sorted[i + 1].quantityRange.toString()}. Higher quantities should have better discounts.`,
        );
      }
    }

    return { isValid: errors.length === 0, errors };
  }

  validateBundleDiscount(entity: BundleDiscount): ValidationResult {
    const errors: string[] = [];

    try {
      entity.validate();
    } catch (error) {
      if (error instanceof Error) {
        errors.push(error.message);
      }
    }

    // Check for duplicate products
    const productIds = entity.requiredProducts.map((p) => p.productId);
    const uniqueIds = new Set(productIds);
    if (uniqueIds.size !== productIds.length) {
      errors.push("Bundle contains duplicate products");
    }

    return { isValid: errors.length === 0, errors };
  }

  validateBuyXGetY(entity: BuyXGetY): ValidationResult {
    const errors: string[] = [];

    try {
      entity.validate();
    } catch (error) {
      if (error instanceof Error) {
        errors.push(error.message);
      }
    }

    return { isValid: errors.length === 0, errors };
  }
}
