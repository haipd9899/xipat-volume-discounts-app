---
name: dev-ui
description: Build admin UI pages and components using Shopify Polaris and App Bridge following Shopify design guidelines. Use when creating forms, lists, pages, or any admin-facing UI.
user-invocable: true
allowed-tools: Read, Glob, Grep, Edit, Write, Bash, WebFetch, WebSearch, Agent
argument-hint: <page or component description>
---

Build admin UI using Shopify Polaris and App Bridge, following Shopify UX patterns.

## Input
$ARGUMENTS

## Instructions

### Step 1: Understand the UI requirement
1. Read the relevant user story in `PRODUCT_PLAN.md`
2. Identify the page type: List page, Detail/Form page, Settings page, Dashboard
3. Check existing UI patterns in `app/routes/` and `app/presentation/components/`

### Step 2: Follow Shopify Polaris patterns

#### Page Types

**List Page** (e.g. danh sách discounts):
```tsx
import { Page, Layout, Card, IndexTable, Badge, EmptyState } from "@shopify/polaris";

// Use IndexTable for data lists
// Use Badge for status display
// Use EmptyState when no data
// Use Page primaryAction for "Create new" button
```

**Detail/Form Page** (e.g. tạo/sửa discount):
```tsx
import {
  Page, Layout, Card, FormLayout,
  TextField, Select, Button, Banner,
  BlockStack, InlineStack, Text,
} from "@shopify/polaris";

// Use FormLayout inside Card for form fields
// Use Layout.Section for main content vs sidebar
// Use Banner for success/error messages
// Use Page backAction to navigate back
// Use Page primaryAction for Save button
```

**Settings Page**:
```tsx
import { Page, Layout, Card, ChoiceList, Checkbox } from "@shopify/polaris";

// Use ChoiceList for option groups
// Use sectioned Card for grouping settings
```

### Step 3: Polaris Component Rules

#### Layout
- `Page` → wrap mọi page, set `title`, `backAction`, `primaryAction`
- `Layout` → chia page thành sections
- `Layout.Section` → main content (default full width)
- `Layout.Section variant="oneThird"` → sidebar
- `Card` → nhóm nội dung liên quan
- `BlockStack gap="500"` → vertical spacing giữa các elements
- `InlineStack gap="300"` → horizontal layout

#### Forms
- `FormLayout` → auto-layout form fields
- `FormLayout.Group` → nhóm fields trên cùng 1 row
- `TextField` → text input (luôn có `label`, `autoComplete`)
- `Select` → dropdown select
- `Checkbox` / `ChoiceList` → multiple choice
- `DatePicker` → chọn ngày (cho scheduling)
- Luôn có `helpText` cho fields phức tạp
- Luôn handle `error` prop cho validation

#### Data Display
- `IndexTable` → sortable, selectable data tables
- `ResourceList` → list với actions trên mỗi item
- `Badge status="success|warning|critical|info"` → status indicators
- `Text variant="headingMd|bodySm|bodyMd"` → typography

#### Feedback
- `Banner status="success|warning|critical|info"` → messages
- `Toast` → transient notifications (via `useAppBridge`)
- `Modal` → confirmation dialogs
- `SkeletonPage` / `SkeletonBodyText` → loading states

#### Actions
- `Page primaryAction` → main CTA (Save, Create)
- `Page secondaryActions` → secondary actions (Delete, Duplicate)
- `Button variant="primary|plain"` → buttons within content
- Destructive actions: `Button tone="critical"` + confirmation Modal

### Step 4: Shopify App Bridge integration

```tsx
// Product Picker (chọn sản phẩm)
import { useAppBridge } from "@shopify/app-bridge-react";

const shopify = useAppBridge();
const handleSelectProducts = async () => {
  const selected = await shopify.resourcePicker({
    type: "product",
    multiple: true,
    action: "select",
  });
  // handle selected products
};
```

```tsx
// Toast notification
const shopify = useAppBridge();
shopify.toast.show("Discount saved successfully");
```

```tsx
// Save Bar (unsaved changes indicator)
// Shopify handles this automatically with forms in embedded apps
```

### Step 5: Route structure for forms

```tsx
// Loader: load data for edit, or empty for create
export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);

  if (params.id) {
    const data = await container.getTieredPricing.execute(params.id);
    if (!data) throw new Response("Not found", { status: 404 });
    return json({ discount: data });
  }
  return json({ discount: null });
};

// Action: handle form submit
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();
  const intent = formData.get("intent");

  switch (intent) {
    case "save": { /* create or update */ }
    case "delete": { /* delete */ }
    case "activate": { /* toggle status */ }
  }
};

// Component: Polaris form
export default function DiscountForm() {
  const { discount } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();

  // Form state with useCallback for handlers
  // Show Banner for actionData errors
  // Use fetcher.submit for non-navigation mutations
}
```

### Step 6: Responsive & Accessibility
- Polaris components are responsive by default
- Always provide `label` for form fields (use `labelHidden` if visually hidden)
- Use semantic `Text` variants instead of raw HTML
- Keyboard navigation works by default with Polaris
- Use `accessibilityLabel` on icon-only buttons

### Step 7: Common Patterns

**Product Picker Component:**
```tsx
// app/presentation/components/discount-form/ProductPicker.tsx
// Wrap shopify.resourcePicker in reusable component
// Show selected products as ResourceList with remove action
```

**Delete Confirmation:**
```tsx
// app/presentation/components/common/DeleteConfirmModal.tsx
// Modal with destructive primary action
// Clear warning message about what will be deleted
```

**Status Badge:**
```tsx
// app/presentation/components/discount-list/DiscountStatusBadge.tsx
const STATUS_MAP = {
  ACTIVE: { status: "success", label: "Active" },
  DRAFT: { status: "info", label: "Draft" },
  SCHEDULED: { status: "warning", label: "Scheduled" },
  EXPIRED: { status: "critical", label: "Expired" },
};
```

**Empty State:**
```tsx
<EmptyState
  heading="Create your first discount"
  action={{ content: "Create discount", url: "/app/tiered-pricing/new" }}
  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
>
  <p>Volume discounts encourage customers to buy more.</p>
</EmptyState>
```

### Verification
- [ ] Page renders correctly in embedded admin (via `shopify app dev`)
- [ ] Forms submit correctly (check action response)
- [ ] Validation errors display inline on fields
- [ ] Loading states shown during async operations
- [ ] Mobile responsive (test with browser devtools)
- [ ] Back navigation works correctly
- [ ] Success/error feedback shown to user
