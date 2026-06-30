export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class InvalidDiscountError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class OverlappingTiersError extends DomainError {
  constructor(tierA: string, tierB: string) {
    super(`Tiers overlap: ${tierA} and ${tierB}`);
  }
}

export class InvalidQuantityRangeError extends DomainError {
  constructor(min: number, max?: number) {
    super(
      `Invalid quantity range: min=${min}${max !== undefined ? `, max=${max}` : ""}`,
    );
  }
}

export class InvalidDiscountValueError extends DomainError {
  constructor(type: string, value: number) {
    super(`Invalid discount value: ${value} for type ${type}`);
  }
}
