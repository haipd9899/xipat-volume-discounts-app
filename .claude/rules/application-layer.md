---
paths:
  - "app/application/**/*.ts"
---

# Application Layer Rules

## Dependency Rules
- May import from `app/domain/` (entities, value objects, interfaces)
- May import from `app/application/` (other DTOs, mappers, ports)
- Must NOT import from `app/infrastructure/` or `app/presentation/` or `app/routes/`

## Use Case Pattern
```typescript
export class {Action}{Entity}UseCase {
  constructor(
    private readonly repository: I{Entity}Repository,  // domain interface
    private readonly shopifyAPI: IShopifyDiscountAPI,   // port interface
  ) {}

  async execute(input: {Action}{Entity}Request): Promise<{Entity}DTO> {
    // 1. Create/load domain entity
    // 2. Validate domain rules
    // 3. Persist via repository
    // 4. Sync to Shopify via port
    // 5. Return DTO
  }
}
```

## DTO Rules
- Plain data objects (no methods, no validation)
- Use primitive types (string, number, boolean) + arrays
- Dates as ISO strings in DTOs
- Separate Request DTOs from Response DTOs

## Mapper Rules
- Static methods: `toDTO(entity)` and `toDomain(dto)`
- Handle null/undefined conversions
- No side effects
