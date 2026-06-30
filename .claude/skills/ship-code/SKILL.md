---
name: ship-code
description: Pre-deployment checklist and shipping workflow. Run all checks, create commit, and prepare for deploy.
user-invocable: true
allowed-tools: Read, Glob, Grep, Bash, Edit
argument-hint: [commit message or "check-only"]
---

Pre-deployment checklist and shipping workflow.

## Input
$ARGUMENTS

## Instructions

### Step 1: Pre-flight Checks

Run all checks:

```bash
npx tsc --noEmit        # Type checking
npx eslint app/ --ext .ts,.tsx  # Linting
npm run build            # Build
npx prisma validate      # Schema validation
```

### Step 2: Architecture Quick Check
- Scan for domain layer violations (external imports in `app/domain/`)
- Check routes are thin
- Verify DI container is complete

### Step 3: Security Quick Check
- [ ] No `.env` files staged
- [ ] No hardcoded secrets
- [ ] All routes authenticated
- [ ] Shop scoping on all queries

### Step 4: Git Status
- Show `git status` and `git diff --stat`
- List all changed files
- Ensure no unintended changes

### Step 5: Commit & Deploy Readiness

If all checks pass:
1. Stage relevant files
2. Create commit with conventional commit message:
   - `feat:` new features
   - `fix:` bug fixes
   - `refactor:` code changes
   - `chore:` maintenance

3. Report:
```
## Ship Report

### Checks
- [PASS/FAIL] TypeScript
- [PASS/FAIL] ESLint
- [PASS/FAIL] Build
- [PASS/FAIL] Security

### Ready to Deploy: YES/NO
### Deploy Command: shopify app deploy
```

### Step 6: Deploy (only if user confirms)
```bash
shopify app deploy
```

## Rules
- NEVER deploy with failing type checks
- ALWAYS show user what will be deployed
- NEVER force push or skip hooks
