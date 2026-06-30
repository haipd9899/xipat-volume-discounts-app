import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { TieredPricingDTO } from "../../dtos/TieredPricingDTO";
import { TieredPricingMapper } from "../../mappers/TieredPricingMapper";

export class GetTieredPricingUseCase {
  constructor(private readonly repository: ITieredPricingRepository) {}

  async execute(id: string): Promise<TieredPricingDTO | null> {
    const entity = await this.repository.findById(id);
    if (!entity) return null;
    return TieredPricingMapper.toDTO(entity);
  }
}
