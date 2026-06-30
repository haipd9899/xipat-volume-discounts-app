# Module 2: Bundle Discount (Giảm giá combo)

> Cho phép merchant tạo combo sản phẩm, khách mua đủ combo được giảm giá.
> **Trạng thái:** ✅ Hoàn thành

---

## US-2.1: Tạo Bundle Discount

**As a** merchant,
**I want to** tạo combo giảm giá khi khách mua nhiều sản phẩm cùng lúc,
**So that** tăng giá trị đơn hàng trung bình.

**Acceptance Criteria:**
- [x] Nhập title
- [x] Chọn ít nhất 2 sản phẩm (Product Picker)
- [x] Mỗi sản phẩm có thể set số lượng yêu cầu
- [x] Chọn loại giảm giá: % hoặc fixed amount
- [x] Validate: bundle phải có ít nhất 2 sản phẩm
- [x] Save → DB + sync Shopify Function

---

## US-2.2: Xem danh sách Bundle Discount

**Acceptance Criteria:**
- [x] Bảng: Title, Status, Số sản phẩm, Ngày tạo
- [x] Click để edit
- [x] Empty state

---

## US-2.3: Chỉnh sửa Bundle Discount

**Acceptance Criteria:**
- [x] Load data hiện tại (title sản phẩm hiển thị đúng, không phải GID)
- [x] Thêm/xoá sản phẩm khỏi bundle
- [x] Thay đổi số lượng yêu cầu từng sản phẩm
- [x] Save → DB + sync

---

## US-2.4: Xoá Bundle Discount

**Acceptance Criteria:**
- [x] Modal xác nhận
- [x] Xoá DB + sync Shopify Function
- [x] Redirect + thông báo

---

## US-2.5: Shopify Function — Tự động apply bundle

**Acceptance Criteria:**
- [x] Giảm giá chỉ apply khi giỏ có ĐỦ tất cả sản phẩm trong bundle với đúng số lượng
- [x] Nếu thiếu 1 sản phẩm → không apply
- [x] Hiển thị tên bundle ở checkout
