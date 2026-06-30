# Test Cases — Module 1: Tiered Pricing

---

## Unit Tests (Domain Layer)

### TC-1.01 — Tạo entity hợp lệ
```
Input:  title="10% off 5+", tiers=[{min:5, max:9, %:10}, {min:10, %:20}]
Expect: entity.status = ACTIVE, entity.tiers.length = 2
```

### TC-1.02 — Title rỗng → lỗi
```
Input:  title="   "
Expect: throw InvalidDiscountError
```

### TC-1.03 — Tier overlap → lỗi
```
Input:  tiers=[{min:1, max:10, %:10}, {min:8, max:20, %:20}]
Expect: throw OverlappingTiersError
```

### TC-1.04 — Discount % > 100 → lỗi
```
Input:  discountType=PERCENTAGE, discountValue=150
Expect: throw InvalidDiscountError
```

### TC-1.05 — Fixed amount âm → lỗi
```
Input:  discountType=FIXED_AMOUNT, discountValue=-5
Expect: throw InvalidDiscountError
```

---

## Integration Tests (Use Case)

### TC-1.06 — Create use case gọi sync
```
Input:  valid CreateTieredPricingRequest
Expect: repo.save called 1 time
        sync.syncAllRules called with shop
        return DTO với status=ACTIVE
```

### TC-1.07 — Delete use case không fail nếu sync lỗi
```
Setup:  sync.syncAllRules throws Error
Input:  delete(id, shop)
Expect: repo.delete called (không throw ra ngoài)
```

---

## Manual Tests (Dev Store)

### TC-1.08 — Tạo rule và verify trên store
```
Steps:
  1. Vào app → Tiered Pricing → New
  2. Title: "Test 20% off 2+"
  3. Applies to: ALL products
  4. Thêm tier: minQty=1, maxQty=10, 20% off
  5. Save

Expect:
  - DB có record với status=ACTIVE
  - Shopify admin: discount node có metafield volume-discounts.config
  - metafield value chứa tiered array không rỗng
```

### TC-1.09 — Checkout với đúng qty → discount apply
```
Setup:  Rule "20% off" với minQty=1, maxQty=10
Steps:
  1. Thêm sản phẩm áp dụng vào giỏ, quantity=2
  2. Vào checkout

Expect:
  - Discount line hiển thị "-20%"
  - Tên discount = title của rule ("Test 20% off 2+")
```

### TC-1.10 — Shopify Function test input
```
Input (graphql test):
{
  "cart": { "lines": [{ "id": "gid://...", "quantity": 2,
    "merchandise": { "__typename": "ProductVariant",
      "product": { "id": "gid://shopify/Product/XXX", "isGiftCard": false }}}]},
  "discount": { "metafield": { "value": "{\"tiered\":[{\"id\":\"...\",
    \"title\":\"Test\",\"appliesTo\":\"ALL\",\"productIds\":[],
    \"tiers\":[{\"minQuantity\":1,\"maxQuantity\":10,
    \"discountType\":\"PERCENTAGE\",\"discountValue\":20}]}],
    \"bundle\":[],\"bxgy\":[]}" }}
}

Expect:
  operations[0].productDiscountsAdd.candidates[0].value.percentage.value = "20"
  candidates[0].message = "Test"
```

### TC-1.11 — Xoá rule → không còn trong metafield
```
Steps:
  1. Xoá rule vừa tạo
  2. Check metafield trên Shopify

Expect:
  - metafield.tiered = [] (rỗng)
  - DB không còn record
```

### TC-1.12 — Edit rule → metafield cập nhật
```
Steps:
  1. Edit rule: đổi discount từ 20% thành 30%
  2. Save

Expect:
  - metafield.tiered[0].tiers[0].discountValue = 30
  - Checkout verify: giảm 30% thay vì 20%
```
