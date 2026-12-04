# Graph Report - incident-tracker  (2026-12-04)

## Corpus Check
- 138 files · ~107,121 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .bat 2, .example 1)

## Summary
- 839 nodes · 2238 edges · 45 communities (38 shown, 7 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 174 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6dd0b3a5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- IntegrationService
- next
- [id]/page.tsx
- uploads-route.test.ts
- RootCauseService
- Module: tsconfig.json
- auth.ts
- Module: docker-compose.yml
- Module: scripts
- Module: 100% Offline Air-Gapped Arch
- Module: postcss.config.mjs
- Module: Ponytail Coding & Sign-off P
- analytics/page.tsx
- IncidentService
- devDependencies
- Hierarchical Root Cause Tree (Parent > Sub-branch)
- IncidentAnalyticsService
- dependencies
- RecentTicketsPanel.tsx
- 4. Bulk Knowledge Corpus & Vector RAG Ingestion
- IncidentAttachmentService
- Synology NFS Uploads Storage & Hierarchical Layout (A + B Hybrid)
- Workflow-Driven Incident Status (Approach A)
- IncidentServiceError
- Design Spec: Production Security Hardening (Task A)
- Short Design: Move Analytics Trend Chart into 50/50 Grid
- Short Design: Show `PENDING_CONFIRM` as Completed on Public `/track`
- Ponytail
- Manager One-Way Reviewer RBAC & Admin Page Size Selector (Approach A)
- eslint.config.mjs
- Ponytail, lazy senior dev mode
- External User Resolution Mark Implementation Plan
- seed.ts
- tailwindcss
- km/route.ts
- docker-entrypoint.sh
- incident.service.ts
- incident-analytics-export.test.ts
- category.service.ts
- .updateIncident
- backup-db.js
- External User Resolution Mark (Approach 1)
- Category Color Usage & Retroactive Editing
- users/page.tsx

## God Nodes (most connected - your core abstractions)
1. `next` - 54 edges
2. `IncidentService` - 44 edges
3. `IncidentServiceError` - 43 edges
4. `checkApiAccess()` - 37 edges
5. `IntegrationService` - 32 edges
6. `getActiveSession()` - 32 edges
7. `prisma` - 31 edges
8. `react` - 26 edges
9. `RootCauseService` - 25 edges
10. `IncidentDetail` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Goals, Non-Goals & Anti-Goals` --references--> `ResolutionEditorCard()`  [INFERRED]
  docs/superpowers/specs/2026-11-23-external-user-mark-design.md → src/app/admin/incidents/[id]/_components/ResolutionEditorCard.tsx
- `Goals, Non-Goals & Anti-Goals` --references--> `TriageSelectorsCard()`  [INFERRED]
  docs/superpowers/specs/2026-11-24-category-edit-and-colors-design.md → src/app/admin/incidents/[id]/_components/TriageSelectorsCard.tsx
- `Intent & Why` --references--> `IncidentServiceError`  [INFERRED]
  docs/superpowers/specs/2026-11-22-backend-service-split-design.md → src/lib/services/incident-errors.ts
- `Default Tree Structure (Stored in `IntegrationConfig` key `root_cause_options`)` --references--> `RootCauseService`  [INFERRED]
  docs/superpowers/specs/2026-11-24-root-cause-tree-design.md → src/lib/services/root-cause.service.ts
- `Task 2: Analytics, CSV Export, and CSV Import Support` --references--> `importIncidentsFromCsv()`  [INFERRED]
  docs/superpowers/plans/2026-11-23-external-user-mark.md → scripts/import-csv.ts

## Import Cycles
- None detected.

## Communities (45 total, 7 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.09
Nodes (21): name, prisma, seed, private, version, autoprefixer, eslint, eslint-config-next (+13 more)

### Community 1 - "IntegrationService"
Cohesion: 0.05
Nodes (54): IntegrationConfig Model (AES-256), NotificationLog Model (Audit Trail), Global Constraints, Outbound Webhook Custom Fields & Unslop Implementation Plan, Review Focus, Task 1: Shared Webhook Field Schema, Validation & Payload Builder, Task 2: IntegrationService Custom Fields Persistence, API `400` Validation & Log Resend, Task 3: Update `TeamsService` & `/api/teams/ping` (Remove Adaptive Card, Use `buildWebhookPayload`) (+46 more)

### Community 2 - "next"
Cohesion: 0.19
Nodes (11): nextConfig, next, DELETE(), GET(), POST(), GET(), GET(), GET() (+3 more)

### Community 3 - "[id]/page.tsx"
Cohesion: 0.06
Nodes (92): Task 3: Admin UI (Detail Toggle/Badge, Admin Table & Analytics Filters), Frontend Incident Detail Component Split Implementation Plan, Global Constraints, Review Focus, Task 1: Types, Pure Helpers (`types.ts`, `utils.ts` + Unit Tests), and Shared Attachment UI (`AttachmentRow.tsx`, `AttachmentPreviewModal.tsx`, `ReportAttachmentsCard.tsx`), Task 2: Extract Header, Details, and Resolution Editor Cards (`IncidentHeaderCard.tsx`, `IncidentDetailsCard.tsx`, `ResolutionEditorCard.tsx`), Task 3: Extract Right-Column Cards (`LifecycleDurationCard.tsx`, `TriageSelectorsCard.tsx`, `RelatedIncidentsCard.tsx`, `McpPreviewAccordion.tsx`), Wire Slim `page.tsx`, and Full Verification, Decided Behavior (+84 more)

### Community 4 - "uploads-route.test.ts"
Cohesion: 0.17
Nodes (13): Task 4: Safe SQLite Online Backup Script & Synology Setup Guide, backupDatabase(), BackupOptions, BackupResult, CATEGORY_MAP, importIncidentsFromCsv(), DOWNLOAD_MIME_TYPES, dynamic (+5 more)

### Community 5 - "RootCauseService"
Cohesion: 0.25
Nodes (9): DELETE(), dynamic, GET(), handleError(), PATCH(), POST(), revalidate, IncidentServiceError (+1 more)

### Community 6 - "Module: tsconfig.json"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 7 - "auth.ts"
Cohesion: 0.07
Nodes (68): Global Constraints, Production Security Hardening (Task A) Implementation Plan, Review Focus, Task 1: Edge-Safe Constant-Time Comparison & Default Secret Warnings (`src/lib/auth.ts`, `src/lib/crypto.ts`, `src/lib/api-guard.ts`), Task 2: Protocol-Aware `Secure` Cookie & Constant-Time Passcode Check (`src/app/api/auth/admin/route.ts`), Task 3: Remove Duplicate Legacy Upload Route (`src/app/api/uploads/[filename]/route.ts`), Architecture & Scope Summary, DELETE() (+60 more)

### Community 8 - "Module: docker-compose.yml"
Cohesion: 0.20
Nodes (9): build, container_name, environment, ports, restart, volumes, services, incident-app (+1 more)

### Community 9 - "Module: scripts"
Cohesion: 0.13
Nodes (15): scripts, backup:db, build, build:scripts, db:reset, dev, import:csv, lint (+7 more)

### Community 10 - "Module: 100% Offline Air-Gapped Arch"
Cohesion: 0.40
Nodes (3): metadata, RootLayout(), Navbar()

### Community 13 - "analytics/page.tsx"
Cohesion: 0.07
Nodes (46): Exact Interfaces Shared Across Backend & UI, Hierarchical Root Cause Tree Implementation Plan, Tasks, clsx, date-fns, lucide-react, @radix-ui/react-popover, @radix-ui/react-select (+38 more)

### Community 14 - "IncidentService"
Cohesion: 0.14
Nodes (8): Incident Model (SQLite), Global Constraints, Review Focus, Synology NFS Uploads Storage & Hierarchical Layout Implementation Plan, Task 1: Catch-All Upload Serving Route & Rewrite (`/api/uploads/[...path]`), Task 2: Hierarchical `YYYY/MM/<ticketNo>/` Storage & Nested Delete in `IncidentService`, Task 3: Docker & Synology NFS Mount Readiness, IncidentService

### Community 15 - "devDependencies"
Cohesion: 0.12
Nodes (16): devDependencies, autoprefixer, eslint, eslint-config-next, postcss, prisma, tailwindcss, tsx (+8 more)

### Community 16 - "Hierarchical Root Cause Tree (Parent > Sub-branch)"
Cohesion: 0.15
Nodes (12): Global Constraints, Manager One-Way Reviewer RBAC & Admin Page Size Selector Plan, Review Focus, Task 1: Backend RBAC One-Way Guards & `ensureSchemaColumns`, Task 2: Manager Read-Only UI & `/admin` Pagination Dropdown, Task 3: Documentation Update & Full Verification, Approaches Considered, Default Tree Structure (Stored in `IntegrationConfig` key `root_cause_options`) (+4 more)

### Community 17 - "IncidentAnalyticsService"
Cohesion: 0.30
Nodes (4): Task 2: Extract `IncidentAttachmentService` and `IncidentAnalyticsService`, Task 2: Analytics, CSV Export, and CSV Import Support, Goals & Non-Goals, IncidentAnalyticsService

### Community 18 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, clsx, date-fns, lucide-react, @modelcontextprotocol/sdk, next, nodemailer, @prisma/client (+10 more)

### Community 19 - "RecentTicketsPanel.tsx"
Cohesion: 0.08
Nodes (37): Global Constraints, Public Tracking `PENDING_CONFIRM` Completion Plan, Review Focus, Task 1: Tracking stage helper, API headers, and tests, 1. Intent & Why, 2. Goals, Non-Goals & Anti-Goals, 3. Approaches Considered, 4.1 Client Storage (`src/lib/recent-tickets.ts`) (+29 more)

### Community 20 - "4. Bulk Knowledge Corpus & Vector RAG Ingestion"
Cohesion: 0.18
Nodes (10): 1. Architecture Overview, 2. MCP Realtime Connection (Stdio), 3. Agent System Prompt Template, 4. Bulk Knowledge Corpus & Vector RAG Ingestion, Available MCP Tools for Agents:, Fetching Bulk Corpus:, HTTP Ingestion Endpoint:, IncidentHub & AI Agent KM Integration Guide (+2 more)

### Community 22 - "Synology NFS Uploads Storage & Hierarchical Layout (A + B Hybrid)"
Cohesion: 0.25
Nodes (7): Approaches Considered, Constraints, Decided Behavior, Goals, Non-Goals & Anti-Goals, Intent & Why, Left to the Builder, Synology NFS Uploads Storage & Hierarchical Layout (A + B Hybrid)

### Community 23 - "Workflow-Driven Incident Status (Approach A)"
Cohesion: 0.25
Nodes (7): Approaches Considered, Constraints, Decided Behavior (UI Surface), Goals, Non-Goals & Anti-Goals, Intent & Why, Left to the Builder, Workflow-Driven Incident Status (Approach A)

### Community 24 - "IncidentServiceError"
Cohesion: 0.50
Nodes (3): Approaches Considered, Design Spec: Backend Service Split & Typed Error Mapping (Task B), Intent & Why

### Community 25 - "Design Spec: Production Security Hardening (Task A)"
Cohesion: 0.33
Nodes (5): Approaches Considered, Constraints, Design Spec: Production Security Hardening (Task A), Goals & Non-Goals, Intent & Why

### Community 26 - "Short Design: Move Analytics Trend Chart into 50/50 Grid"
Cohesion: 0.33
Nodes (5): Approaches Considered, Goals / Non-Goals / Constraints, Intent & Why, Short Design: Move Analytics Trend Chart into 50/50 Grid, Verification Plan

### Community 27 - "Short Design: Show `PENDING_CONFIRM` as Completed on Public `/track`"
Cohesion: 0.33
Nodes (5): Approaches Considered, Goals & Non-Goals, Implementation Scope, Intent & Why, Short Design: Show `PENDING_CONFIRM` as Completed on Public `/track`

### Community 28 - "Ponytail"
Cohesion: 0.40
Nodes (4): Before you write, Levels, Ponytail, The smallest complete change

### Community 29 - "Manager One-Way Reviewer RBAC & Admin Page Size Selector (Approach A)"
Cohesion: 0.40
Nodes (4): Approaches Considered, Decided Behavior, Intent & Why, Manager One-Way Reviewer RBAC & Admin Page Size Selector (Approach A)

### Community 31 - "Ponytail, lazy senior dev mode"
Cohesion: 0.50
Nodes (3): Before you write, Ponytail, lazy senior dev mode, The smallest complete change

### Community 32 - "External User Resolution Mark Implementation Plan"
Cohesion: 0.33
Nodes (5): External User Resolution Mark Implementation Plan, Global Constraints, Review Focus, Task 1: Schema, Service Logic, MTTR Auto-Exclude, and Filter Query, IncidentFilterQuery

### Community 35 - "km/route.ts"
Cohesion: 0.16
Nodes (15): @modelcontextprotocol/sdk, Model Context Protocol (MCP v1), DELETE(), dynamic, GET(), handleMcpRequest(), POST(), GET() (+7 more)

### Community 37 - "incident.service.ts"
Cohesion: 0.21
Nodes (16): dynamic, escapeCsvCell(), GET(), revalidate, globalForPrisma, prisma, CreateIncidentDTO, buildCreatedAtFilter() (+8 more)

### Community 38 - "incident-analytics-export.test.ts"
Cohesion: 0.16
Nodes (12): PATCH(), dynamic, GET(), revalidate, dynamic, GET(), revalidate, dynamic (+4 more)

### Community 39 - "category.service.ts"
Cohesion: 0.20
Nodes (8): Category Model (SQLite), dynamic, GET(), POST(), revalidate, isValidCategoryIcon(), buildCategorySlug(), CategoryService

### Community 40 - ".updateIncident"
Cohesion: 0.25
Nodes (6): Backend Service Split & Typed Error Mapping Implementation Plan, Global Constraints, Review Focus, Task 1: ESLint Worktree Ignore, `IncidentServiceError`, `incident-shared.ts`, and `RootCauseService`, Task 3: Slim `IncidentService`, Migrate Route Error Handling to `IncidentServiceError`, and Full Verification, findIncidentByIdOrTicketNo()

### Community 41 - "backup-db.js"
Cohesion: 0.22
Nodes (6): args, compiled, tsScript, args, compiled, tsScript

### Community 42 - "External User Resolution Mark (Approach 1)"
Cohesion: 0.29
Nodes (6): Approaches Considered, Constraints, External User Resolution Mark (Approach 1), Goals, Non-Goals & Anti-Goals, Intent & Why, Left to the Builder

### Community 43 - "Category Color Usage & Retroactive Editing"
Cohesion: 0.33
Nodes (5): Approaches Considered, Category Color Usage & Retroactive Editing, Goals, Non-Goals & Anti-Goals, Intent & Why, Left to the Builder

### Community 44 - "users/page.tsx"
Cohesion: 0.40
Nodes (3): AdminUserItem, SessionUser, UserRole

## Knowledge Gaps
- **21 isolated node(s):** `@tailwindcss/container-queries`, `@tailwindcss/forms`, `react-dom`, `@types/node`, `@types/nodemailer` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 299 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `package.json`, `IntegrationService`, `[id]/page.tsx`, `km/route.ts`, `incident.service.ts`, `incident-analytics-export.test.ts`, `category.service.ts`, `auth.ts`, `RootCauseService`, `uploads-route.test.ts`, `Module: 100% Offline Air-Gapped Arch`, `users/page.tsx`, `RecentTicketsPanel.tsx`?**
  _High betweenness centrality (0.310) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `IncidentService` (e.g. with `Synology NFS Uploads Storage & Hierarchical Layout Implementation Plan` and `Task 2: Hierarchical `YYYY/MM/<ticketNo>/` Storage & Nested Delete in `IncidentService``) actually correct?**
  _`IncidentService` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@tailwindcss/container-queries`, `@tailwindcss/forms`, `react-dom` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Why does `react` connect `[id]/page.tsx` to `package.json`, `IntegrationService`, `auth.ts`, `users/page.tsx`, `analytics/page.tsx`, `RecentTicketsPanel.tsx`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `IncidentServiceError` (e.g. with `Backend Service Split & Typed Error Mapping Implementation Plan` and `Review Focus`) actually correct?**
  _`IncidentServiceError` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Should `IntegrationService` be split into smaller, more focused modules?**
  _Cohesion score 0.051201671891327065 - nodes in this community are weakly interconnected._