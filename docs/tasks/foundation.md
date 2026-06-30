# Tasks — Foundation (Chạy trước tất cả modules)

> Setup nền tảng dùng chung. Chỉ làm 1 lần.

---

## Task F.1 — Project scaffold
- [ ] Shopify Remix app init (`shopify app create`)
- [ ] TypeScript strict mode config
- [ ] Path aliases (`@domain`, `@application`, `@infrastructure`, `@presentation`)
- [ ] Vite config

## Task F.2 — Clean Architecture folders
```
app/
├── domain/
│   ├── entities/
│   ├── value-objects/
│   ├── repository-interfaces/
│   └── errors/
├── application/
│   ├── use-cases/
│   ├── dtos/
│   ├── mappers/
│   └── ports/
├── infrastructure/
│   ├── database/
│   │   ├── repositories/
│   │   └── mappers/
│   ├── shopify/
│   └── di/
└── presentation/
    └── components/
```

## Task F.3 — Prisma schema + migration
- [ ] `AppSettings` model (shop, shopifyDiscountId)
- [ ] Models cho từng module (TieredPricing, BundleDiscount, BuyXGetY)
- [ ] `npx prisma migrate dev`
- [ ] `npx prisma generate`

## Task F.4 — DI Container
- [ ] `container.server.ts` — factory function
- [ ] Wire tất cả repositories + use cases
- [ ] `DiscountSyncService` shared giữa 3 modules

## Task F.5 — Shopify app config
- [ ] `shopify.server.ts`
- [ ] `shopify.extension.toml` cho Shopify Function
- [ ] `.env` với `SHOPIFY_DISCOUNT_FUNCTION_HANDLE`
