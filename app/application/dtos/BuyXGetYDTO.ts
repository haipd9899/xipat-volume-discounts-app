export interface BuyXGetYDTO {
  id: string;
  shop: string;
  title: string;
  status: string;
  buyType: "PRODUCTS" | "COLLECTIONS";
  buyProductIds: string[];
  buyCollectionIds: string[];
  buyQuantity: number;
  getType: "PRODUCTS" | "COLLECTIONS";
  getProductIds: string[];
  getCollectionIds: string[];
  getQuantity: number;
  discountType: "PERCENTAGE" | "FREE";
  discountValue: number;
  maxUses?: number;
  shopifyDiscountId?: string;
  startsAt?: string;
  endsAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBuyXGetYRequest {
  title: string;
  buyType: "PRODUCTS" | "COLLECTIONS";
  buyProductIds?: string[];
  buyCollectionIds?: string[];
  buyQuantity: number;
  getType: "PRODUCTS" | "COLLECTIONS";
  getProductIds?: string[];
  getCollectionIds?: string[];
  getQuantity: number;
  discountType: "PERCENTAGE" | "FREE";
  discountValue: number;
  maxUses?: number;
  startsAt?: string;
  endsAt?: string;
}

export interface UpdateBuyXGetYRequest {
  id: string;
  title?: string;
  buyType?: "PRODUCTS" | "COLLECTIONS";
  buyProductIds?: string[];
  buyCollectionIds?: string[];
  buyQuantity?: number;
  getType?: "PRODUCTS" | "COLLECTIONS";
  getProductIds?: string[];
  getCollectionIds?: string[];
  getQuantity?: number;
  discountType?: "PERCENTAGE" | "FREE";
  discountValue?: number;
  maxUses?: number;
  status?: string;
  startsAt?: string;
  endsAt?: string;
}
