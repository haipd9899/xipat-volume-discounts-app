import { BuyXGetY } from "../entities/BuyXGetY";

export interface IBuyXGetYRepository {
  save(entity: BuyXGetY): Promise<BuyXGetY>;
  findById(id: string): Promise<BuyXGetY | null>;
  findByShop(shop: string): Promise<BuyXGetY[]>;
  delete(id: string): Promise<void>;
  countByShop(shop: string): Promise<number>;
}
