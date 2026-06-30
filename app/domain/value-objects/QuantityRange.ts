import { InvalidQuantityRangeError } from "../errors/DomainError";

export class QuantityRange {
  constructor(
    public readonly min: number,
    public readonly max?: number,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.min < 1 || !Number.isInteger(this.min)) {
      throw new InvalidQuantityRangeError(this.min, this.max);
    }
    if (this.max !== undefined) {
      if (this.max < this.min || !Number.isInteger(this.max)) {
        throw new InvalidQuantityRangeError(this.min, this.max);
      }
    }
  }

  contains(quantity: number): boolean {
    if (quantity < this.min) return false;
    if (this.max !== undefined && quantity > this.max) return false;
    return true;
  }

  overlaps(other: QuantityRange): boolean {
    const thisMax = this.max ?? Infinity;
    const otherMax = other.max ?? Infinity;
    return this.min <= otherMax && other.min <= thisMax;
  }

  equals(other: QuantityRange): boolean {
    return this.min === other.min && this.max === other.max;
  }

  toString(): string {
    if (this.max === undefined) {
      return `${this.min}+`;
    }
    return `${this.min}-${this.max}`;
  }
}
