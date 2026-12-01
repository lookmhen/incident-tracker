# Design: Public Recent Tickets Sidebar & Suffix Disambiguation

**Date:** 2026-12-01  
**Status:** Draft (awaiting approval)

## 1. Intent & Why
Users reporting IT incidents frequently forget to jot down their generated Ticket Number (`INC-YYYYMM-XXXX`), making it difficult to return later and check status or read the resolution. Previously, typing a short suffix like `003` worked when ticket volume was small, but once multiple months accumulate (`INC-202610-0003`, `INC-202611-0003`, `INC-202612-0003`), `findFirst` returns an arbitrary older ticket without letting the user choose.

Because the organization uses both **personal PCs** and **shared PCs**, any tracking helper must **never expose personal reporter details** (`reporterName`, `contactInfo`, `department`, `managerComment`, or internal notes).

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Automatically remember submitted `ticketNo` values on the current browser (`localStorage`, capped at 15 most recent) with manual remove/clear controls.
  - Display live, sanitized ticket cards (`ticketNo`, status, `title`, `description`, and `resolution` / `workaroundNote` once resolved) on **both** `/` (as a collapsible left sidebar) and `/track`.
  - Keep resolved/closed tickets visible in the recent list so users can return to read the `resolution`, prioritizing active/open tickets at the top.
  - Fix short-suffix search (e.g. `003`) on `/track` so multiple matches return a newest-first selection list instead of a single arbitrary match.
- **Non-Goals:**
  - Cross-device user accounts, authentication, or email/SMS OTP lookup.
  - Public search by reporter name, phone number, or email.
- **Anti-Goals:**
  - Leaking `reporterName`, `contactInfo`, or internal staff/manager fields anywhere in public APIs or browser storage for recent tickets.
  - Crowding the public report form on `/` when the sidebar is collapsed or on mobile screens.

## 3. Approaches Considered
1. **Approach 1 (Selected): Browser-remembered ticket list + live sanitized API + suffix disambiguation**
   - Saves only `ticketNo` strings in `localStorage`, fetches live sanitized status/details from `/api/track`, renders a collapsible left sidebar on `/` and a recent list on `/track`, and returns newest-first match picker when a suffix matches multiple tickets.
   - *Trade-off:* Does not roam across different devices or cleared browsers, but preserves zero-login privacy on shared PCs and fixes both forgotten numbers and duplicate suffixes.
2. **Approach 2 (Rejected): Minimal `orderBy: { createdAt: 'desc' }` without disambiguation**
   - Smaller code change, but users looking up an older month's duplicate suffix (`003`) would be stuck unless they remember the full ticket number.
3. **Approach 3 (Rejected): Cross-device search by reporter name / department / date**
   - Works across devices, but introduces privacy risk on shared PCs and allows browsing coworkers' incidents.

## 4. Architecture & Design Details

### 4.1 Client Storage (`src/lib/recent-tickets.ts`)
- `localStorage` key: `incidenthub_recent_tickets`
- Stores a plain JSON array of unique `ticketNo` strings (max 15, newest first) — **no PII stored**.
- Helper functions: `getRecentTicketNos()`, `addRecentTicketNo(ticketNo)`, `removeRecentTicketNo(ticketNo)`, `clearRecentTicketNos()`.
- Also stores sidebar collapsed preference in `localStorage` (`incidenthub_sidebar_collapsed`, default expanded on desktop when tickets exist, collapsed on mobile).

### 4.2 Public Tracking APIs
1. **Batch status endpoint — `GET /api/track?tickets=INC-...,INC-...`** (`src/app/api/track/route.ts`)
   - Accepts up to 20 comma-separated exact `ticketNo` values.
   - Returns `{ tickets: PublicTrackedIncident[] }` using the exact same sanitized public projection as `/api/track/[id]` (`ticketNo`, `title`, `description`, `category`, `urgency`, `status`, `createdAt`, `closedAt`, `resolution`, `resolutionType`, `workaroundNote` — strictly NO `reporterName`, `contactInfo`, `managerComment`).
   - Ordered with active/unresolved tickets first (`OPEN`, `IN_PROGRESS`, `PENDING_CONFIRM`, `ON_HOLD`), then recently resolved (`RESOLVED`, `CLOSED`), newest first within each group.
   - `Cache-Control: no-store, no-cache, must-revalidate`.
