import { TieredPricing } from "../entities/TieredPricing";

export interface ITieredPricingRepository {
  save(entity: TieredPricing): Promise<TieredPricing>;
  findById(id: string): Promise<TieredPricing | null>;
  findByShop(shop: string): Promise<TieredPricing[]>;
  delete(id: string): Promise<void>;
  countByShop(shop: string): Promise<number>;
}
