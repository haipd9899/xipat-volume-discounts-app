---
name: test-driven-development
description: Implement a feature using TDD (Red-Green-Refactor cycle). Write failing tests first, then implement, then refactor.
user-invocable: true
allowed-tools: Read, Glob, Grep, Edit, Write, Bash, Agent
argument-hint: <feature or task description>
---

Implement a feature using TDD (Red-Green-Refactor cycle).

## Input
$ARGUMENTS

## Instructions

### Phase 1: RED - Write Failing Tests First

1. **Identify test cases** from acceptance criteria
2. **Write test file** in the appropriate location:
   - Domain tests: `tests/domain/{entity}.test.ts`
   - Application tests: `tests/application/use-cases/{use-case}.test.ts`
   - Infrastructure tests: `tests/infrastructure/{repo}.test.ts`
3. **Write test cases** covering:
   - Happy path
   - Edge cases (boundary values, empty inputs)
   - Error cases (invalid input, not found)
   - Domain invariants
4. **Run tests** - verify they FAIL
```bash
npx vitest run tests/domain/{file}.test.ts
```

### Phase 2: GREEN - Make Tests Pass

1. **Implement minimum code** to pass all tests
2. Focus on correctness, not elegance
3. Follow Clean Architecture layer rules
4. **Run tests** - verify they PASS

### Phase 3: REFACTOR - Improve Code Quality

1. **Refactor** while keeping tests green:
   - Extract value objects
   - Simplify conditionals
   - Remove duplication
   - Improve naming
2. **Run tests** after each refactor - must stay green
3. **Type check**: `npx tsc --noEmit`

### Testing Patterns

**Domain Layer (NO mocks):**
```typescript
const tier = new DiscountRule({
  id: 'test-id',
  quantityRange: new QuantityRange(5, 10),
  discountValue: new DiscountValue('PERCENTAGE', 15),
  sortOrder: 0,
});
expect(tier.appliesTo(7)).toBe(true);
```

**Application Layer (mock repos & ports):**
```typescript
const mockRepo = { save: vi.fn(), findById: vi.fn() };
const mockAPI = { createAutomaticDiscount: vi.fn() };
const useCase = new CreateTieredPricingUseCase(mockRepo, mockAPI);
```

**Infrastructure (test DB):**
```typescript
beforeEach(async () => { await prisma.tieredPricing.deleteMany(); });
```

### Report
```
## TDD Report
### Tests Written: X
### Tests Passing: X/X
### Test Cases
- [PASS] Description
### Implementation Files
- path/to/file.ts
```
