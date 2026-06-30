import { DiscountValue } from "../value-objects/DiscountValue";
import { QuantityRange } from "../value-objects/QuantityRange";

export interface DiscountRuleProps {
  id: string;
  quantityRange: QuantityRange;
  discountValue: DiscountValue;
  sortOrder: number;
}

/**
 * A single tier/rule within a discount.
 * e.g., "Buy 5-9 items, get 10% off"
 */
export class DiscountRule {
  public readonly id: string;
  public readonly quantityRange: QuantityRange;
  public readonly discountValue: DiscountValue;
  public readonly sortOrder: number;

  constructor(props: DiscountRuleProps) {
    this.id = props.id;
    this.quantityRange = props.quantityRange;
    this.discountValue = props.discountValue;
    this.sortOrder = props.sortOrder;
  }

  appliesTo(quantity: number): boolean {
    return this.quantityRange.contains(quantity);
  }

  overlaps(other: DiscountRule): boolean {
    return this.quantityRange.overlaps(other.quantityRange);
  }

  equals(other: DiscountRule): boolean {
    return (
      this.quantityRange.equals(other.quantityRange) &&
      this.discountValue.equals(other.discountValue)
    );
  }
}
