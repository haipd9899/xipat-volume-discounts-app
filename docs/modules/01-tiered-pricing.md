# Module 1: Tiered Pricing (Giảm giá theo số lượng)

> Cho phép merchant tạo bảng giá giảm dần theo số lượng mua.
> **Trạng thái:** ✅ Hoàn thành

---

## US-1.1: Tạo Tiered Pricing

**As a** merchant,
**I want to** tạo chương trình giảm giá theo số lượng,
**So that** khách hàng được khuyến khích mua số lượng lớn hơn.

**Acceptance Criteria:**
- [x] Nhập title cho discount
- [x] Chọn sản phẩm áp dụng: tất cả / sản phẩm cụ thể / collection
- [x] Thêm nhiều tier: minQuantity, maxQuantity (tuỳ chọn), discountType (% hoặc fixed), discountValue
- [x] Validate: các tier không được overlap nhau
- [x] Validate: % từ 0–100, fixed amount >= 0
- [x] Save → lưu DB, sync lên Shopify Function (metafield)
- [x] Hiển thị thông báo thành công/lỗi

---

## US-1.2: Xem danh sách Tiered Pricing

**Acceptance Criteria:**
- [x] Bảng hiển thị: Title, Status badge, Số tier, Ngày tạo
- [x] Click vào row để xem/chỉnh sửa
- [x] Empty state khi chưa có discount

---

## US-1.3: Chỉnh sửa Tiered Pricing

**Acceptance Criteria:**
- [x] Load đầy đủ data hiện tại vào form
- [x] Thêm/sửa/xoá từng tier
- [x] Thay đổi sản phẩm áp dụng
- [x] Save → DB + sync Shopify Function

---

## US-1.4: Xoá Tiered Pricing

**Acceptance Criteria:**
- [x] Modal xác nhận trước khi xoá
- [x] Xoá khỏi DB, sync lại Shopify Function
- [x] Redirect về danh sách sau khi xoá

---

## US-1.5: Shopify Function — Tự động apply discount

**Acceptance Criteria:**
- [x] Khi số lượng sản phẩm trong giỏ nằm trong tier → giảm giá áp dụng tự động
- [x] Đúng tier được chọn (highest matching tier)
- [x] Chỉ áp dụng cho sản phẩm được chọn (PRODUCTS/COLLECTIONS/ALL)
- [x] Hiển thị tên discount (rule title) ở checkout
