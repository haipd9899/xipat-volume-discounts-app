import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { BundleDiscountDTO } from "../../dtos/BundleDiscountDTO";
import { BundleDiscountMapper } from "../../mappers/BundleDiscountMapper";

export class GetBundleDiscountUseCase {
  constructor(private readonly repository: IBundleDiscountRepository) {}

  async execute(id: string): Promise<BundleDiscountDTO | null> {
    const entity = await this.repository.findById(id);
    if (!entity) return null;
    return BundleDiscountMapper.toDTO(entity);
  }
}
