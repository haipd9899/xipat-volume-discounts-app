# Test Cases — Module 2: Bundle Discount

---

## Unit Tests (Domain Layer)

### TC-2.01 — Bundle < 2 sản phẩm → lỗi
```
Input:  products=[{ productId: "gid://...", quantity: 1 }]
Expect: throw InvalidDiscountError("at least 2 products")
```

### TC-2.02 — Bundle hợp lệ
```
Input:  title="Summer Bundle", 2 products, 15% off
Expect: entity.requiredProducts.length = 2, status = ACTIVE
```

---

## Manual Tests (Dev Store)

### TC-2.03 — Tạo bundle 2 sản phẩm
```
Steps:
  1. Vào Bundle → New
  2. Chọn 2 sản phẩm, qty=1 mỗi cái, 15% off
  3. Save

Expect:
  - DB có record, status=ACTIVE
  - metafield.bundle[0].products có 2 phần tử
```

### TC-2.04 — Checkout đủ bundle → discount apply
```
Steps:
  1. Thêm cả 2 sản phẩm vào giỏ (đủ qty)
  2. Vào checkout

Expect:
  - Discount "-15%" hiển thị
  - Tên = title của bundle rule
```

### TC-2.05 — Thiếu 1 sản phẩm → không apply
```
Steps:
  1. Chỉ thêm 1 trong 2 sản phẩm vào giỏ
  2. Vào checkout

Expect:
  - Không có discount line
```

### TC-2.06 — Shopify Function test input (đủ bundle)
```
Input:
  cart.lines = [product_A qty=1, product_B qty=1]
  metafield.bundle = [{ products: [A qty=1, B qty=1], 15% }]

Expect: operations có candidates, value.percentage.value = "15"
```

### TC-2.07 — Shopify Function test input (thiếu sản phẩm)
```
Input:
  cart.lines = [chỉ product_A qty=1]
  metafield.bundle = [{ products: [A qty=1, B qty=1], 15% }]

Expect: operations = []
```
