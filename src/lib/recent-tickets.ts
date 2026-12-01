const RECENT_TICKETS_KEY = 'incidenthub_recent_tickets';
const SIDEBAR_COLLAPSED_KEY = 'incidenthub_sidebar_collapsed';
const MAX_RECENT_TICKETS = 15;

export function getRecentTicketNos(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .slice(0, MAX_RECENT_TICKETS);
  } catch {
    return [];
  }
}

export function addRecentTicketNo(ticketNo: string): string[] {
  const clean = ticketNo.trim();
  if (!clean) return getRecentTicketNos();
  const next = [clean, ...getRecentTicketNos().filter((t) => t !== clean)].slice(0, MAX_RECENT_TICKETS);
  try {
    localStorage.setItem(RECENT_TICKETS_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function removeRecentTicketNo(ticketNo: string): string[] {
  const next = getRecentTicketNos().filter((t) => t !== ticketNo);
  try {
    localStorage.setItem(RECENT_TICKETS_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function clearRecentTicketNos(): void {
  try {
    localStorage.removeItem(RECENT_TICKETS_KEY);
  } catch {}
}

export function getSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0');
  } catch {}
}
