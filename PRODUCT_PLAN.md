# Volume Discounts App - Product Plan

## Context

Xây dựng Shopify Volume Discounts App sử dụng Remix + Clean Architecture. App phục vụ cả SMB lẫn Enterprise merchants, hỗ trợ 3 loại discount chính (Tiered Pricing, Bundle, Buy X Get Y) cùng các tính năng bổ sung: Scheduling và Multi-language storefront widget.

**Tech Stack**: Shopify Remix, Polaris, Prisma, Shopify Functions, Theme App Extension

---

# FEATURE 1: TIERED PRICING (Giảm giá theo số lượng)

> Cho phép merchant tạo bảng giá giảm dần theo số lượng mua, khuyến khích khách mua nhiều hơn.

## Epic 1.1: Quản lý Tiered Pricing (CRUD)

### US-1.1.1: Tạo Tiered Pricing mới
**As a** merchant,
**I want to** tạo một chương trình giảm giá theo số lượng,
**So that** khách hàng được khuyến khích mua số lượng lớn hơn.

**Acceptance Criteria:**
- [ ] Merchant nhập được title cho discount
- [ ] Merchant chọn được sản phẩm áp dụng theo 3 cách: chọn sản phẩm cụ thể, chọn collection, hoặc tất cả sản phẩm
- [ ] Merchant thêm được nhiều tier, mỗi tier gồm: số lượng tối thiểu, số lượng tối đa (tuỳ chọn), loại giảm giá (% hoặc số tiền cố định), giá trị giảm
- [ ] Hệ thống validate: các tier không được overlap nhau
- [ ] Hệ thống validate: discount value hợp lệ (% từ 0-100, fixed amount >= 0)
- [ ] Sau khi save, discount được lưu vào DB và tạo Shopify Automatic Discount tương ứng
- [ ] Hiển thị thông báo thành công/lỗi rõ ràng

### US-1.1.2: Xem danh sách Tiered Pricing
**As a** merchant,
**I want to** xem danh sách tất cả Tiered Pricing đã tạo,
**So that** tôi có cái nhìn tổng quan về các chương trình đang chạy.

**Acceptance Criteria:**
- [ ] Hiển thị danh sách dạng bảng với các cột: Title, Status, Số tier, Ngày tạo
- [ ] Có badge màu hiển thị status (Draft = xám, Active = xanh, Scheduled = vàng, Expired = đỏ)
- [ ] Có thể click vào row để xem/chỉnh sửa chi tiết
- [ ] Hỗ trợ sort theo ngày tạo, title
- [ ] Hiển thị empty state khi chưa có discount nào

### US-1.1.3: Chỉnh sửa Tiered Pricing
**As a** merchant,
**I want to** chỉnh sửa một Tiered Pricing đã tạo,
**So that** tôi có thể cập nhật tiers hoặc sản phẩm áp dụng.

**Acceptance Criteria:**
- [ ] Load đầy đủ data hiện tại vào form
- [ ] Merchant thêm/sửa/xoá từng tier
- [ ] Merchant thay đổi được sản phẩm áp dụng
- [ ] Validate lại toàn bộ trước khi save
- [ ] Sync cập nhật lên Shopify Automatic Discount
- [ ] Hiển thị dirty state (unsaved changes warning)

### US-1.1.4: Xoá Tiered Pricing
**As a** merchant,
**I want to** xoá một Tiered Pricing,
**So that** chương trình giảm giá ngừng hoạt động.

**Acceptance Criteria:**
- [ ] Hiển thị modal xác nhận trước khi xoá
- [ ] Xoá khỏi DB và xoá Shopify Automatic Discount tương ứng
- [ ] Redirect về danh sách sau khi xoá thành công
- [ ] Hiển thị thông báo thành công

### US-1.1.5: Kích hoạt / Vô hiệu hoá Tiered Pricing
**As a** merchant,
**I want to** bật/tắt nhanh một Tiered Pricing mà không cần xoá,
**So that** tôi có thể tạm ngưng hoặc khôi phục chương trình giảm giá.

**Acceptance Criteria:**
- [ ] Toggle trạng thái giữa Active và Draft
- [ ] Khi Active: Shopify Discount được enable
- [ ] Khi Draft: Shopify Discount được disable (hoặc xoá)
- [ ] Validate đầy đủ trước khi cho phép Active

