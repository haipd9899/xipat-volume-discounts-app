---
name: review-security
description: Audit the codebase for security vulnerabilities following OWASP Top 10 and Shopify-specific best practices. Use before shipping to production.
user-invocable: true
allowed-tools: Read, Glob, Grep, Bash
disallowedTools: Edit, Write, NotebookEdit
argument-hint: [specific area or "full"]
---

Audit the codebase for security vulnerabilities.

## Input
$ARGUMENTS

## Instructions

### 1. Authentication & Authorization
- [ ] All routes use `authenticate.admin(request)` or `authenticate.webhook(request)`
- [ ] Shop scoping: all DB queries filter by `shop` to prevent cross-store data access
- [ ] Session validation handled by `@shopify/shopify-app-remix`
- [ ] No routes accessible without authentication

### 2. Input Validation
Scan all route `action` functions and use cases for:
- [ ] Form data validated before use
- [ ] No raw user input passed to database queries
- [ ] No user input interpolated into GraphQL queries
- [ ] Discount values validated at domain level (percentage 0-100, amounts >= 0)
- [ ] IDs validated as proper format

### 3. Data Exposure
- [ ] DTOs don't expose sensitive fields (accessTokens, internal IDs)
- [ ] Loader responses don't include excess data
- [ ] Error messages don't leak internals
- [ ] `.env` file in `.gitignore`
- [ ] No hardcoded secrets

### 4. Shopify-Specific Security
- [ ] Webhook signature verification
- [ ] HMAC validation on OAuth
- [ ] CSP headers for embedded app
- [ ] CSRF protection (Remix handles)

### 5. Injection Attacks
- [ ] No SQL injection (Prisma prevents, check `$queryRaw`)
- [ ] No XSS (check `dangerouslySetInnerHTML`)
- [ ] No command injection
- [ ] No template injection in Liquid

### 6. GDPR Compliance
- [ ] `CUSTOMERS_DATA_REQUEST` webhook handled
- [ ] `CUSTOMERS_REDACT` webhook handled
- [ ] `SHOP_REDACT` webhook handled

### 7. Dependency Security
- Run `npm audit` and check for critical vulnerabilities

### Report
```
## Security Review Report

### Critical (must fix before deploy)
1. [CRITICAL] Description - Fix

### High Risk
1. [HIGH] Description - Fix

### Passed Checks
- [PASS] Description

### Overall Risk Level: [Low/Medium/High/Critical]
```
