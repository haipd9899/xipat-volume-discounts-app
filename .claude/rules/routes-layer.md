---
paths:
  - "app/routes/**/*.tsx"
  - "app/routes/**/*.ts"
---

# Routes Layer Rules

## Route Pattern (MUST follow)
```typescript
// Loader: authenticate → container → use case → json response
export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const data = await container.{useCase}.execute(params.id);
  return json(data);
};

// Action: authenticate → parse form → container → use case → redirect/json
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();
  // parse and validate formData
  const result = await container.{useCase}.execute(session.shop, input);
  return redirect(`/app/${result.id}`);
};
```

## Rules
- Max 20 lines per loader/action function
- NO business logic - delegate everything to use cases
- NO direct Prisma or Shopify API calls
- ALWAYS authenticate first
- ALWAYS create container with `createContainer(admin, session.shop)`
- Use `json()` for data responses, `redirect()` for mutations
- Handle errors with try/catch and return proper error responses
