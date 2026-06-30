# Tasks — Module 1: Tiered Pricing

> Feed file này cho AI khi implement. Thực hiện theo thứ tự bottom-up.

---

## Task 1.1 — Domain Layer
**Mục tiêu:** Entity + Value Objects thuần TypeScript, ZERO external deps

- [ ] `TieredPricing` entity (`app/domain/entities/TieredPricing.ts`)
- [ ] `DiscountRule` entity (1 tier)
- [ ] `DiscountValue` value object (type + value)
- [ ] `QuantityRange` value object (min, max)
- [ ] `ProductSelection` value object (ALL / PRODUCTS / COLLECTIONS)
- [ ] `DiscountStatus` value object (DRAFT / ACTIVE / SCHEDULED / EXPIRED)
- [ ] `ITieredPricingRepository` interface
- [ ] `DomainError`, `InvalidDiscountError`, `OverlappingTiersError`

**Prompt gợi ý:**
> "Implement Task 1.1. Tạo TieredPricing entity với DiscountRule, DiscountValue, QuantityRange, ProductSelection, DiscountStatus. Domain layer — ZERO Prisma/Shopify imports."

---

## Task 1.2 — Application Layer
**Mục tiêu:** DTOs + 5 Use Cases

- [ ] `TieredPricingDTO`, `CreateTieredPricingRequest`, `UpdateTieredPricingRequest`
- [ ] `TieredPricingMapper.toDTO()`
- [ ] `CreateTieredPricingUseCase` (validate → build entity → save → sync)
- [ ] `UpdateTieredPricingUseCase`
- [ ] `DeleteTieredPricingUseCase`
- [ ] `GetTieredPricingUseCase`
- [ ] `ListTieredPricingUseCase`
- [ ] `IDiscountSyncPort` interface

**Prompt gợi ý:**
> "Implement Task 1.2. 5 use cases cho TieredPricing. Pattern: validate → repository.save() → discountSync.syncAllRules(shop) → return DTO. Không import Prisma."

---

## Task 1.3 — Infrastructure Layer
**Mục tiêu:** Prisma Repository + Mapper + DiscountSyncService

- [ ] Prisma schema: `TieredPricing`, `Tier` models
- [ ] `PrismaTieredPricingMapper.toDomain()` + `.toPrismaCreate()`
- [ ] `PrismaTieredPricingRepository` implements `ITieredPricingRepository`
- [ ] `DiscountSyncService` implements `IDiscountSyncPort`
  - `ensureDiscountNode(shop)` — tạo/tìm 1 node per shop
  - `syncAllRules(shop)` — build combined metafield, push qua `metafieldsSet`

**Prompt gợi ý:**
> "Implement Task 1.3. PrismaTieredPricingRepository filter by shop. DiscountSyncService dùng metafieldsSet mutation, không dùng discountAutomaticAppUpdate."

---

## Task 1.4 — Presentation Layer
**Mục tiêu:** UI Components + Remix Routes

- [ ] `TierRowEditor` component (add/edit/remove tiers)
- [ ] `ProductSelectionCard` component (ALL / PRODUCTS / COLLECTIONS picker)
- [ ] Route: `app.tiered-pricing._index.tsx` (list)
- [ ] Route: `app.tiered-pricing.new.tsx` (create form)
- [ ] Route: `app.tiered-pricing.$id.tsx` (edit + delete)
- [ ] DI Container: wire TieredPricing use cases

**Prompt gợi ý:**
> "Implement Task 1.4. Routes thin: max 20 lines loader/action. authenticate → createContainer → useCase. UI dùng Shopify Polaris."

---

## Task 1.5 — Shopify Function
**Mục tiêu:** Cart discount logic đọc metafield, apply đúng tier

- [ ] `cart_lines_discounts_generate_run.ts` — `applyTieredRules()`
- [ ] Đọc `config.tiered[]` từ metafield
- [ ] Tính tổng qty eligible lines
- [ ] Find highest matching tier
- [ ] Return `productDiscountsAdd` candidates

---

## Task 1.6 — Verify & Test
- [ ] `npm run typecheck` — clean
- [ ] Tạo rule trên dev store → check DB có record
- [ ] Check Shopify admin có discount node + metafield
- [ ] Test checkout: mua đúng qty → verify discount apply
- [ ] Chạy unit tests: `npm run test`