---

## Epic 1.2: Logic tính giá Tiered Pricing (Shopify Function)

### US-1.2.1: Tự động áp dụng giảm giá tại checkout
**As a** customer,
**I want to** được tự động giảm giá khi mua đủ số lượng,
**So that** tôi không cần nhập mã giảm giá thủ công.

**Acceptance Criteria:**
- [ ] Khi số lượng sản phẩm trong giỏ nằm trong tier, giảm giá được áp dụng tự động
- [ ] Nếu thêm sản phẩm vượt lên tier cao hơn, giảm giá tự động cập nhật
- [ ] Nếu bớt sản phẩm xuống tier thấp hơn (hoặc dưới min), giảm giá tự động điều chỉnh
- [ ] Hiển thị tên discount rõ ràng ở trang checkout
- [ ] Chỉ áp dụng cho các sản phẩm được chọn (không ảnh hưởng sản phẩm khác)

---

# FEATURE 2: BUNDLE DISCOUNT (Giảm giá combo)

> Cho phép merchant tạo combo sản phẩm, khách mua đủ combo sẽ được giảm giá.

## Epic 2.1: Quản lý Bundle Discount (CRUD)

### US-2.1.1: Tạo Bundle Discount mới
**As a** merchant,
**I want to** tạo một combo giảm giá khi khách mua nhiều sản phẩm cùng lúc,
**So that** tôi tăng giá trị đơn hàng trung bình.

**Acceptance Criteria:**
- [ ] Merchant nhập được title
- [ ] Merchant chọn được ít nhất 2 sản phẩm cho bundle (dùng Shopify Product Picker)
- [ ] Mỗi sản phẩm trong bundle có thể set số lượng yêu cầu
- [ ] Merchant chọn loại giảm giá (% hoặc fixed amount) và giá trị
- [ ] Validate: bundle phải có ít nhất 2 sản phẩm
- [ ] Validate: không có sản phẩm trùng lặp
- [ ] Sau khi save, tạo Shopify Automatic Discount

### US-2.1.2: Xem danh sách Bundle Discount
**As a** merchant,
**I want to** xem tất cả Bundle Discount đã tạo,
**So that** tôi quản lý được các combo đang chạy.

**Acceptance Criteria:**
- [ ] Bảng hiển thị: Title, Status, Số sản phẩm trong bundle, Giảm giá, Ngày tạo
- [ ] Status badge tương tự Tiered Pricing
- [ ] Click vào row để edit
- [ ] Empty state khi chưa có bundle nào

### US-2.1.3: Chỉnh sửa Bundle Discount
**As a** merchant,
**I want to** chỉnh sửa bundle đã tạo,
**So that** tôi cập nhật được sản phẩm hoặc mức giảm giá.

**Acceptance Criteria:**
- [ ] Load đầy đủ data hiện tại
- [ ] Thêm/xoá sản phẩm khỏi bundle
- [ ] Thay đổi số lượng yêu cầu cho từng sản phẩm
- [ ] Thay đổi loại và giá trị giảm giá
- [ ] Sync lên Shopify sau khi save

### US-2.1.4: Xoá Bundle Discount
**As a** merchant,
**I want to** xoá một Bundle Discount,
**So that** combo ngừng hoạt động.

**Acceptance Criteria:**
- [ ] Modal xác nhận xoá
- [ ] Xoá DB + Shopify Discount
- [ ] Redirect + thông báo thành công

---

## Epic 2.2: Logic tính giá Bundle (Shopify Function)

### US-2.2.1: Tự động giảm giá khi mua đủ combo
**As a** customer,
**I want to** được giảm giá khi mua đủ tất cả sản phẩm trong combo,
**So that** tôi tiết kiệm khi mua bundle.

**Acceptance Criteria:**
- [ ] Giảm giá chỉ áp dụng khi giỏ hàng chứa TẤT CẢ sản phẩm trong bundle với đủ số lượng yêu cầu
- [ ] Nếu thiếu 1 sản phẩm bất kỳ, không áp dụng giảm giá
- [ ] Giảm giá áp dụng lên toàn bộ sản phẩm trong bundle
- [ ] Hiển thị tên bundle discount ở checkout

---

# FEATURE 3: BUY X GET Y (Mua X tặng Y)

> Khách mua X sản phẩm sẽ được Y sản phẩm miễn phí hoặc giảm giá.

