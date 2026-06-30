import type { PrismaClient } from "@prisma/client";
import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { PrismaBuyXGetYMapper } from "../mappers/PrismaBuyXGetYMapper";

export class PrismaBuyXGetYRepository implements IBuyXGetYRepository {
  constructor(
    private readonly db: PrismaClient,
    private readonly shop: string,
  ) {}

  async save(entity: BuyXGetY): Promise<BuyXGetY> {
    const data = PrismaBuyXGetYMapper.toPrismaCreate(entity);
    const existing = await this.db.buyXGetY.findFirst({
      where: { id: entity.id, shop: this.shop },
    });

    if (existing) {
      const updated = await this.db.buyXGetY.update({
        where: { id: entity.id },
        data,
      });
      return PrismaBuyXGetYMapper.toDomain(updated);
    }

    const created = await this.db.buyXGetY.create({ data });
    return PrismaBuyXGetYMapper.toDomain(created);
  }

  async findById(id: string): Promise<BuyXGetY | null> {
    const record = await this.db.buyXGetY.findFirst({
      where: { id, shop: this.shop },
    });
    if (!record) return null;
    return PrismaBuyXGetYMapper.toDomain(record);
  }

  async findByShop(shop: string): Promise<BuyXGetY[]> {
    const records = await this.db.buyXGetY.findMany({
      where: { shop },
      orderBy: { createdAt: "desc" },
    });
    return records.map(PrismaBuyXGetYMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    const record = await this.db.buyXGetY.findFirst({
      where: { id, shop: this.shop },
    });
    if (!record) return;
    await this.db.buyXGetY.delete({ where: { id } });
  }

  async countByShop(shop: string): Promise<number> {
    return this.db.buyXGetY.count({
      where: { shop, status: "ACTIVE" },
    });
  }
}
