export interface BundleProductDTO {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface BundleDiscountDTO {
  id: string;
  shop: string;
  title: string;
  status: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  products: BundleProductDTO[];
  shopifyDiscountId?: string;
  startsAt?: string;
  endsAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBundleDiscountRequest {
  title: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  products: Omit<BundleProductDTO, "id">[];
  startsAt?: string;
  endsAt?: string;
}

export interface UpdateBundleDiscountRequest {
  id: string;
  title?: string;
  discountType?: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue?: number;
  products?: Omit<BundleProductDTO, "id">[];
  status?: string;
  startsAt?: string;
  endsAt?: string;
}