## Epic 3.1: Quản lý Buy X Get Y (CRUD)

### US-3.1.1: Tạo Buy X Get Y mới
**As a** merchant,
**I want to** tạo chương trình "Mua X tặng Y",
**So that** tôi khuyến khích khách mua thêm sản phẩm.

**Acceptance Criteria:**
- [ ] Merchant nhập title
- [ ] **Phần "Buy" (điều kiện):** chọn sản phẩm/collection + số lượng cần mua
- [ ] **Phần "Get" (phần thưởng):** chọn sản phẩm/collection + số lượng được tặng
- [ ] Merchant chọn loại discount cho phần Get: miễn phí (FREE) hoặc giảm theo %
- [ ] Tuỳ chọn: giới hạn số lần áp dụng mỗi đơn hàng (max uses)
- [ ] Validate: buyQuantity >= 1, getQuantity >= 1
- [ ] Sau khi save, tạo Shopify Automatic Discount

### US-3.1.2: Xem danh sách Buy X Get Y
**As a** merchant,
**I want to** xem tất cả chương trình Buy X Get Y,
**So that** tôi quản lý được các khuyến mãi đang chạy.

**Acceptance Criteria:**
- [ ] Bảng: Title, Status, "Buy" summary, "Get" summary, Ngày tạo
- [ ] Status badge
- [ ] Click để edit
- [ ] Empty state

### US-3.1.3: Chỉnh sửa Buy X Get Y
**As a** merchant,
**I want to** chỉnh sửa chương trình Buy X Get Y,
**So that** tôi cập nhật điều kiện hoặc phần thưởng.

**Acceptance Criteria:**
- [ ] Load đầy đủ data
- [ ] Thay đổi sản phẩm/collection ở phần Buy và Get
- [ ] Thay đổi số lượng, loại discount
- [ ] Sync lên Shopify

### US-3.1.4: Xoá Buy X Get Y
**As a** merchant,
**I want to** xoá một chương trình Buy X Get Y.

**Acceptance Criteria:**
- [ ] Modal xác nhận
- [ ] Xoá DB + Shopify
- [ ] Redirect + thông báo

---

## Epic 3.2: Logic Buy X Get Y (Shopify Function)

### US-3.2.1: Tự động tặng/giảm giá sản phẩm "Get"
**As a** customer,
**I want to** được tặng hoặc giảm giá sản phẩm khi mua đủ điều kiện,
**So that** tôi nhận được khuyến mãi tự động.

**Acceptance Criteria:**
- [ ] Khi giỏ hàng có đủ số lượng sản phẩm "Buy", sản phẩm "Get" được giảm giá/miễn phí
- [ ] Nếu discount type = FREE, sản phẩm "Get" = $0
- [ ] Nếu discount type = PERCENTAGE, giảm theo % đã set
- [ ] Giới hạn max uses per order nếu merchant đã set
- [ ] Nếu bỏ sản phẩm "Buy" khỏi giỏ (dưới min), discount "Get" bị huỷ

---

# FEATURE 4: SCHEDULING (Lên lịch chạy discount)

> Cho phép merchant lên lịch chạy discount tự động theo thời gian.

## Epic 4.1: Quản lý thời gian discount

### US-4.1.1: Đặt ngày bắt đầu và kết thúc discount
**As a** merchant,
**I want to** đặt ngày giờ bắt đầu và kết thúc cho discount,
**So that** chương trình tự động chạy và tự động tắt theo lịch.

**Acceptance Criteria:**
- [ ] Date-time picker cho Start Date và End Date (cả ngày và giờ)
- [ ] End Date phải sau Start Date
- [ ] Nếu Start Date > hiện tại → status = SCHEDULED
- [ ] Nếu Start Date <= hiện tại và (không có End Date hoặc End Date > hiện tại) → status = ACTIVE
- [ ] Nếu End Date < hiện tại → status = EXPIRED
- [ ] Áp dụng cho cả 3 loại discount (Tiered Pricing, Bundle, Buy X Get Y)

### US-4.1.2: Tự động chuyển trạng thái theo lịch
**As a** merchant,
**I want to** discount tự động kích hoạt khi đến Start Date và tắt khi đến End Date,
**So that** tôi không cần thao tác thủ công.

