import { DiscountStatus } from "../value-objects/DiscountStatus";
import { DiscountValue } from "../value-objects/DiscountValue";
import { ProductSelection } from "../value-objects/ProductSelection";
import { InvalidDiscountError } from "../errors/DomainError";

export type BuyXGetYDiscountType = "PERCENTAGE" | "FREE";

export interface BuyXGetYProps {
  id: string;
  shop: string;
  title: string;
  status: DiscountStatus;
  // Buy condition
  buySelection: ProductSelection;
  buyQuantity: number;
  // Get reward
  getSelection: ProductSelection;
  getQuantity: number;
  // Discount on the "get" items
  discountValue: DiscountValue;
  maxUses?: number;
  shopifyDiscountId?: string;
  startsAt?: Date;
  endsAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Aggregate Root: Buy X Get Y discount.
 * Customer buys X items from buy selection and gets Y items from get selection at a discount.
 */
export class BuyXGetY {
  public readonly id: string;
  public readonly shop: string;
  public title: string;
  public status: DiscountStatus;
  public buySelection: ProductSelection;
  public buyQuantity: number;
  public getSelection: ProductSelection;
  public getQuantity: number;
  public discountValue: DiscountValue;
  public maxUses?: number;
  public shopifyDiscountId?: string;
  public startsAt?: Date;
  public endsAt?: Date;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(props: BuyXGetYProps) {
    this.id = props.id;
    this.shop = props.shop;
    this.title = props.title;
    this.status = props.status;
    this.buySelection = props.buySelection;
    this.buyQuantity = props.buyQuantity;
    this.getSelection = props.getSelection;
    this.getQuantity = props.getQuantity;
    this.discountValue = props.discountValue;
    this.maxUses = props.maxUses;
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

    if (this.buyQuantity < 1) {
      throw new InvalidDiscountError("Buy quantity must be at least 1");
    }

    if (this.getQuantity < 1) {
      throw new InvalidDiscountError("Get quantity must be at least 1");
    }

    if (this.maxUses !== undefined && this.maxUses < 1) {
      throw new InvalidDiscountError("Max uses must be at least 1");
    }

    if (this.startsAt && this.endsAt && this.endsAt <= this.startsAt) {
      throw new InvalidDiscountError("End date must be after start date");
    }
  }

  isFreeGift(): boolean {
    return this.discountValue.type === "PERCENTAGE" && this.discountValue.value === 100;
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
