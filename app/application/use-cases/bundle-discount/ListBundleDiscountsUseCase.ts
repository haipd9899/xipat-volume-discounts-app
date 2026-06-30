import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { BundleDiscountDTO } from "../../dtos/BundleDiscountDTO";
import { BundleDiscountMapper } from "../../mappers/BundleDiscountMapper";

export class ListBundleDiscountsUseCase {
  constructor(private readonly repository: IBundleDiscountRepository) {}

  async execute(shop: string): Promise<BundleDiscountDTO[]> {
    const entities = await this.repository.findByShop(shop);
    return entities.map(BundleDiscountMapper.toDTO);
  }
}
