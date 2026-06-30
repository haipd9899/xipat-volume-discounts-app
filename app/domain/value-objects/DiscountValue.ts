import { InvalidDiscountValueError } from "../errors/DomainError";

export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";

export class DiscountValue {
  constructor(
    public readonly type: DiscountType,
    public readonly value: number,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.value < 0) {
      throw new InvalidDiscountValueError(this.type, this.value);
    }
    if (this.type === "PERCENTAGE" && this.value > 100) {
      throw new InvalidDiscountValueError(this.type, this.value);
    }
  }

  applyTo(price: number): number {
    if (this.type === "PERCENTAGE") {
      return price * (this.value / 100);
    }
    return Math.min(this.value, price);
  }

  equals(other: DiscountValue): boolean {
    return this.type === other.type && this.value === other.value;
  }

  toString(): string {
    if (this.type === "PERCENTAGE") {
      return `${this.value}%`;
    }
    return `$${this.value}`;
  }
}