**Acceptance Criteria:**
- [ ] Shopify Automatic Discount sử dụng `startsAt` và `endsAt` native → Shopify tự handle
- [ ] UI hiển thị countdown hoặc thông tin thời gian còn lại
- [ ] Discount đã expired không thể edit (chỉ duplicate hoặc xoá)

### US-4.1.3: Duplicate discount đã tạo
**As a** merchant,
**I want to** nhân bản một discount đã tạo (bao gồm cả expired),
**So that** tôi nhanh chóng tạo chương trình mới dựa trên cấu hình cũ.

**Acceptance Criteria:**
- [ ] Nút "Duplicate" trên trang edit
- [ ] Copy toàn bộ config (tiers/products/rules) sang discount mới
- [ ] Title mặc định = "[Original Title] - Copy"
- [ ] Status = DRAFT
- [ ] Xoá Start/End date (để merchant set lại)
- [ ] Redirect sang trang edit của discount mới

---

# FEATURE 5: STOREFRONT WIDGET (Theme App Extension)

> Hiển thị bảng giảm giá trực tiếp trên trang sản phẩm để khách hàng thấy trước khi thêm vào giỏ.

## Epic 5.1: App Block trên Product Page

### US-5.1.1: Hiển thị bảng tier trên trang sản phẩm
**As a** customer,
**I want to** thấy bảng giảm giá theo số lượng ngay trên trang sản phẩm,
**So that** tôi biết mua bao nhiêu để được giảm giá tốt nhất.

**Acceptance Criteria:**
- [ ] App Block hiển thị bảng tier với các cột: Số lượng, Giảm giá, Giá sau giảm
- [ ] Chỉ hiển thị khi sản phẩm có discount ACTIVE
- [ ] Bảng responsive trên mobile và desktop
- [ ] Highlight tier đang áp dụng dựa trên số lượng khách chọn

### US-5.1.2: Tự động highlight tier khi thay đổi số lượng
**As a** customer,
**I want to** thấy tier nào đang áp dụng khi tôi thay đổi số lượng,
**So that** tôi biết mình đang ở mức giảm giá nào.

**Acceptance Criteria:**
- [ ] Khi khách thay đổi quantity selector, tier tương ứng được highlight
- [ ] Hiển thị giá sau giảm real-time
- [ ] Hiển thị "Thêm X sản phẩm nữa để được giảm Y%" (upsell nudge)

### US-5.1.3: Hiển thị thông tin Bundle / Buy X Get Y
**As a** customer,
**I want to** thấy các chương trình Bundle hoặc Buy X Get Y liên quan đến sản phẩm,
**So that** tôi biết mua thêm gì để được khuyến mãi.

**Acceptance Criteria:**
- [ ] Nếu sản phẩm nằm trong bundle → hiển thị "Mua cùng [sản phẩm khác] để giảm X%"
- [ ] Nếu sản phẩm là phần "Buy" của BXGY → hiển thị "Mua X cái, nhận [sản phẩm Y] miễn phí"
- [ ] Link đến sản phẩm liên quan

## Epic 5.2: Tuỳ chỉnh giao diện widget

### US-5.2.1: Merchant tuỳ chỉnh màu sắc và style
**As a** merchant,
**I want to** tuỳ chỉnh màu sắc và style của widget cho phù hợp với theme,
**So that** widget hoà hợp với giao diện cửa hàng.

**Acceptance Criteria:**
- [ ] Block settings trong Theme Editor cho: màu nền, màu chữ, màu highlight, border radius
- [ ] Preview trực tiếp trong Theme Editor
- [ ] Mặc định sử dụng CSS variables của theme (tự động phù hợp)

### US-5.2.2: Merchant chọn vị trí hiển thị widget
**As a** merchant,
**I want to** đặt widget ở vị trí mong muốn trên trang sản phẩm,
**So that** tôi kiểm soát được layout cửa hàng.

**Acceptance Criteria:**
- [ ] Widget là App Block → merchant kéo thả trong Theme Editor
- [ ] Hoạt động với tất cả Online Store 2.0 themes
- [ ] Không ảnh hưởng đến performance trang (lazy load)

---

# FEATURE 6: MULTI-LANGUAGE STOREFRONT

> Hỗ trợ đa ngôn ngữ cho widget hiển thị trên storefront.

## Epic 6.1: Đa ngôn ngữ cho widget

