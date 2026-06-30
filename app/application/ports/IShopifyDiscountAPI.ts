export interface CreateDiscountInput {
  title: string;
  functionId?: string; // unused — resolved from SHOPIFY_DISCOUNT_FUNCTION_ID env var
  startsAt?: string;
  endsAt?: string;
  metafieldConfig: string; // JSON string of discount configuration
}

export interface UpdateDiscountInput {
  discountId: string;
  title?: string;
  startsAt?: string;
  endsAt?: string;
  metafieldConfig?: string;
}

export interface ShopifyDiscountResult {
  discountId: string;
  success: boolean;
  errors?: string[];
}

export interface IShopifyDiscountAPI {
  createAutomaticDiscount(
    input: CreateDiscountInput,
  ): Promise<ShopifyDiscountResult>;
  updateAutomaticDiscount(
    input: UpdateDiscountInput,
  ): Promise<ShopifyDiscountResult>;
  deleteAutomaticDiscount(discountId: string): Promise<ShopifyDiscountResult>;
}
