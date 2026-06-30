import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { BuyXGetYDTO } from "../../dtos/BuyXGetYDTO";
import { BuyXGetYMapper } from "../../mappers/BuyXGetYMapper";

export class GetBuyXGetYUseCase {
  constructor(private readonly repository: IBuyXGetYRepository) {}

  async execute(id: string): Promise<BuyXGetYDTO | null> {
    const entity = await this.repository.findById(id);
    if (!entity) return null;
    return BuyXGetYMapper.toDTO(entity);
  }
}
