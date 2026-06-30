import { BundleDiscount } from "../entities/BundleDiscount";

export interface IBundleDiscountRepository {
  save(entity: BundleDiscount): Promise<BundleDiscount>;
  findById(id: string): Promise<BundleDiscount | null>;
  findByShop(shop: string): Promise<BundleDiscount[]>;
  delete(id: string): Promise<void>;
  countByShop(shop: string): Promise<number>;
}
