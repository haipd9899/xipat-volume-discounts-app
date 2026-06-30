---
paths:
  - "app/infrastructure/**/*.ts"
---

# Infrastructure Layer Rules

## Dependency Rules
- Implements interfaces from `app/domain/repository-interfaces/` and `app/application/ports/`
- May import from `app/domain/` and external packages (Prisma, Shopify SDK)
- Must NOT import from `app/application/use-cases/` or `app/routes/`

## Repository Pattern
```typescript
export class Prisma{Entity}Repository implements I{Entity}Repository {
  constructor(private readonly db: PrismaClient) {}

  async save(entity: {Entity}): Promise<{Entity}> {
    // Check if exists → update or create
    // Use Prisma mapper for conversion
  }

  async findById(id: string): Promise<{Entity} | null> {
    // Query with includes → map to domain entity
  }

  async findByShop(shop: string): Promise<{Entity}[]> {
    // ALWAYS filter by shop for data isolation
  }
}
```

## Prisma Mapper Pattern
- `toDomain(prismaModel)`: Convert Prisma model → Domain entity
- `toPrismaCreate(entity)`: Convert Domain entity → Prisma create data
- Handle JSON serialization for array fields (productIds, collectionIds)
- Handle null ↔ undefined conversions

## Security Rules
- ALWAYS filter by `shop` in queries (prevent cross-store access)
- NEVER expose raw Prisma models outside infrastructure layer
- ALWAYS use parameterized queries (Prisma handles this)
