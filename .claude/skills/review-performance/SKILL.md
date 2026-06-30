---
name: review-performance
description: Analyze the codebase for performance issues and optimization opportunities across database, API, frontend, and Shopify Function layers.
user-invocable: true
allowed-tools: Read, Glob, Grep, Bash
disallowedTools: Edit, Write, NotebookEdit
argument-hint: [specific area or "full"]
---

Analyze the codebase for performance issues and optimization opportunities.

## Input
$ARGUMENTS

## Instructions

### 1. Database Performance
Scan `app/infrastructure/database/repositories/` for:
- [ ] N+1 query patterns (loading relations in loops)
- [ ] Missing database indexes (check `prisma/schema.prisma` for `@@index`)
- [ ] Unbounded queries (missing `take`/`limit` on `findMany`)
- [ ] Unnecessary eager loading
- [ ] Large JSON fields parsed repeatedly

### 2. Shopify API Performance
Scan `app/infrastructure/shopify/` for:
- [ ] Multiple API calls that could be batched
- [ ] Missing pagination handling
- [ ] GraphQL over-fetching
- [ ] No caching of product/collection data
- [ ] Rate limiting not handled

### 3. Remix Route Performance
Scan `app/routes/` for:
- [ ] Loaders fetching unnecessary data
- [ ] Missing `defer()` for non-critical data
- [ ] Large payloads from loaders
- [ ] No error boundaries

### 4. Frontend Performance
Scan `app/presentation/` for:
- [ ] Large component bundles
- [ ] Missing `React.memo` on expensive list items
- [ ] Unnecessary re-renders

### 5. Shopify Function Performance
Scan `extensions/volume-discount-function/` for:
- [ ] Heavy computation in run.js
- [ ] Large metafield config parsing
- [ ] Unused data in run.graphql

### 6. Theme Extension Performance
Scan `extensions/volume-discount-block/` for:
- [ ] Render-blocking JavaScript
- [ ] API calls on page load (should use metafields)
- [ ] Missing lazy loading

### Report
```
## Performance Review Report

### Critical Issues (fix immediately)
1. [Issue] - Impact - Fix suggestion

### Warnings (should fix)
1. [Issue] - Impact - Fix suggestion

### Optimization Opportunities
1. [Opportunity] - Expected improvement
```
