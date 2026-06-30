---
name: review-architecture
description: Audit the codebase for Clean Architecture compliance and design quality. Use before shipping or after major changes.
user-invocable: true
allowed-tools: Read, Glob, Grep, Bash
disallowedTools: Edit, Write, NotebookEdit
argument-hint: [specific area or "full"]
---

Audit the codebase for Clean Architecture compliance and design quality.

## Input
$ARGUMENTS

## Instructions

### 1. Dependency Direction Check
Scan for violations of the dependency rule (dependencies must flow inward):

```
Presentation → Application → Domain ← Infrastructure
```

**Check for violations:**
- Domain files importing from `@prisma/client`, `@shopify/*`, `@remix-run/*`
- Application files importing from infrastructure (`@infrastructure/*`)
- Routes containing business logic (more than authenticate → container → use case → response)

### 2. Layer Purity Audit
For each layer, verify:

**Domain** (`app/domain/`):
- [ ] No external framework imports
- [ ] Entities have proper validation
- [ ] Value Objects are immutable
- [ ] Repository interfaces are defined (not implementations)
- [ ] Domain errors extend DomainError

**Application** (`app/application/`):
- [ ] Use cases depend only on domain interfaces
- [ ] DTOs are plain data structures
- [ ] Mappers handle domain ↔ DTO conversion
- [ ] Port interfaces defined for external services

**Infrastructure** (`app/infrastructure/`):
- [ ] Repositories implement domain interfaces
- [ ] Prisma mappers handle Prisma ↔ domain conversion
- [ ] Shopify API clients implement port interfaces
- [ ] DI container wires everything correctly

**Presentation** (`app/routes/`, `app/presentation/`):
- [ ] Routes are thin (max 20 lines per loader/action)
- [ ] No direct database or API calls in routes
- [ ] Components use Polaris correctly

### 3. Code Quality
- [ ] No circular dependencies
- [ ] No god objects
- [ ] Proper error handling at boundaries
- [ ] TypeScript strict mode compliance (no `any`)

### 4. Report
```
## Architecture Review Report

### Violations Found
1. [CRITICAL/WARNING] Description - File:Line

### Recommendations
1. Description - How to fix

### Score: X/10
```
