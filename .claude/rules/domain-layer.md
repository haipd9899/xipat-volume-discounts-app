---
paths:
  - "app/domain/**/*.ts"
---

# Domain Layer Rules

## ABSOLUTE RULES (violation = build failure)
1. **ZERO external imports**: No `@prisma/*`, `@shopify/*`, `@remix-run/*`, `react`, or any npm package
2. **Only import from within `app/domain/`**
3. **No side effects**: No console.log, no network calls, no file system access

## Design Rules
- Entities must have a `validate()` method that throws `DomainError` subclasses
- Value Objects must be immutable (all properties `readonly`)
- Repository interfaces define: `save`, `findById`, `findByShop`, `delete`, `countByShop`
- Domain services contain logic that spans multiple entities
- Errors must extend `DomainError` from `app/domain/errors/DomainError.ts`

## Naming
- Entities: PascalCase, singular (`TieredPricing`, not `TieredPricings`)
- Value Objects: PascalCase, descriptive (`DiscountValue`, `QuantityRange`)
- Interfaces: `I` prefix (`ITieredPricingRepository`)
- Props interfaces: `{EntityName}Props`