### US-6.1.1: Widget hiển thị đúng ngôn ngữ của store
**As a** customer shopping in a non-English store,
**I want to** thấy widget bằng ngôn ngữ của cửa hàng,
**So that** tôi hiểu rõ chương trình giảm giá.

**Acceptance Criteria:**
- [ ] Widget đọc locale từ Shopify store (sử dụng `Shopify.locale` hoặc `request.locale`)
- [ ] Các chuỗi mặc định (Quantity, Discount, Price, "Buy more to save"...) được dịch sẵn cho: English, Vietnamese, French, German, Spanish, Japanese, Chinese
- [ ] Fallback về English nếu locale không được hỗ trợ

### US-6.1.2: Merchant tuỳ chỉnh nội dung text
**As a** merchant,
**I want to** tuỳ chỉnh text hiển thị trên widget (ví dụ thay "Quantity" bằng "Số lượng"),
**So that** tôi kiểm soát được nội dung hiển thị cho khách hàng.

**Acceptance Criteria:**
- [ ] Block settings cho phép override từng chuỗi text: heading, column headers, upsell message
- [ ] Nếu merchant để trống → sử dụng text mặc định theo locale
- [ ] Preview trong Theme Editor

---

# FEATURE 7: DASHBOARD & APP HOME

> Trang chủ app với cái nhìn tổng quan về tất cả discounts.

## Epic 7.1: Dashboard tổng quan

### US-7.1.1: Xem tổng quan tất cả discount
**As a** merchant,
**I want to** thấy tổng quan tất cả discount trên một trang,
**So that** tôi nắm được tình hình khuyến mãi đang chạy.

**Acceptance Criteria:**
- [ ] Summary cards: Tổng số discount Active, Scheduled, Draft cho mỗi loại
- [ ] Quick action buttons: Tạo Tiered Pricing / Bundle / Buy X Get Y
- [ ] Danh sách gần đây (5 discount mới nhất across all types)
- [ ] Status badges rõ ràng

### US-7.1.2: Tìm kiếm và lọc discount
**As a** merchant,
**I want to** tìm kiếm và lọc discount theo tên hoặc trạng thái,
**So that** tôi nhanh chóng tìm được discount cần quản lý.

**Acceptance Criteria:**
- [ ] Thanh tìm kiếm theo title
- [ ] Filter theo type (Tiered / Bundle / BXGY)
- [ ] Filter theo status (Active / Draft / Scheduled / Expired)
- [ ] Kết hợp được nhiều filter cùng lúc

---

# FEATURE 8: SETTINGS & ONBOARDING

> Cài đặt chung của app và hướng dẫn sử dụng cho merchant mới.

## Epic 8.1: App Settings

### US-8.1.1: Cài đặt chung
**As a** merchant,
**I want to** cấu hình các settings chung cho app,
**So that** app hoạt động phù hợp với nhu cầu cửa hàng.

**Acceptance Criteria:**
- [ ] Bật/tắt từng loại discount (Tiered / Bundle / BXGY)
- [ ] Chọn ngôn ngữ mặc định cho widget
- [ ] Settings page dùng Polaris components

## Epic 8.2: Onboarding

### US-8.2.1: Hướng dẫn merchant mới
**As a** new merchant,
**I want to** được hướng dẫn sử dụng app khi lần đầu mở,
**So that** tôi nhanh chóng tạo được discount đầu tiên.

**Acceptance Criteria:**
- [ ] Hiển thị onboarding page khi merchant chưa có discount nào
- [ ] Hướng dẫn step-by-step: Chọn loại discount → Điền thông tin → Kích hoạt
- [ ] Nút "Create your first discount" dẫn tới form tạo mới
- [ ] Có thể dismiss onboarding

---

# IMPLEMENTATION ROADMAP

## Phase 1: Foundation (Sprint 1-2)
**Goal**: App chạy được, Clean Architecture setup, DB schema

| Task | Files | Dependencies |
|------|-------|-------------|
| Scaffold Shopify Remix app | `package.json`, configs | None |
| Clean Architecture folder structure | `app/domain/`, `app/application/`, `app/infrastructure/`, `app/presentation/` | Scaffold |
| Prisma schema + migration | `prisma/schema.prisma` | Scaffold |
| Domain layer: Value Objects, Entities, Repo Interfaces | `app/domain/**/*.ts` | None |
| Infrastructure: Prisma Repositories + Mappers | `app/infrastructure/database/**/*.ts` | Domain, Prisma |
| Infrastructure: Shopify GraphQL adapters | `app/infrastructure/shopify/**/*.ts` | Domain |
| DI Container | `app/infrastructure/di/container.server.ts` | All above |

