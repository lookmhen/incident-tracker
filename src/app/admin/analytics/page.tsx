'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { CalendarIcon } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis } from 'recharts';
import type { RootCauseNode } from '@/components/ManageRootCausesModal';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';

interface RootCauseGroupedItem {
  parent: string;
  count: number;
  percentage: number;
  children: Array<{ name: string; fullPath: string; count: number; percentage: number }>;
}

interface AnalyticsData {
  summary: {
    total: number;
    resolvedCount: number;
    openCount: number;
    inProgressCount: number;
    onHoldCount?: number;
    criticalCount: number;
    externalUserCount?: number;
    resolutionRate: number;
    avgResolutionMins: number;
  };
  groupBy?: 'day' | 'month' | 'year';
  trend: Array<{ date: string; label?: string; total: number; high: number; resolved: number }>;
  byCategory: Array<{ name: string; count: number; percentage: number; color?: string }>;
  byRootCause?: Array<{ rootCause: string; count: number; percentage: number }>;
  byRootCauseGrouped?: RootCauseGroupedItem[];
  byDepartment: Array<{ department: string; count: number; percentage: number }>;
  byStatus: Array<{ status: string; count: number }>;
  byUrgency: Array<{ urgency: string; count: number }>;
  mttrByUrgency: Array<{ urgency: string; avgMins: number; count: number }>;
  mttrByCategory: Array<{ category: string; avgMins: number; count: number }>;
  backlogAging: Array<{ key: string; label: string; count: number }>;
  filterOptions?: {
    categories: string[];
    rootCauses?: string[];
    rootCauseTree?: RootCauseNode[];
    departments: string[];
  };
}

const COLORS = ['#0284c7', '#0ea5e9', '#38bdf8', '#6366f1', '#8b5cf6', '#ec4899', '#14b8a6'];

const STATUS_COLORS: Record<string, string> = {
  OPEN: '#0284c7',
  IN_PROGRESS: '#d97706',
  PENDING_CONFIRM: '#7c3aed',
  ON_HOLD: '#8b5cf6',
  RESOLVED: '#10b981',
  CLOSED: '#059669',
};

const TREND_CHART_CONFIG: ChartConfig = {
  total: { label: 'เข้าใหม่ (Created)', color: '#0284c7' },
  resolved: { label: 'ปิดแล้ว (Resolved)', color: '#10b981' },
};

const DEPT_CHART_CONFIG: ChartConfig = {
  count: { label: 'จำนวนเคส', color: '#6366f1' },
};

const STATUS_CHART_CONFIG: ChartConfig = {
  count: { label: 'จำนวนเคส', color: '#0284c7' },
};

const MTTR_CHART_CONFIG: ChartConfig = {
  avgMins: { label: 'MTTR เฉลี่ย', color: '#0ea5e9' },
};

const BACKLOG_CHART_CONFIG: ChartConfig = {
  count: { label: 'เคสค้าง', color: '#0284c7' },
};

const parseYmd = (s: string): Date | undefined => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const toYmd = (d?: Date): string => (d ? format(d, 'yyyy-MM-dd') : '');

