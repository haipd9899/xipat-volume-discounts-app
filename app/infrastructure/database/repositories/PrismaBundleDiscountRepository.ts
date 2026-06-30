import type { PrismaClient } from "@prisma/client";
import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { PrismaBundleDiscountMapper } from "../mappers/PrismaBundleDiscountMapper";

export class PrismaBundleDiscountRepository implements IBundleDiscountRepository {
  constructor(
    private readonly db: PrismaClient,
    private readonly shop: string,
  ) {}

  async save(entity: BundleDiscount): Promise<BundleDiscount> {
    const existing = await this.db.bundleDiscount.findFirst({
      where: { id: entity.id, shop: this.shop },
    });

    if (existing) {
      await this.db.bundleProduct.deleteMany({ where: { bundleDiscountId: entity.id } });

      const updated = await this.db.bundleDiscount.update({
        where: { id: entity.id },
        data: {
          title: entity.title,
          status: entity.status.value,
          discountType: entity.discountValue.type,
          discountValue: entity.discountValue.value,
          shopifyDiscountId: entity.shopifyDiscountId ?? null,
          startsAt: entity.startsAt ?? null,
          endsAt: entity.endsAt ?? null,
          bundleProducts: {
            create: entity.requiredProducts.map((p) => ({
              id: p.id,
              productId: p.productId,
              variantId: p.variantId ?? null,
              quantity: p.quantity,
            })),
          },
        },
        include: { bundleProducts: true },
      });

      return PrismaBundleDiscountMapper.toDomain(updated);
    }

    const data = PrismaBundleDiscountMapper.toPrismaCreate(entity);
    const created = await this.db.bundleDiscount.create({
      data,
      include: { bundleProducts: true },
    });

    return PrismaBundleDiscountMapper.toDomain(created);
  }

  async findById(id: string): Promise<BundleDiscount | null> {
    const record = await this.db.bundleDiscount.findFirst({
      where: { id, shop: this.shop },
      include: { bundleProducts: true },
    });

    if (!record) return null;
    return PrismaBundleDiscountMapper.toDomain(record);
  }

  async findByShop(shop: string): Promise<BundleDiscount[]> {
    const records = await this.db.bundleDiscount.findMany({
      where: { shop },
      include: { bundleProducts: true },
      orderBy: { createdAt: "desc" },
    });

    return records.map(PrismaBundleDiscountMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    const record = await this.db.bundleDiscount.findFirst({
      where: { id, shop: this.shop },
    });
    if (!record) return;
    await this.db.bundleDiscount.delete({ where: { id } });
  }

  async countByShop(shop: string): Promise<number> {
    return this.db.bundleDiscount.count({
      where: { shop, status: "ACTIVE" },
    });
  }
}