## Phase 2: Tiered Pricing - Full Feature (Sprint 3-4)
**Goal**: Feature 1 hoàn chỉnh end-to-end

| Task | User Stories |
|------|-------------|
| Application: Tiered Pricing Use Cases | US-1.1.1 → US-1.1.5 |
| Presentation: TieredPricingForm + TierRowEditor + ProductPicker | US-1.1.1, US-1.1.3 |
| Routes: Create + Edit + List | US-1.1.1, US-1.1.2, US-1.1.3 |
| Shopify Function: Tiered pricing logic | US-1.2.1 |
| Scheduling support cho Tiered Pricing | US-4.1.1 |

## Phase 3: Bundle Discount - Full Feature (Sprint 5)
**Goal**: Feature 2 hoàn chỉnh

| Task | User Stories |
|------|-------------|
| Application: Bundle Use Cases | US-2.1.1 → US-2.1.4 |
| Presentation: BundleDiscountForm | US-2.1.1, US-2.1.3 |
| Routes: Create + Edit + List | US-2.1.1 → US-2.1.4 |
| Shopify Function: Bundle logic | US-2.2.1 |

## Phase 4: Buy X Get Y - Full Feature (Sprint 6)
**Goal**: Feature 3 hoàn chỉnh

| Task | User Stories |
|------|-------------|
| Application: BXGY Use Cases | US-3.1.1 → US-3.1.4 |
| Presentation: BuyXGetYForm | US-3.1.1, US-3.1.3 |
| Routes: Create + Edit + List | US-3.1.1 → US-3.1.4 |
| Shopify Function: BXGY logic | US-3.2.1 |

## Phase 5: Dashboard & Settings (Sprint 7)
**Goal**: Feature 7 + 8

| Task | User Stories |
|------|-------------|
| Dashboard home page | US-7.1.1, US-7.1.2 |
| Settings page | US-8.1.1 |
| Onboarding flow | US-8.2.1 |
| Duplicate discount | US-4.1.3 |

## Phase 6: Storefront Widget (Sprint 8-9)
**Goal**: Feature 5 + 6

| Task | User Stories |
|------|-------------|
| Theme App Extension scaffold | - |
| Tier table Liquid block | US-5.1.1 |
| Dynamic tier highlight JS | US-5.1.2 |
| Bundle / BXGY info display | US-5.1.3 |
| Widget style customization | US-5.2.1, US-5.2.2 |
| Multi-language support | US-6.1.1, US-6.1.2 |

## Phase 7: Polish & Deploy (Sprint 10)
**Goal**: Testing, optimization, deploy

| Task | Details |
|------|---------|
| E2E testing tất cả flows | Tạo discount → checkout → verify giá |
| Performance optimization | Lazy loading, caching |
| Error handling & edge cases | Network errors, concurrent edits |
| Deploy lên Shopify | `shopify app deploy` |

---

# VERIFICATION CHECKLIST

Cho mỗi feature, verify bằng cách:

1. **Tiered Pricing**: Tạo discount 3 tier (mua 5 giảm 10%, mua 10 giảm 20%, mua 20 giảm 30%) → Thêm 10 sản phẩm vào giỏ → Verify checkout giảm 20%
2. **Bundle**: Tạo bundle 3 sản phẩm giảm 15% → Thêm cả 3 vào giỏ → Verify giảm 15% → Bỏ 1 sản phẩm → Verify không còn giảm
3. **Buy X Get Y**: Tạo "Mua 2 tặng 1" → Thêm 2 sản phẩm Buy + 1 sản phẩm Get → Verify Get = $0
4. **Scheduling**: Tạo discount với Start Date = ngày mai → Verify status = SCHEDULED → Verify không áp dụng ở checkout hôm nay
5. **Widget**: Mở product page → Verify bảng tier hiển thị → Thay đổi quantity → Verify highlight thay đổi
6. **Multi-language**: Đổi store locale sang tiếng Việt → Verify widget hiển thị tiếng Việt