2. **Suffix disambiguation — `GET /api/track/[id]`** (`src/app/api/track/[id]/route.ts`)
   - Exact match (`id` or exact `ticketNo`): returns the single sanitized ticket object as today (100% backward compatible with existing tests and callers).
   - Fallback suffix match (e.g. `003` -> `-0003` or `contains`): queries matching tickets ordered by `createdAt: 'desc'` (`take: 10`).
     - If `0` matches -> `404`.
     - If `1` match -> returns the single sanitized ticket object as today.
     - If `> 1` matches -> returns `{ multiple: true, matches: PublicTrackedIncident[] }` (status `200`, sanitized, newest first) so `/track` renders a clean picker list.

### 4.3 UI Layout & Behavior

#### A. Public Report Portal (`/`) — Collapsible Left Sidebar
```text
Expanded (Desktop):                          Collapsed (Desktop):
+----------------------+------------------+  +---+------------------------------+
| เคสของเครื่องนี้  [<] |  แจ้งปัญหา IT    |  |[>]|        แจ้งปัญหา IT          |
| [ล้างทั้งหมด]         |  (ฟอร์มแจ้งเคส)   |  | 3 |        (ฟอร์มแจ้งเคส)        |
|----------------------|                  |  |   |                              |
| ● กำลังดำเนินการ      |                  |  |   |                              |
| INC-202612-0003      |                  |  |   |                              |
| ปริ้นเตอร์ชั้น 2 เสีย   |                  |  |   |                              |
| [ดูสถานะ / รายละเอียด] |                  |  |   |                              |
|----------------------|                  |  |   |                              |
| ✓ แก้ไขแล้ว           |                  |  |   |                              |
| INC-202611-0098      |                  |  |   |                              |
| เข้า ERP ไม่ได้       |                  |  |   |                              |
| วิธีแก้: รีเซ็ตสิทธิ์...|                  |  |   |                              |
+----------------------+------------------+  +---+------------------------------+
```
- **Toggleable like Antigravity's left sidebar:** smooth width collapse/expand button (`chevron_left` / `chevron_right`) showing a compact ticket count badge when collapsed.
- **Mobile (`< lg`):** shows a compact top bar button ("เคสของเครื่องนี้ (N)") that toggles a drawer/collapsible panel so the form stays clean.
- **Card content:** Ticket number, status badge (`getPublicTrackStage`), `title`, truncated `description`, and when resolved (`isCompletedForUser` + `resolution` present), shows a compact `วิธีแก้ไข (Resolution)` preview block.
- **No reporter name or phone number** displayed anywhere in the sidebar or detail modal.
- **Click to view full detail:** Clicking any sidebar card opens a clean detail modal right on `/` (preserving any in-progress form text) displaying `ticketNo`, 3-step status progress, `title`, full `description`, and full `resolution` / `workaroundNote` once resolved — plus a link to open `/track?ticket=<ticketNo>`. Each card also has a subtle `×` to remove it from this browser's list.
- When a new ticket is submitted on `/`, `addRecentTicketNo(created.ticketNo)` immediately adds it and refreshes the sidebar list.

#### B. Public Tracking Page (`/track`)
- **Suffix disambiguation:** When `GET /api/track/[id]` returns `{ multiple: true, matches }`, displays a clean list of matching tickets (newest first) showing `ticketNo`, date, status badge, and `title`. Clicking any match loads that exact ticket (`GET /api/track/<exactTicketNo>`).
- **Recent tickets section:** Shows the same browser-saved tickets (live-fetched via `GET /api/track?tickets=...`) below the search bar whenever no specific ticket is currently open (and/or a quick "เคสของเครื่องนี้" toggle), with clicking any card immediately loading it into the main tracker view.

## 5. Verification Plan
- Unit/API tests in `tests/public-track-sanitization.test.ts` (or `tests/track-public.test.ts`):
  - `GET /api/track?tickets=...` returns sanitized tickets (no `reporterName`/`contactInfo`/`managerComment`), active-first ordering, and enforces max cap.
  - `GET /api/track/[id]` returns single object on exact or unique suffix match, and `{ multiple: true, matches }` sorted newest-first when multiple tickets share a suffix (e.g. `0003` across two months).
- `npx tsc --noEmit` and full `npm test` pass with zero failures.
