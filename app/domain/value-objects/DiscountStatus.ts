export type StatusValue = "DRAFT" | "ACTIVE" | "SCHEDULED" | "EXPIRED";

const VALID_TRANSITIONS: Record<StatusValue, StatusValue[]> = {
  DRAFT: ["ACTIVE", "SCHEDULED"],
  SCHEDULED: ["ACTIVE", "DRAFT", "EXPIRED"],
  ACTIVE: ["EXPIRED", "DRAFT"],
  EXPIRED: ["DRAFT"],
};

export class DiscountStatus {
  constructor(public readonly value: StatusValue) {}

  canTransitionTo(target: StatusValue): boolean {
    return VALID_TRANSITIONS[this.value].includes(target);
  }

  transitionTo(target: StatusValue): DiscountStatus {
    if (!this.canTransitionTo(target)) {
      throw new Error(
        `Invalid status transition: ${this.value} -> ${target}`,
      );
    }
    return new DiscountStatus(target);
  }

  isActive(): boolean {
    return this.value === "ACTIVE";
  }

  isDraft(): boolean {
    return this.value === "DRAFT";
  }

  equals(other: DiscountStatus): boolean {
    return this.value === other.value;
  }

  static draft(): DiscountStatus {
    return new DiscountStatus("DRAFT");
  }

  static active(): DiscountStatus {
    return new DiscountStatus("ACTIVE");
  }

  /**
   * Determine status based on date range.
   */
  static fromDates(startsAt?: Date, endsAt?: Date): DiscountStatus {
    const now = new Date();
    if (endsAt && endsAt < now) return new DiscountStatus("EXPIRED");
    if (startsAt && startsAt > now) return new DiscountStatus("SCHEDULED");
    return new DiscountStatus("ACTIVE");
  }
}
