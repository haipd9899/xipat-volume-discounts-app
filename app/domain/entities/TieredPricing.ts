import { DiscountRule } from "./DiscountRule";
import { DiscountStatus } from "../value-objects/DiscountStatus";
import { ProductSelection } from "../value-objects/ProductSelection";
import {
  InvalidDiscountError,
  OverlappingTiersError,
} from "../errors/DomainError";

export interface TieredPricingProps {
  id: string;
  shop: string;
  title: string;
  status: DiscountStatus;
  productSelection: ProductSelection;
  tiers: DiscountRule[];
  shopifyDiscountId?: string;
  startsAt?: Date;
  endsAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Aggregate Root: Tiered Pricing discount.
 * Manages a set of tiers where each tier defines a quantity range and discount.
 */
export class TieredPricing {
  public readonly id: string;
  public readonly shop: string;
  public title: string;
  public status: DiscountStatus;
  public productSelection: ProductSelection;
  public tiers: DiscountRule[];
  public shopifyDiscountId?: string;
  public startsAt?: Date;
  public endsAt?: Date;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(props: TieredPricingProps) {
    this.id = props.id;
    this.shop = props.shop;
    this.title = props.title;
    this.status = props.status;
    this.productSelection = props.productSelection;
    this.tiers = props.tiers;
    this.shopifyDiscountId = props.shopifyDiscountId;
    this.startsAt = props.startsAt;
    this.endsAt = props.endsAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  validate(): void {
    if (!this.title.trim()) {
      throw new InvalidDiscountError("Title is required");
    }

    if (this.tiers.length === 0) {
      throw new InvalidDiscountError("At least one tier is required");
    }

    this.validateNoOverlappingTiers();

    if (this.startsAt && this.endsAt && this.endsAt <= this.startsAt) {
      throw new InvalidDiscountError("End date must be after start date");
    }
  }

  private validateNoOverlappingTiers(): void {
    const sorted = [...this.tiers].sort(
      (a, b) => a.quantityRange.min - b.quantityRange.min,
    );

    for (let i = 0; i < sorted.length - 1; i++) {
      if (sorted[i].overlaps(sorted[i + 1])) {
        throw new OverlappingTiersError(
          sorted[i].quantityRange.toString(),
          sorted[i + 1].quantityRange.toString(),
        );
      }
    }
  }

  addTier(tier: DiscountRule): void {
    this.tiers.push(tier);
    this.validateNoOverlappingTiers();
    this.updatedAt = new Date();
  }

  removeTier(tierId: string): void {
    this.tiers = this.tiers.filter((t) => t.id !== tierId);
    this.updatedAt = new Date();
  }

  findApplicableTier(quantity: number): DiscountRule | undefined {
    return this.tiers.find((tier) => tier.appliesTo(quantity));
  }

  activate(): void {
    this.validate();
    this.status = this.status.transitionTo("ACTIVE");
    this.updatedAt = new Date();
  }

  deactivate(): void {
    this.status = this.status.transitionTo("DRAFT");
    this.updatedAt = new Date();
  }
}
