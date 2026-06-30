import { DiscountStatus } from "../value-objects/DiscountStatus";
import { DiscountValue } from "../value-objects/DiscountValue";
import { InvalidDiscountError } from "../errors/DomainError";

export interface BundleProductItem {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface BundleDiscountProps {
  id: string;
  shop: string;
  title: string;
  status: DiscountStatus;
  discountValue: DiscountValue;
  requiredProducts: BundleProductItem[];
  shopifyDiscountId?: string;
  startsAt?: Date;
  endsAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Aggregate Root: Bundle Discount.
 * Customer gets a discount when they buy all required products together.
 */
export class BundleDiscount {
  public readonly id: string;
  public readonly shop: string;
  public title: string;
  public status: DiscountStatus;
  public discountValue: DiscountValue;
  public requiredProducts: BundleProductItem[];
  public shopifyDiscountId?: string;
  public startsAt?: Date;
  public endsAt?: Date;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(props: BundleDiscountProps) {
    this.id = props.id;
    this.shop = props.shop;
    this.title = props.title;
    this.status = props.status;
    this.discountValue = props.discountValue;
    this.requiredProducts = props.requiredProducts;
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

    if (this.requiredProducts.length < 2) {
      throw new InvalidDiscountError(
        "Bundle must contain at least 2 products",
      );
    }

    if (this.startsAt && this.endsAt && this.endsAt <= this.startsAt) {
      throw new InvalidDiscountError("End date must be after start date");
    }
  }

  /**
   * Check if a cart contains all required products with sufficient quantities.
   */
  isBundleComplete(
    cartItems: Array<{ productId: string; variantId?: string; quantity: number }>,
  ): boolean {
    return this.requiredProducts.every((required) => {
      const cartItem = cartItems.find((item) => {
        if (required.variantId) {
          return item.variantId === required.variantId;
        }
        return item.productId === required.productId;
      });
      return cartItem && cartItem.quantity >= required.quantity;
    });
  }

  addProduct(product: BundleProductItem): void {
    this.requiredProducts.push(product);
    this.updatedAt = new Date();
  }

  removeProduct(productItemId: string): void {
    this.requiredProducts = this.requiredProducts.filter(
      (p) => p.id !== productItemId,
    );
    this.updatedAt = new Date();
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
