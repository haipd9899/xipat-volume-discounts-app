# Volume Discounts App - Project Rules

## Project Overview
Shopify Volume Discounts App built with Remix + Clean Architecture.
Supports: Tiered Pricing, Bundle Discount, Buy X Get Y, Scheduling, Multi-language storefront widget.

## Architecture Rules

### Clean Architecture Layers (Dependencies flow inward ONLY)
```
Presentation (routes, Polaris UI) → Application (use cases, DTOs) → Domain (entities, value objects) ← Infrastructure (Prisma, Shopify API)
```

- **Domain** (`app/domain/`): ZERO external dependencies. Pure TypeScript only. No imports from Prisma, Shopify, Remix.
- **Application** (`app/application/`): Depends only on Domain. Contains use cases, DTOs, mappers, port interfaces.
- **Infrastructure** (`app/infrastructure/`): Implements Domain interfaces. Contains Prisma repos, Shopify API clients.
- **Presentation** (`app/presentation/` + `app/routes/`): UI components + thin Remix routes.

### Route Rules
- Routes MUST be thin (max 20 lines per loader/action)
- Routes authenticate → create DI container → call use case → return response
- NO business logic in routes
- Pattern: `const { admin, session } = await authenticate.admin(request);`

### DI Container
- Located at `app/infrastructure/di/container.server.ts`
- Simple factory function, no DI framework
- Takes `admin` context + `shop` string, returns wired use cases

### Naming Conventions
- Entities: PascalCase (`TieredPricing`, `BundleDiscount`)
- Value Objects: PascalCase (`DiscountValue`, `QuantityRange`)
- Repository Interfaces: `I` prefix (`ITieredPricingRepository`)
- Use Cases: `{Action}{Entity}UseCase` (`CreateTieredPricingUseCase`)
- DTOs: `{Entity}DTO`, `{Action}{Entity}Request`
- Prisma Mappers: `Prisma{Entity}Mapper`

## Build & Dev Commands
```bash
npm run dev          # Start dev server (shopify app dev)
npm run build        # Build for production
npm run typecheck    # TypeScript type checking
npm run lint         # ESLint
npm run setup        # Prisma generate + migrate deploy
```

## Tech Stack
- **Framework**: Remix v2 + Vite
- **UI**: Shopify Polaris v13
- **Database**: Prisma + SQLite (dev) / PostgreSQL (prod)
- **Auth**: @shopify/shopify-app-remix (OAuth handled automatically)
- **Discount Engine**: Shopify Functions (JavaScript)
- **Storefront**: Theme App Extension (Liquid + JS)
- **Language**: TypeScript (strict mode)

## Code Style
- TypeScript strict mode, no `any`
- Prefer `type` over `interface` for DTOs, `interface` for contracts
- Use `readonly` for entity properties that shouldn't change after creation
- Domain errors extend `DomainError` base class
- Always validate at domain boundary, trust internal code

## Testing Strategy
- Domain layer: pure unit tests, no mocks needed
- Application layer: unit tests with mocked repositories and ports
- Infrastructure: integration tests against test SQLite DB
- E2E: manual testing via `shopify app dev` + development store

## Key Files
- `app/infrastructure/di/container.server.ts` - DI wiring
- `app/shopify.server.ts` - Shopify app config
- `app/db.server.ts` - Prisma client singleton
- `prisma/schema.prisma` - Database schema
- `PRODUCT_PLAN.md` - Full product plan with user stories

@PRODUCT_PLAN.md