const formatMins = (mins: number) => {
  if (mins <= 0) return '0 นาที';
  if (mins < 60) return `${mins} นาที`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) return remMins > 0 ? `${hours} ชม. ${remMins} น.` : `${hours} ชม.`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days} วัน ${remHours} ชม.` : `${days} วัน`;
};

export default function AnalyticsDashboardPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [groupBy, setGroupBy] = useState<'auto' | 'day' | 'month' | 'year'>('auto');
  const [showAllDepts, setShowAllDepts] = useState(false);
  const [showAllRootCauses, setShowAllRootCauses] = useState(false);
  const [urgencyFilter, setUrgencyFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [rootCauseParentFilter, setRootCauseParentFilter] = useState('ALL');
  const [rootCauseSubFilter, setRootCauseSubFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [externalFilter, setExternalFilter] = useState('ALL');
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  // null = custom range from the date inputs
  const [preset, setPreset] = useState<'7' | '30' | 'year' | 'all' | null>('all');
  const currentYear = new Date().getFullYear();

  const getEffectiveRootCause = (parent: string, sub: string) => {
    if (parent === 'ALL' || parent === 'Unspecified') return parent;
    return sub === 'ALL' ? parent : `${parent} > ${sub}`;
  };

  const fetchAnalytics = async (overrides?: {
    startDate?: string;
    endDate?: string;
    groupBy?: 'auto' | 'day' | 'month' | 'year';
    urgency?: string;
    category?: string;
    rootCause?: string;
    department?: string;
    resolvedByExternal?: string;
  }) => {
    setLoading(true);
    try {
      const s = overrides?.startDate !== undefined ? overrides.startDate : startDate;
      const e = overrides?.endDate !== undefined ? overrides.endDate : endDate;
      const g = overrides?.groupBy !== undefined ? overrides.groupBy : groupBy;
      const u = overrides?.urgency !== undefined ? overrides.urgency : urgencyFilter;
      const c = overrides?.category !== undefined ? overrides.category : categoryFilter;
      const rc =
        overrides?.rootCause !== undefined
          ? overrides.rootCause
          : getEffectiveRootCause(rootCauseParentFilter, rootCauseSubFilter);
      const d = overrides?.department !== undefined ? overrides.department : deptFilter;
      const ext = overrides?.resolvedByExternal !== undefined ? overrides.resolvedByExternal : externalFilter;

      const params = new URLSearchParams();
      if (s) params.set('startDate', s);
      if (e) params.set('endDate', e);
      if (g && g !== 'auto') params.set('groupBy', g);
      if (u !== 'ALL') params.set('urgency', u);
      if (c !== 'ALL') params.set('category', c);
      if (rc !== 'ALL') params.set('rootCause', rc);
      if (d !== 'ALL') params.set('department', d);
      if (ext !== 'ALL') params.set('resolvedByExternal', ext);

      const res = await fetch(`/api/incidents/analytics?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const applyPreset = (days: number | null) => {
    setGroupBy('auto');
    if (days === null) {
      setPreset('all');
      setStartDate('');
      setEndDate('');
      fetchAnalytics({ startDate: '', endDate: '', groupBy: 'auto' });
      return;
    }
    setPreset(days === 7 ? '7' : '30');
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    // sv-SE formats as YYYY-MM-DD in local time (toISOString is UTC, off by a day in UTC+7)
    const sStr = start.toLocaleDateString('sv-SE');
    const eStr = end.toLocaleDateString('sv-SE');
    setStartDate(sStr);
    setEndDate(eStr);
    fetchAnalytics({ startDate: sStr, endDate: eStr, groupBy: 'auto' });
  };

  const applyYearPreset = (year = currentYear) => {
    setPreset('year');
    const sStr = `${year}-01-01`;
    const eStr = `${year}-12-31`;
    setStartDate(sStr);
    setEndDate(eStr);
    setGroupBy('month');
    fetchAnalytics({ startDate: sStr, endDate: eStr, groupBy: 'month' });
  };

  const presetClass = (p: typeof preset) =>
    `px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
      preset === p
        ? 'bg-sky-600 text-white border-sky-600 font-semibold'
        : 'bg-white hover:bg-sky-50 border-slate-200 text-slate-600'
    }`;

  const getExportUrl = () => {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (urgencyFilter !== 'ALL') params.set('urgency', urgencyFilter);
    if (categoryFilter !== 'ALL') params.set('category', categoryFilter);
    const activeRootCause = getEffectiveRootCause(rootCauseParentFilter, rootCauseSubFilter);
    if (activeRootCause !== 'ALL') params.set('rootCause', activeRootCause);
    if (deptFilter !== 'ALL') params.set('department', deptFilter);
    if (externalFilter !== 'ALL') params.set('resolvedByExternal', externalFilter);
    return `/api/incidents/export?${params.toString()}`;
  };

  const rootCauseTreeOptions: RootCauseNode[] = (() => {
    const tree = data?.filterOptions?.rootCauseTree;
    if (tree && tree.length > 0) return tree;
    const flat = data?.filterOptions?.rootCauses || [];
    const map = new Map<string, string[]>();
    for (const item of flat) {
      const sep = item.indexOf(' > ');
      const parent = sep >= 0 ? item.slice(0, sep).trim() : item.trim();
      const child = sep >= 0 ? item.slice(sep + 3).trim() : '';
      if (!parent || parent === 'Unspecified') continue;
      const children = map.get(parent) || [];
      if (child && !children.includes(child)) children.push(child);
      map.set(parent, children);
    }
    return Array.from(map.entries()).map(([name, children]) => ({ name, children }));
  })();
  const selectedRootCauseNode = rootCauseTreeOptions.find((n) => n.name === rootCauseParentFilter);
  const rootCauseSubOptions = selectedRootCauseNode?.children || [];

  const selectedDateRange: DateRange | undefined =
    startDate || endDate
      ? { from: parseYmd(startDate), to: parseYmd(endDate) }
      : undefined;

  const totalBacklogAging = data?.backlogAging.reduce((acc, b) => acc + b.count, 0) || 0;
  const visibleDepts = showAllDepts ? data?.byDepartment || [] : (data?.byDepartment || []).slice(0, 5);
  const categoryChartData = (data?.byCategory || []).map((cat, idx) => ({
    ...cat,
    fill: cat.color || COLORS[idx % COLORS.length],
  }));
  const categoryChartConfig: ChartConfig = categoryChartData.reduce((acc, cat) => {
    acc[cat.name] = { label: cat.name, color: cat.fill };
    return acc;
  }, {} as ChartConfig);
  const totalCategoryCount = categoryChartData.reduce((sum, c) => sum + c.count, 0);

  return (
    <div className="w-full bg-[#f5f7fa] min-h-[calc(100vh-4rem)] py-8 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar & shadcn Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div>
            <h1 className="text-2xl font-headline font-semibold text-slate-900 tracking-tight">
              IT Incident Analytics &amp; SLA Metrics
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">รายงานภาพรวมและประสิทธิภาพการแก้ไขปัญหา IT</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* shadcn Date Range Picker */}
            <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100/80 px-3 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                >
                  <CalendarIcon className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                  <span className="font-mono">
                    {selectedDateRange?.from
                      ? selectedDateRange.to
                        ? `${format(selectedDateRange.from, 'dd/MM/yyyy')} – ${format(selectedDateRange.to, 'dd/MM/yyyy')}`
                        : format(selectedDateRange.from, 'dd/MM/yyyy')
                      : 'เลือกช่วงวันที่ (ทั้งหมด)'}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3" align="start">
                <Calendar
                  mode="range"
                  numberOfMonths={2}
                  selected={selectedDateRange}
                  onSelect={(range) => {
                    setStartDate(toYmd(range?.from));
                    setEndDate(toYmd(range?.to));
                  }}
                />
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreset('all');
                      setStartDate('');
                      setEndDate('');
                      setGroupBy('auto');
                      setDatePopoverOpen(false);
                      fetchAnalytics({ startDate: '', endDate: '', groupBy: 'auto' });
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    ล้างช่วงวัน
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const effectiveEnd = endDate || startDate;
                      if (effectiveEnd !== endDate) setEndDate(effectiveEnd);
                      setPreset(null);
                      setGroupBy('auto');
                      setDatePopoverOpen(false);
                      fetchAnalytics({ startDate, endDate: effectiveEnd, groupBy: 'auto' });
                    }}
                    className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    ใช้งานช่วงวันที่นี้
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Urgency Select */}
            <Select
              value={urgencyFilter}
              onValueChange={(v) => {
                setUrgencyFilter(v);
                fetchAnalytics({ urgency: v });
              }}
            >
              <SelectTrigger aria-label="Filter by urgency" className="w-[132px]">
                <SelectValue placeholder="Urgency: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Urgency: All</SelectItem>
                <SelectItem value="HIGH">P1 - High</SelectItem>
                <SelectItem value="MEDIUM">P2 - Medium</SelectItem>
                <SelectItem value="LOW">P3 - Low</SelectItem>
              </SelectContent>
            </Select>

            {/* Category Select */}
            <Select
              value={categoryFilter}
              onValueChange={(v) => {
                setCategoryFilter(v);
                fetchAnalytics({ category: v });
              }}
            >
              <SelectTrigger aria-label="Filter by category" className="w-[148px]">
                <SelectValue placeholder="Category: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Category: All</SelectItem>
                {(data?.filterOptions?.categories || []).map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Root Cause Select */}
            <Select
              value={rootCauseParentFilter}
              onValueChange={(v) => {
                setRootCauseParentFilter(v);
                setRootCauseSubFilter('ALL');
                fetchAnalytics({ rootCause: getEffectiveRootCause(v, 'ALL') });
              }}
            >
              <SelectTrigger aria-label="Filter by root cause" className="w-[152px]">
                <SelectValue placeholder="Root Cause: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Root Cause: All</SelectItem>
                {rootCauseTreeOptions.map((node) => (
                  <SelectItem key={node.name} value={node.name}>
                    {node.name}
                  </SelectItem>
                ))}
                <SelectItem value="Unspecified">Unspecified</SelectItem>
              </SelectContent>
            </Select>

            {rootCauseParentFilter !== 'ALL' &&
              rootCauseParentFilter !== 'Unspecified' &&
              rootCauseSubOptions.length > 0 && (
                <Select
                  value={rootCauseSubFilter}
                  onValueChange={(v) => {
                    setRootCauseSubFilter(v);
                    fetchAnalytics({ rootCause: getEffectiveRootCause(rootCauseParentFilter, v) });
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter by root cause sub-branch"
                    className="w-[145px] bg-indigo-50/70 border-indigo-200 text-indigo-800"
                  >
                    <SelectValue placeholder="Sub: All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Sub: All</SelectItem>
                    {rootCauseSubOptions.map((child) => (
                      <SelectItem key={child} value={child}>
                        {child}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

            {/* Department Select */}
            <Select
              value={deptFilter}
              onValueChange={(v) => {
                setDeptFilter(v);
                fetchAnalytics({ department: v });
              }}
            >
              <SelectTrigger aria-label="Filter by department" className="w-[140px]">
                <SelectValue placeholder="Dept: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Dept: All</SelectItem>
                {(data?.filterOptions?.departments || []).map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Solver Select */}
            <Select
              value={externalFilter}
              onValueChange={(v) => {
                setExternalFilter(v);
                fetchAnalytics({ resolvedByExternal: v });
              }}
            >
              <SelectTrigger aria-label="Filter by solver" className="w-[132px]">
                <SelectValue placeholder="Solver: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Solver: All</SelectItem>
                <SelectItem value="false">IT Team</SelectItem>
                <SelectItem value="true">External User</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => applyPreset(7)}
                aria-pressed={preset === '7'}
                className={presetClass('7')}
              >
                7 วัน
              </button>
              <button
                type="button"
                onClick={() => applyPreset(30)}
                aria-pressed={preset === '30'}
                className={presetClass('30')}
              >
                30 วัน
              </button>
              <button
                type="button"
                onClick={() => applyYearPreset()}
                aria-pressed={preset === 'year'}
                className={presetClass('year')}
                title={`ดูแนวโน้มตลอดทั้งปี ${currentYear} (12 เดือน)`}
              >
                ปีนี้ (12 เดือน)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(null)}
                aria-pressed={preset === 'all'}
                className={presetClass('all')}
              >
                ทั้งหมด
              </button>
            </div>

            <a
              href={getExportUrl()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">table_view</span>
              <span>Export Excel (.CSV)</span>
            </a>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-medium">Total Incidents</div>
            <div className="text-3xl font-semibold tabular-nums text-slate-900 mt-2">{data?.summary.total || 0}</div>
            <div className="text-xs text-slate-500 mt-2 tabular-nums">
              Open: <strong className="text-sky-700 font-semibold">{data?.summary.openCount || 0}</strong> • In Progress:{' '}
              <strong className="text-amber-600 font-semibold">{data?.summary.inProgressCount || 0}</strong>
              {(data?.summary.onHoldCount || 0) > 0 && (
                <>
                  {' '}
                  • On Hold: <strong className="text-violet-700 font-semibold">{data?.summary.onHoldCount}</strong>
                </>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-medium">Resolution Rate (SLA)</div>
            <div className="text-3xl font-semibold tabular-nums text-emerald-600 mt-2">
              {data?.summary.resolutionRate || 0}%
            </div>
            <div className="text-xs text-slate-500 mt-2 tabular-nums">
              แก้ไขสำเร็จแล้ว {data?.summary.resolvedCount || 0} จาก {data?.summary.total || 0} เคส
              {(data?.summary.externalUserCount || 0) > 0 && (
                <>
                  {' '}
                  • External User: <strong className="text-teal-700 font-semibold">{data?.summary.externalUserCount}</strong>
                </>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-medium">Critical • High Urgency</div>
            <div className="text-3xl font-semibold tabular-nums text-rose-600 mt-2">{data?.summary.criticalCount || 0}</div>
            <div className="text-xs text-slate-500 mt-2">เคสเร่งด่วนระดับ P1 Blocker</div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-medium">Avg Resolution Time (MTTR)</div>
            <div className="text-3xl font-semibold tabular-nums text-sky-700 mt-2">
              {data?.summary.avgResolutionMins || 0} <span className="text-sm font-normal text-slate-500">mins</span>
            </div>
            <div className="text-xs text-slate-500 mt-2">ค่าเฉลี่ยเวลาตั้งแต่รับแจ้งจนปิดเคส</div>
          </div>
        </div>

        {/* 2-Column Stacked Grid (3 cards left, 3 cards right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Chart 1 (Trend), Chart 2 (Category), Chart 3 (Top Departments) */}
          <div className="space-y-6">
            {/* Chart 1: Trend Over Time */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    1. แนวโน้มเข้าใหม่ vs ปิดแล้ว ({data?.groupBy === 'year' ? 'รายปี' : data?.groupBy === 'month' ? 'รายเดือน' : 'รายวัน'})
                  </h2>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-xs bg-sky-500 inline-block"></span>
                      เข้าใหม่ (Created)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block"></span>
                      ปิดแล้ว (Resolved)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs self-start sm:self-auto">
                  {(
                    [
                      { key: 'year', label: 'รายปี' },
                      { key: 'month', label: 'รายเดือน' },
                      { key: 'day', label: 'รายวัน' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setGroupBy(opt.key);
                        fetchAnalytics({ groupBy: opt.key });
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        data?.groupBy === opt.key
                          ? 'bg-white text-sky-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {!data || data.trend.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-xs text-slate-400">ไม่มีข้อมูลในช่วงเวลานี้</div>
              ) : (
                <ChartContainer config={TREND_CHART_CONFIG} className="h-60">
                  <BarChart
                    data={data.trend.map((t) => ({ ...t, displayLabel: t.label || t.date }))}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="displayLabel"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      fontSize={11}
                    />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(val) => `${val} เคส`}
                        />
                      }
                    />
                    <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                    <Bar dataKey="resolved" fill="var(--color-resolved)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ChartContainer>
              )}
            </div>

            {/* Chart 2: Category Distribution (Donut PieChart + Legend) */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">2. สัดส่วนปัญหาแยกตามหมวดหมู่ (By Category)</h2>
                  <p className="text-[11px] text-slate-500">วิเคราะห์หมวดหมู่ระบบที่มีการแจ้งปัญหามากที่สุด</p>
                </div>
                <span className="material-symbols-outlined text-sky-600">pie_chart</span>
              </div>

              {!data || categoryChartData.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">ไม่มีข้อมูลในช่วงเวลานี้</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <ChartContainer config={categoryChartConfig} className="h-52">
                    <PieChart>
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            hideLabel
                            formatter={(val, _name, item) => {
                              const pct = typeof item.payload?.percentage === 'number' ? item.payload.percentage : 0;
                              return `${val} เคส (${pct}%)`;
                            }}
                          />
                        }
                      />
                      <Pie
                        data={categoryChartData}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={2}
                        strokeWidth={2}
                      >
                        {categoryChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                        <Label
                          content={({ viewBox }) => {
                            if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                              return (
                                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                                  <tspan
                                    x={viewBox.cx}
                                    y={viewBox.cy}
                                    className="fill-slate-900 text-2xl font-bold"
                                  >
                                    {totalCategoryCount}
                                  </tspan>
                                  <tspan
                                    x={viewBox.cx}
                                    y={(viewBox.cy || 0) + 18}
                                    className="fill-slate-400 text-[11px]"
                                  >
                                    เคสทั้งหมด
                                  </tspan>
                                </text>
                              );
                            }
                            return null;
                          }}
                        />
                      </Pie>
                    </PieChart>
                  </ChartContainer>

                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {categoryChartData.map((cat) => (
                      <div key={cat.name} className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-slate-700 flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.fill }}
                          />
                          <span className="truncate">{cat.name}</span>
                        </span>
                        <span className="font-mono text-slate-600 shrink-0 tabular-nums">
                          <strong>{cat.count}</strong> ({cat.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Chart 3: Top Departments (Horizontal BarChart + Expand / Collapse) */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    3. อันดับแผนกที่แจ้งปัญหามากที่สุด (Top Departments)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    จัดอันดับตามจำนวนครั้งที่ส่งฟอร์มแจ้งปัญหา
                    {data && data.byDepartment.length > 5 && !showAllDepts ? ` (แสดง 5 จาก ${data.byDepartment.length} แผนก)` : ''}
                  </p>
                </div>
                <span className="material-symbols-outlined text-sky-600 shrink-0">apartment</span>
              </div>

              {!data || visibleDepts.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">ไม่มีข้อมูลในช่วงเวลานี้</div>
              ) : (
                <ChartContainer
                  config={DEPT_CHART_CONFIG}
                  style={{ height: Math.max(180, visibleDepts.length * 36) }}
                >
                  <BarChart
                    data={visibleDepts}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis
                      type="category"
                      dataKey="department"
                      width={110}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(val, _name, item) => {
                            const pct = typeof item.payload?.percentage === 'number' ? item.payload.percentage : 0;
                            return `${val} เคส (${pct}%)`;
                          }}
                        />
                      }
                    />
                    <Bar dataKey="count" fill="var(--color-count)" radius={[0, 6, 6, 0]} barSize={18} />
                  </BarChart>
                </ChartContainer>
              )}

              {data && data.byDepartment.length > 5 && (
                <div className="pt-2 border-t border-slate-100 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllDepts((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 text-xs font-semibold text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {showAllDepts ? 'expand_less' : 'expand_more'}
                    </span>
                    <span>
                      {showAllDepts ? 'ย่อเหลือ 5 อันดับแรก' : `แสดงทั้งหมด (${data.byDepartment.length} แผนก)`}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Chart 4, Chart 5, Chart 6 */}
          <div className="space-y-6">
            {/* Chart 4: Resolution Efficiency & Status Breakdown */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    4. ประสิทธิภาพการแก้ไขและสถานะเคส (Resolution &amp; SLA Status)
                  </h2>
                  <p className="text-[11px] text-slate-500">สัดส่วนสถานะการดำเนินงานและระดับความรุนแรง</p>
                </div>
                <span className="material-symbols-outlined text-sky-600">task_alt</span>
              </div>

              {!data || data.byStatus.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">ไม่มีข้อมูลในช่วงเวลานี้</div>
              ) : (
                <ChartContainer config={STATUS_CHART_CONFIG} className="h-44">
                  <BarChart data={data.byStatus} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="status" tickLine={false} axisLine={false} fontSize={10} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
                    <ChartTooltip content={<ChartTooltipContent formatter={(val) => `${val} เคส`} />} />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={38}>
                      {data.byStatus.map((st) => (
                        <Cell key={st.status} fill={STATUS_COLORS[st.status] || '#0284c7'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              )}

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-semibold text-slate-700">สัดส่วนตามระดับความเร่งด่วน (Urgency Mix)</div>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  {data?.byUrgency.map((u) => (
                    <div
                      key={u.urgency}
                      className={`p-2.5 rounded-xl border text-xs ${
                        u.urgency === 'HIGH'
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : u.urgency === 'MEDIUM'
                          ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                    >
                      <div className="font-bold">{u.urgency}</div>
                      <div className="text-base font-mono font-bold mt-0.5">{u.count}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Chart 5: MTTR Breakdown by Urgency & Category */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    5. ความเร็วแก้ไขเฉลี่ยแยกมิติ (MTTR Breakdown)
                  </h2>
                  <p className="text-[11px] text-slate-500">เวลาเฉลี่ยตั้งแต่เปิดเคสจนปิดแยกตามความเร่งด่วนและหมวดหมู่</p>
                </div>
                <span className="material-symbols-outlined text-sky-600">speed</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                {(data?.mttrByUrgency || []).map((m) => (
                  <div
                    key={m.urgency}
                    className={`p-3 rounded-xl border text-xs ${
                      m.urgency === 'HIGH'
                        ? 'bg-rose-50/70 border-rose-200 text-rose-800'
                        : m.urgency === 'MEDIUM'
                        ? 'bg-amber-50/70 border-amber-200 text-amber-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-[11px]">{m.urgency}</div>
                    <div className="text-sm font-mono font-bold mt-1">
                      {m.count > 0 ? formatMins(m.avgMins) : '-'}
                    </div>
                    <div className="text-[10px] opacity-75 mt-0.5">{m.count} เคส</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700">MTTR รายหมวดหมู่ (เรียงจากช้าสุด)</div>
                {!data || data.mttrByCategory.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">ยังไม่มีข้อมูลปิดเคสที่มีเวลาอ้างอิง</div>
                ) : (
                  <ChartContainer
                    config={MTTR_CHART_CONFIG}
                    style={{ height: Math.max(160, data.mttrByCategory.length * 34) }}
                  >
                    <BarChart
                      data={data.mttrByCategory}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                      <XAxis type="number" tickLine={false} axisLine={false} fontSize={11} />
                      <YAxis
                        type="category"
                        dataKey="category"
                        width={110}
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(val, _name, item) => {
                              const mins = Number(val) || 0;
                              const cnt = typeof item.payload?.count === 'number' ? item.payload.count : 0;
                              return `${formatMins(mins)} (${cnt} เคส)`;
                            }}
                          />
                        }
                      />
                      <Bar dataKey="avgMins" fill="var(--color-avgMins)" radius={[0, 6, 6, 0]} barSize={18} />
                    </BarChart>
                  </ChartContainer>
                )}
              </div>
            </div>

            {/* Chart 6: Backlog Aging */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    6. อายุเคสที่ยังค้างอยู่ (Backlog Aging)
                  </h2>
                  <p className="text-[11px] text-slate-500">ติดตามระยะเวลาค้างของเคส OPEN และ IN_PROGRESS เพื่อกันเคสตกหล่น</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-mono font-semibold tabular-nums">
                  ค้าง {totalBacklogAging} เคส
                </span>
              </div>

              {(data?.summary.onHoldCount || 0) > 0 && (
                <div className="px-3 py-2 rounded-xl bg-violet-50 border border-violet-200 text-[11px] text-violet-800 flex items-center justify-between">
                  <span>พักรอ Solution (On Hold — แยกออกจากคิวค้าง &amp; MTTR):</span>
                  <strong className="font-mono font-semibold tabular-nums">{data?.summary.onHoldCount} เคส</strong>
                </div>
              )}

              {totalBacklogAging === 0 ? (
                <div className="py-12 text-center text-xs text-emerald-600 font-medium bg-emerald-50/50 rounded-xl border border-emerald-100">
                  ไม่มีเคสเปิดค้างในช่วงตัวกรองที่เลือก
                </div>
              ) : (
                <ChartContainer config={BACKLOG_CHART_CONFIG} className="h-48">
                  <BarChart
                    data={data?.backlogAging || []}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(val) => {
                            const n = Number(val) || 0;
                            const pct = totalBacklogAging > 0 ? Math.round((n / totalBacklogAging) * 100) : 0;
                            return `${n} เคส (${pct}%)`;
                          }}
                        />
                      }
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
                      {(data?.backlogAging || []).map((b) => (
                        <Cell
                          key={b.key}
                          fill={
                            b.key === 'over_7d' ? '#f43f5e' : b.key === '4_7d' ? '#f59e0b' : '#0284c7'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              )}
            </div>
          </div>
        </div>

        {/* Chart 7: Full-width Root Cause Analysis */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  7. การวิเคราะห์ต้นตอปัญหา (Root Cause Breakdown)
                </h2>
                <p className="text-[11px] text-slate-500">จำแนกสาเหตุต้นตอที่แท้จริง เช่น Human, System, Data</p>
              </div>
              <span className="material-symbols-outlined text-indigo-600">troubleshoot</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {data?.byRootCauseGrouped && data.byRootCauseGrouped.length > 0 ? (
                (showAllRootCauses ? data.byRootCauseGrouped : data.byRootCauseGrouped.slice(0, 6)).map((group, idx) => {
                  const barColor =
                    group.parent === 'Unspecified' ? '#94a3b8' : COLORS[(idx + 3) % COLORS.length];
                  return (
                    <div key={group.parent} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-bold text-slate-900 truncate">{group.parent}</span>
                          <span className="font-mono text-indigo-700 font-bold shrink-0">
                            {group.count} เคส ({group.percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.max(group.percentage, 4)}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                      </div>

                      {group.children.length > 0 && (
                        <div className="pl-3 border-l-2 border-indigo-200 space-y-2 pt-0.5">
                          {group.children.map((child) => (
                            <div key={child.fullPath} className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] gap-2">
                                <span className="font-medium text-slate-700 truncate">{child.name}</span>
                                <span className="font-mono text-slate-600 shrink-0">
                                  <strong>{child.count}</strong> ({child.percentage}%)
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${child.count > 0 ? Math.max(child.percentage, 4) : 0}%`,
                                    backgroundColor: barColor,
                                    opacity: 0.78,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : !data || !data.byRootCause || data.byRootCause.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3 py-8 text-center text-xs text-slate-400">
                  ไม่มีข้อมูลในช่วงเวลานี้
                </div>
              ) : (
                data.byRootCause.map((rc, idx) => (
                  <div key={rc.rootCause} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{rc.rootCause}</span>
                      <span className="font-mono text-indigo-700 font-bold">
                        {rc.count} เคส ({rc.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(rc.percentage, 4)}%`,
                          backgroundColor: rc.rootCause === 'Unspecified' ? '#94a3b8' : COLORS[(idx + 3) % COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {data?.byRootCauseGrouped && data.byRootCauseGrouped.length > 6 && (
              <div className="pt-2 border-t border-slate-100 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllRootCauses((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {showAllRootCauses ? 'expand_less' : 'expand_more'}
                  </span>
                  <span>
                    {showAllRootCauses
                      ? 'ย่อเหลือ 6 อันดับแรก'
                      : `แสดงทั้งหมด (${data.byRootCauseGrouped.length} รายการ)`}
                  </span>
                </button>
              </div>
            )}
          </div>
      </div>
    </div>
  );
}
