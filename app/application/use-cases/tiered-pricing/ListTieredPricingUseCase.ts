import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { TieredPricingDTO } from "../../dtos/TieredPricingDTO";
import { TieredPricingMapper } from "../../mappers/TieredPricingMapper";

export class ListTieredPricingUseCase {
  constructor(private readonly repository: ITieredPricingRepository) {}

  async execute(shop: string): Promise<TieredPricingDTO[]> {
    const entities = await this.repository.findByShop(shop);
    return entities.map(TieredPricingMapper.toDTO);
  }
}
