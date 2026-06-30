# Test Cases — Module 3: Buy X Get Y

---

## Unit Tests (Domain Layer)

### TC-3.01 — buyQuantity = 0 → lỗi
```
Input:  buyQuantity=0
Expect: throw InvalidDiscountError("Buy quantity must be at least 1")
```

### TC-3.02 — getQuantity = 0 → lỗi
```
Input:  getQuantity=0
Expect: throw InvalidDiscountError("Get quantity must be at least 1")
```

### TC-3.03 — FREE discount = 100%
```
Input:  discountType=FREE
Expect: entity.discountValue.value = 100
```

---

## Manual Tests (Dev Store)

### TC-3.04 — Tạo "Mua 2 tặng 1 miễn phí"
```
Steps:
  1. Vào Buy X Get Y → New
  2. Buy: Product A, quantity=2
  3. Get: Product B, quantity=1, FREE
  4. Save

Expect:
  - DB có record
  - metafield.bxgy[0].buyQuantity=2, getQuantity=1, discountType=FREE
```

### TC-3.05 — Checkout đủ điều kiện Buy → Get miễn phí
```
Steps:
  1. Thêm Product A qty=2 + Product B qty=1 vào giỏ
  2. Vào checkout

Expect:
  - Product B được giảm 100% (FREE)
  - Tên discount hiển thị title của rule
```

### TC-3.06 — Chưa đủ Buy qty → không apply
```
Steps:
  1. Thêm Product A qty=1 (cần 2) + Product B qty=1
  2. Checkout

Expect: không có discount
```

### TC-3.07 — maxUses per order
```
Setup:  Buy 2 Get 1, maxUses=1
Steps:
  1. Thêm Product A qty=4 (đủ 2 lần) + Product B qty=2

Expect:
  - Chỉ 1 Product B được FREE (maxUses=1)
  - Product B thứ 2 tính giá bình thường
```

### TC-3.08 — Shopify Function test input
```
Input:
  cart.lines = [Product_A qty=2, Product_B qty=1]
  metafield.bxgy = [{ buyType:PRODUCTS, buyProductIds:[A],
    buyQuantity:2, getType:PRODUCTS, getProductIds:[B],
    getQuantity:1, discountType:FREE, discountValue:100 }]

Expect:
  operations[0].candidates[0].targets[0].cartLine.id = Product_B line id
  value.percentage.value = "100"
```
