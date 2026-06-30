export class Money {
  constructor(
    public readonly amount: number,
    public readonly currencyCode: string,
  ) {
    if (amount < 0) {
      throw new Error("Money amount cannot be negative");
    }
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount + other.amount, this.currencyCode);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount - other.amount, this.currencyCode);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currencyCode);
  }

  isGreaterThan(other: Money): boolean {
    this.assertSameCurrency(other);
    return this.amount > other.amount;
  }

  equals(other: Money): boolean {
    return (
      this.amount === other.amount && this.currencyCode === other.currencyCode
    );
  }

  private assertSameCurrency(other: Money): void {
    if (this.currencyCode !== other.currencyCode) {
      throw new Error(
        `Cannot operate on different currencies: ${this.currencyCode} vs ${other.currencyCode}`,
      );
    }
  }
}
