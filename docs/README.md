# Tài liệu dự án — Volume Discounts App

## Cấu trúc thư mục

```
docs/
├── modules/          # User Stories + Acceptance Criteria từng module
│   ├── 01-tiered-pricing.md
│   ├── 02-bundle-discount.md
│   └── 03-buy-x-get-y.md
│
├── tasks/            # Danh sách task implement từng module (feed cho AI)
│   ├── foundation.md
│   ├── 01-tiered-pricing-tasks.md
│   ├── 02-bundle-tasks.md
│   └── 03-bxgy-tasks.md
│
└── tests/            # Test cases / Checklist kiểm thử từng module
    ├── 01-tiered-pricing-tests.md
    ├── 02-bundle-tests.md
    └── 03-bxgy-tests.md
```

## Cách dùng với AI

1. Feed `modules/0X-...md` → AI hiểu scope cần implement
2. Feed `tasks/0X-...md` → AI biết thứ tự implement từng bước
3. Sau implement → dùng `tests/0X-...md` để verify
