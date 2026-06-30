---
name: implement-task
description: Implement a specific technical task following Clean Architecture principles. Includes Polaris UI development when the task involves presentation layer.
user-invocable: true
allowed-tools: Read, Glob, Grep, Edit, Write, Bash, WebFetch, WebSearch, Agent, TaskUpdate
argument-hint: <task description or task ID>
---

Implement a specific technical task following Clean Architecture principles.

## Input
$ARGUMENTS

## Instructions

1. **Understand the task**: Read the task description and identify which layer it belongs to
2. **Read existing code** in the relevant layer to understand patterns:
   - Check existing entities in `app/domain/entities/`
   - Check existing use cases in `app/application/use-cases/`
   - Check existing repos in `app/infrastructure/database/repositories/`
   - Check existing routes in `app/routes/`
   - Check existing components in `app/presentation/components/`
3. **Follow existing patterns**: Match the code style of existing files in the same layer
4. **Implement the code**:
   - Write the implementation file(s)
   - Ensure no circular dependencies
   - Domain layer: zero external deps
   - Application layer: depends only on domain
   - Infrastructure: implements domain interfaces
   - Presentation: follow Polaris guidelines below
5. **Update DI container** if creating new use cases or repositories (`app/infrastructure/di/container.server.ts`)
6. **Verify**: Run `npx tsc --noEmit` to check types

---

## Presentation Layer: Polaris & App Bridge Guide

When the task involves routes or UI components, follow these rules:

### Page Types

**List Page** (danh sách discounts):
```tsx
import { Page, Layout, Card, IndexTable, Badge, EmptyState } from "@shopify/polaris";

// IndexTable for data lists, Badge for status, EmptyState when no data
// Page primaryAction for "Create new" button
```

**Detail/Form Page** (tạo/sửa discount):
```tsx
import {
  Page, Layout, Card, FormLayout,
  TextField, Select, Button, Banner,
  BlockStack, InlineStack, Text,
} from "@shopify/polaris";

// FormLayout inside Card for form fields
// Layout.Section for main content vs sidebar
// Banner for success/error messages
// Page backAction to navigate back, primaryAction for Save
```

**Settings Page**:
```tsx
import { Page, Layout, Card, ChoiceList, Checkbox } from "@shopify/polaris";
```

### Polaris Component Rules

**Layout:**
- `Page` → wrap mọi page, set `title`, `backAction`, `primaryAction`
- `Layout` → chia page thành sections
- `Layout.Section` → main content (full width)
- `Layout.Section variant="oneThird"` → sidebar
- `Card` → nhóm nội dung liên quan
- `BlockStack gap="500"` → vertical spacing
- `InlineStack gap="300"` → horizontal layout

**Forms:**
- `FormLayout` → auto-layout form fields
- `FormLayout.Group` → nhóm fields trên cùng 1 row
- `TextField` → text input (luôn có `label`, `autoComplete`)
- `Select` → dropdown
- `DatePicker` → chọn ngày (scheduling)
- Luôn có `helpText` cho fields phức tạp
- Luôn handle `error` prop cho validation

**Data Display:**
- `IndexTable` → sortable, selectable data tables
- `ResourceList` → list với actions trên mỗi item
- `Badge status="success|warning|critical|info"` → status indicators
- `Text variant="headingMd|bodySm|bodyMd"` → typography

**Feedback:**
- `Banner status="success|warning|critical|info"` → messages
- `Toast` → transient notifications (via `useAppBridge`)
- `Modal` → confirmation dialogs
- `SkeletonPage` / `SkeletonBodyText` → loading states

**Actions:**
- `Page primaryAction` → main CTA (Save, Create)
- `Page secondaryActions` → secondary (Delete, Duplicate)
- `Button variant="primary|plain"` → buttons within content
- Destructive: `Button tone="critical"` + confirmation Modal

### App Bridge Integration

```tsx
// Product Picker
import { useAppBridge } from "@shopify/app-bridge-react";
const shopify = useAppBridge();
const selected = await shopify.resourcePicker({
  type: "product", multiple: true, action: "select",
});

// Toast
shopify.toast.show("Discount saved successfully");
```

### Route Pattern for Forms

```tsx
// Loader: authenticate → container → use case → json
export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  if (params.id) {
    const data = await container.getDiscount.execute(params.id);
    if (!data) throw new Response("Not found", { status: 404 });
    return json({ discount: data });
  }
  return json({ discount: null });
};

// Action: authenticate → parse form → use case → redirect/json
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();
  const intent = formData.get("intent");
  switch (intent) {
    case "save": { /* create or update */ }
    case "delete": { /* delete + redirect */ }
    case "activate": { /* toggle status */ }
  }
};
```

### Common Reusable Components

**StatusBadge:**
```tsx
const STATUS_MAP = {
  ACTIVE: { status: "success", label: "Active" },
  DRAFT: { status: "info", label: "Draft" },
  SCHEDULED: { status: "warning", label: "Scheduled" },
  EXPIRED: { status: "critical", label: "Expired" },
};
```

**DeleteConfirmModal:** Modal with destructive primary action + warning message

**ProductPicker:** Wrap `shopify.resourcePicker` + show selected as ResourceList with remove action

**EmptyState:** Polaris EmptyState with CTA to create first discount

### Responsive & Accessibility
- Polaris is responsive by default
- Always provide `label` on form fields (`labelHidden` if visually hidden)
- Use semantic `Text` variants, not raw HTML
- `accessibilityLabel` on icon-only buttons

---

## Architecture Checklist
- [ ] Domain entities have no imports from Prisma, Remix, or Shopify
- [ ] Use cases depend only on repository interfaces (not implementations)
- [ ] Routes are thin (authenticate → container → use case → response)
- [ ] DI container is updated if new use cases were added
- [ ] No business logic in routes or infrastructure layer
- [ ] UI uses Polaris components (no custom HTML/CSS for standard patterns)
- [ ] Forms show validation errors inline on fields
- [ ] Loading states shown during async operations
- [ ] Success/error feedback shown to user

## After Implementation
- Run `npx tsc --noEmit` to type check
- Run tests if they exist for the modified layer
- Report what was created/modified and what's next
