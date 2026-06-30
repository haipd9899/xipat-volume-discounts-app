---
name: break-task
description: Break down a user story or feature into detailed implementation tasks following Clean Architecture order. Use when starting a new user story or feature.
user-invocable: true
allowed-tools: Read, Glob, Grep, Agent, TaskCreate
argument-hint: <US-ID or feature description>
---

Break down a user story or feature into detailed implementation tasks.

## Input
$ARGUMENTS

## Instructions

1. **Read the Product Plan** at `PRODUCT_PLAN.md` to understand the full context
2. **Identify the target** user story or feature from the input
3. **Analyze dependencies** by reading existing code in the relevant layers:
   - Domain: `app/domain/`
   - Application: `app/application/`
   - Infrastructure: `app/infrastructure/`
   - Presentation: `app/presentation/` + `app/routes/`
4. **Break down into sub-tasks** following Clean Architecture order:
   - Domain layer tasks first (entities, value objects, interfaces)
   - Infrastructure tasks (repositories, API adapters)
   - Application tasks (use cases, DTOs, mappers)
   - Presentation tasks (components, routes)
   - Testing tasks
5. **For each sub-task**, provide:
   - Task title
   - Files to create/modify
   - Dependencies (which tasks must be done first)
   - Acceptance criteria from the user story
   - Estimated complexity (S/M/L)
6. **Create TaskCreate** for each sub-task to track progress

## Output Format

```markdown
## Task Breakdown: [User Story ID - Title]

### Prerequisites
- [ ] List any tasks that must be done before starting

### Tasks

#### Task 1: [Title] (Size: S/M/L)
- **Files**: `path/to/file.ts`
- **Depends on**: None
- **Description**: What to do
- **AC Coverage**: Which acceptance criteria this covers

#### Task 2: ...
```

## Rules
- Follow Clean Architecture: dependencies flow inward only
- Reuse existing domain types and infrastructure code
- Each task should be independently testable
- Include test tasks for each layer
