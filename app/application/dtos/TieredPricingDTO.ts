export interface TierDTO {
  id: string;
  minQuantity: number;
  maxQuantity?: number;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  sortOrder: number;
}

export interface TieredPricingDTO {
  id: string;
  shop: string;
  title: string;
  status: string;
  appliesTo: "PRODUCTS" | "COLLECTIONS" | "ALL";
  productIds: string[];
  collectionIds: string[];
  tiers: TierDTO[];
  shopifyDiscountId?: string;
  startsAt?: string;
  endsAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTieredPricingRequest {
  title: string;
  appliesTo: "PRODUCTS" | "COLLECTIONS" | "ALL";
  productIds?: string[];
  collectionIds?: string[];
  tiers: Omit<TierDTO, "id">[];
  startsAt?: string;
  endsAt?: string;
}

export interface UpdateTieredPricingRequest {
  id: string;
  title?: string;
  appliesTo?: "PRODUCTS" | "COLLECTIONS" | "ALL";
  productIds?: string[];
  collectionIds?: string[];
  tiers?: Omit<TierDTO, "id">[];
  status?: string;
  startsAt?: string;
  endsAt?: string;
}
