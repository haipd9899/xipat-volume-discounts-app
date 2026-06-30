---
name: implement-user-story
description: End-to-end implementation of a user story from the Product Plan. Implements across all Clean Architecture layers bottom-up.
user-invocable: true
allowed-tools: Read, Glob, Grep, Edit, Write, Bash, Agent, TaskCreate, TaskUpdate
argument-hint: <US-ID e.g. US-1.1.1>
---

End-to-end implementation of a user story from the Product Plan.

## Input
$ARGUMENTS

## Instructions

### Step 1: Understand the User Story
1. Read `PRODUCT_PLAN.md` and find the target user story
2. List all Acceptance Criteria
3. Identify which layers need changes

### Step 2: Break Down
Plan the implementation across all layers:
- Domain: new entities, value objects, or interfaces needed?
- Application: new use cases, DTOs, mappers?
- Infrastructure: new repos, Shopify API calls, DB migrations?
- Presentation: new routes, components, forms?

### Step 3: Implement Bottom-Up
Execute in this strict order:

**3a. Domain Layer** (if needed)
- Create/update entities or value objects
- Define/update repository interfaces
- Add domain validation rules
- Verify: no external dependencies

**3b. Infrastructure Layer** (if needed)
- Update Prisma schema if new fields/models needed → run `npx prisma migrate dev`
- Implement/update Prisma mappers and repositories
- Add Shopify GraphQL mutations/queries if needed

**3c. Application Layer**
- Create/update DTOs
- Create/update application mappers
- Implement use cases (create, update, delete, get, list)
- Wire into DI container

**3d. Presentation Layer**
- Create Polaris form components
- Create Remix routes (loader + action)
- Routes must be thin: authenticate → container → use case → response

### Step 4: Verify
- Run `npx tsc --noEmit`
- Check each Acceptance Criteria is covered
- Report completion status

## Output
For each AC, report:
- [x] AC met - explain how
- [ ] AC not met - explain why and what's needed
