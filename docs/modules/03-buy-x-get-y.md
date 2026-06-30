# Module 3: Buy X Get Y (Mua X tặng Y)

> Khách mua X sản phẩm sẽ được Y sản phẩm miễn phí hoặc giảm giá.
> **Trạng thái:** ✅ Hoàn thành

---

## US-3.1: Tạo Buy X Get Y

**As a** merchant,
**I want to** tạo chương trình "Mua X tặng Y",
**So that** khuyến khích khách mua thêm sản phẩm.

**Acceptance Criteria:**
- [x] Nhập title
- [x] Phần "Buy": chọn sản phẩm/collection + số lượng cần mua
- [x] Phần "Get": chọn sản phẩm/collection + số lượng được tặng
- [x] Loại discount cho phần Get: FREE (100%) hoặc giảm %
- [x] Tuỳ chọn: giới hạn số lần apply mỗi đơn (maxUses)
- [x] Validate: buyQuantity >= 1, getQuantity >= 1
- [x] Save → DB + sync Shopify Function

---

## US-3.2: Xem danh sách Buy X Get Y

**Acceptance Criteria:**
- [x] Bảng: Title, Status, Buy summary, Get summary, Ngày tạo
- [x] Click để edit
- [x] Empty state

---

## US-3.3: Chỉnh sửa Buy X Get Y

**Acceptance Criteria:**
- [x] Load đầy đủ data
- [x] Thay đổi sản phẩm Buy và Get
- [x] Thay đổi số lượng, loại discount
- [x] Save → sync

---

## US-3.4: Xoá Buy X Get Y

**Acceptance Criteria:**
- [x] Modal xác nhận
- [x] Xoá DB + sync
- [x] Redirect + thông báo

---

## US-3.5: Shopify Function — Tự động tặng sản phẩm Get

**Acceptance Criteria:**
- [x] Khi giỏ có đủ số lượng sản phẩm Buy → sản phẩm Get được giảm giá/miễn phí
- [x] FREE = 100% off
- [x] Giới hạn maxUses per order nếu merchant đã set
- [x] Hiển thị tên promotion ở checkout
