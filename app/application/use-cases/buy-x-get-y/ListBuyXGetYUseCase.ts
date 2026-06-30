import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { BuyXGetYDTO } from "../../dtos/BuyXGetYDTO";
import { BuyXGetYMapper } from "../../mappers/BuyXGetYMapper";

export class ListBuyXGetYUseCase {
  constructor(private readonly repository: IBuyXGetYRepository) {}

  async execute(shop: string): Promise<BuyXGetYDTO[]> {
    const entities = await this.repository.findByShop(shop);
    return entities.map(BuyXGetYMapper.toDTO);
  }
}
