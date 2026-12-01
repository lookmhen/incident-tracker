export interface CategoryIconPreset {
  name: string;
  label: string;
}

export const CATEGORY_ICON_PRESETS: CategoryIconPreset[] = [
  { name: 'support_agent', label: 'Helpdesk' },
  { name: 'database', label: 'SAP / Database' },
  { name: 'dns', label: 'Server' },
  { name: 'lan', label: 'Network / LAN' },
  { name: 'wifi', label: 'Wi-Fi' },
  { name: 'hub', label: 'Interface / API' },
  { name: 'desktop_windows', label: 'PC / Hardware' },
  { name: 'print', label: 'Printer' },
  { name: 'mail', label: 'Email' },
  { name: 'security', label: 'Security' },
  { name: 'lock', label: 'Access / Account' },
  { name: 'apps', label: 'Software / App' },
  { name: 'cloud', label: 'Cloud' },
  { name: 'bug_report', label: 'Diagnostic / Bug' },
  { name: 'folder', label: 'File / Drive' },
  { name: 'build', label: 'Maintenance' },
  { name: 'settings', label: 'System' },
  { name: 'phone_in_talk', label: 'Phone / VoIP' },
];

export function isValidCategoryIcon(icon?: string | null): boolean {
  return Boolean(icon && /^[a-z0-9_]{1,40}$/.test(icon.trim()));
}

export function resolveCategoryIcon(cat: { icon?: string | null; slug?: string | null }): string {
  const explicit = cat.icon?.trim();
  if (explicit && isValidCategoryIcon(explicit)) return explicit;

  const slug = (cat.slug || '').toLowerCase();
  if (slug.includes('sap') || slug.includes('db') || slug.includes('data')) return 'database';
  if (slug.includes('server') || slug.includes('infra')) return 'dns';
  if (slug.includes('wifi')) return 'wifi';
  if (slug.includes('net')) return 'lan';
  if (slug.includes('interface') || slug.includes('api')) return 'hub';
  if (slug.includes('diag') || slug.includes('bug')) return 'bug_report';
  if (slug.includes('print')) return 'print';
  if (slug.includes('mail')) return 'mail';
  if (slug.includes('sec')) return 'security';
  return 'support_agent';
}
