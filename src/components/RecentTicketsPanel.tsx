'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getPublicTrackStage, PublicTrackedIncident } from '@/lib/track-status';
import {
  clearRecentTicketNos,
  getRecentTicketNos,
  getSidebarCollapsed,
  removeRecentTicketNo,
  setSidebarCollapsed,
} from '@/lib/recent-tickets';

interface RecentTicketsPanelProps {
  variant: 'sidebar' | 'list';
  refreshSignal?: number;
  onSelectTicket?: (ticket: PublicTrackedIncident) => void;
}

function StatusBadge({ status }: { status: string }) {
  const { isCompletedForUser, isInProgress, step2Note } = getPublicTrackStage(status);
  if (isCompletedForUser) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        แก้ไขแล้ว
      </span>
    );
  }
  if (isInProgress) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        {step2Note || 'กำลังดำเนินการ'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
      <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
      รับแจ้งแล้ว
    </span>
  );
}

export default function RecentTicketsPanel({
  variant,
  refreshSignal = 0,
  onSelectTicket,
}: RecentTicketsPanelProps) {
  const [tickets, setTickets] = useState<PublicTrackedIncident[]>([]);
  const [loading, setLoading] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modalTicket, setModalTicket] = useState<PublicTrackedIncident | null>(null);

  useEffect(() => {
    setCollapsed(getSidebarCollapsed());
  }, []);

  const loadRecent = useCallback(async () => {
    const ids = getRecentTicketNos();
    if (ids.length === 0) {
      setTickets([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/track?tickets=${encodeURIComponent(ids.join(','))}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setTickets(Array.isArray(data.tickets) ? data.tickets : []);
      }
    } catch {
      // Ignore transient network errors for optional sidebar
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecent();
  }, [loadRecent, refreshSignal]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      setSidebarCollapsed(next);
      return next;
    });
  };

  const handleRemove = (e: React.MouseEvent, ticketNo: string) => {
    e.stopPropagation();
    removeRecentTicketNo(ticketNo);
    setTickets((prev) => prev.filter((t) => t.ticketNo !== ticketNo));
    if (modalTicket?.ticketNo === ticketNo) setModalTicket(null);
  };

  const handleClearAll = () => {
    clearRecentTicketNos();
    setTickets([]);
    setModalTicket(null);
  };

  const handleCardClick = (ticket: PublicTrackedIncident) => {
    if (onSelectTicket) {
      onSelectTicket(ticket);
    } else {
      setModalTicket(ticket);
    }
  };

  const activeCount = tickets.filter((t) => !getPublicTrackStage(t.status).isCompletedForUser).length;

  const renderCards = (asGrid = false) => {
    if (loading && tickets.length === 0) {
      return (
        <div className="py-6 text-center text-xs text-slate-400">กำลังโหลดเคสของเครื่องนี้...</div>
      );
    }
    if (tickets.length === 0) {
      return (
        <div className="py-6 px-3 text-center space-y-1">
          <span className="material-symbols-outlined text-[24px] text-slate-300">inbox</span>
          <p className="text-xs text-slate-500 font-medium">ยังไม่มีเคสที่แจ้งจากเครื่องนี้</p>
          <p className="text-[11px] text-slate-400">
            เมื่อแจ้งปัญหา ระบบจะจำเลขเคสไว้ที่นี่อัตโนมัติ (ไม่แสดงชื่อ/เบอร์)
          </p>
        </div>
      );
    }

    return (
      <div className={asGrid ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : 'space-y-2'}>
        {tickets.map((t) => {
          const { isCompletedForUser } = getPublicTrackStage(t.status);
          return (
            <div
              key={t.ticketNo}
              role="button"
              tabIndex={0}
              onClick={() => handleCardClick(t)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCardClick(t);
                }
              }}
              className="group relative rounded-xl border border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/30 p-3 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold text-sky-700 truncate">
                  {t.ticketNo}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <StatusBadge status={t.status} />
                  <button
                    type="button"
                    onClick={(e) => handleRemove(e, t.ticketNo)}
                    title="นำออกจากรายการเครื่องนี้"
                    aria-label={`ลบ ${t.ticketNo} ออกจากรายการเครื่องนี้`}
                    className="p-0.5 rounded text-slate-300 hover:text-slate-600 hover:bg-slate-100 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-800 line-clamp-1">{t.title}</p>
              <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">{t.description}</p>

              {isCompletedForUser && t.resolution && (
                <div className="pt-1 border-t border-emerald-100 text-[11px] text-emerald-800 line-clamp-2">
                  <span className="font-semibold">วิธีแก้: </span>
                  {t.resolution}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (variant === 'list') {
    if (tickets.length === 0 && !loading) return null;
    return (
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-2xs border border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-sky-600">history</span>
            <h2 className="text-xs sm:text-sm font-semibold text-slate-900">
              เคสที่แจ้งจากเครื่องนี้ ({tickets.length})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadRecent}
              className="text-[11px] text-slate-500 hover:text-sky-700 inline-flex items-center gap-0.5 cursor-pointer"
              title="รีเฟรชสถานะ"
            >
              <span className={`material-symbols-outlined text-[15px] ${loading ? 'animate-spin' : ''}`}>
                refresh
              </span>
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[11px] text-slate-400 hover:text-rose-600 cursor-pointer"
            >
              ล้างรายการ
            </button>
          </div>
        </div>
        {renderCards(true)}
      </div>
    );
  }

  // Sidebar variant (collapsible left panel on Desktop + toggle bar on Mobile)
  const modalStage = modalTicket ? getPublicTrackStage(modalTicket.status) : null;

  return (
    <>
      {/* Mobile Compact Toggle Bar (< lg) */}
      <div className="lg:hidden mb-3">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between text-xs font-semibold text-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-sky-600">history</span>
            <span>เคสของเครื่องนี้</span>
            <span className="px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-mono">
              {tickets.length}
            </span>
          </span>
          <span className="material-symbols-outlined text-[18px] text-slate-400">
            {mobileOpen ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {mobileOpen && (
          <div className="mt-2 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
            {tickets.length > 0 && (
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>คลิกที่เคสเพื่อดูรายละเอียด (ไม่แสดงชื่อ/เบอร์)</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  ล้างรายการ
                </button>
              </div>
            )}
            <div className="max-h-72 overflow-y-auto pr-0.5">{renderCards()}</div>
          </div>
        )}
      </div>

      {/* Desktop Collapsible Left Sidebar (>= lg) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white border border-slate-200 rounded-2xl shadow-sm transition-all duration-200 overflow-hidden self-start sticky top-20 ${
          collapsed ? 'w-12' : 'w-72 xl:w-80'
        }`}
      >
        {collapsed ? (
          <div className="flex flex-col items-center py-3 gap-3">
            <button
              type="button"
              onClick={toggleCollapse}
              title="ขยายแถบเคสของเครื่องนี้"
              aria-label="ขยายแถบเคสของเครื่องนี้"
              className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
            <button
              type="button"
              onClick={toggleCollapse}
              title={`เคสของเครื่องนี้ (${tickets.length})`}
              className="flex flex-col items-center gap-1 text-slate-500 hover:text-sky-700 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">history</span>
              <span className="px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-mono font-semibold">
                {tickets.length}
              </span>
              {activeCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500" title={`รอดำเนินการ ${activeCount} เคส`} />
              )}
            </button>
          </div>
        ) : (
          <>
            <div className="px-3.5 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[18px] text-sky-600 shrink-0">history</span>
                <span className="text-xs font-semibold text-slate-900 truncate">
                  เคสของเครื่องนี้ ({tickets.length})
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={loadRecent}
                  title="รีเฟรชสถานะ"
                  aria-label="รีเฟรชสถานะ"
                  className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                >
                  <span className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}>
                    refresh
                  </span>
                </button>
                <button
                  type="button"
                  onClick={toggleCollapse}
                  title="ย่อแถบด้านข้าง"
                  aria-label="ย่อแถบด้านข้าง"
                  className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>
              </div>
            </div>

            <div className="p-3 overflow-y-auto max-h-[calc(100vh-11rem)] space-y-2.5 bg-slate-50/40">
              {renderCards()}
            </div>

            {tickets.length > 0 && (
              <div className="px-3.5 py-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 bg-white">
                <span>คลิกเพื่อดูรายละเอียด</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="hover:text-rose-600 cursor-pointer"
                >
                  ล้างทั้งหมด
                </button>
              </div>
            )}
          </>
        )}
      </aside>

      {/* Ticket Detail Modal (on /) */}
      {modalTicket && modalStage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setModalTicket(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-mono font-semibold text-sky-700">
                    {modalTicket.ticketNo}
                  </span>
                  <StatusBadge status={modalTicket.status} />
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  แจ้งเมื่อ{' '}
                  {new Date(modalTicket.createdAt).toLocaleString('th-TH', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalTicket(null)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Compact 3-Step Progress */}
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      modalStage.isCompletedForUser ? 'bg-emerald-500' : 'bg-sky-500'
                    }`}
                    style={{ width: modalStage.progressWidth }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-medium text-slate-500">
                  <span className="text-sky-700">1. รับแจ้งแล้ว</span>
                  <span className={modalStage.isInProgress || modalStage.isCompletedForUser ? 'text-sky-700' : ''}>
                    2. {modalStage.step2Note || 'กำลังดำเนินการ'}
                  </span>
                  <span className={modalStage.isCompletedForUser ? 'text-emerald-700 font-semibold' : ''}>
                    3. แก้ไขเสร็จสิ้น
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900">{modalTicket.title}</h3>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {modalTicket.description}
                </div>
              </div>

              {modalStage.isCompletedForUser && modalTicket.resolution && (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                  <div className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">task_alt</span>
                    <span>ผลการแก้ไขปัญหา (Resolution)</span>
                  </div>
                  <p className="text-xs text-emerald-950 whitespace-pre-wrap leading-relaxed">
                    {modalTicket.resolution}
                  </p>
                  {modalTicket.workaroundNote && (
                    <p className="text-[11px] text-amber-800 pt-1 border-t border-emerald-200/70 whitespace-pre-wrap">
                      <span className="font-semibold">หมายเหตุ Workaround: </span>
                      {modalTicket.workaroundNote}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
              <Link
                href={`/track?ticket=${encodeURIComponent(modalTicket.ticketNo)}`}
                className="text-xs font-semibold text-sky-700 hover:underline inline-flex items-center gap-1"
              >
                <span>เปิดในหน้าติดตามเต็มจอ</span>
                <span className="material-symbols-outlined text-[15px]">open_in_new</span>
              </Link>
              <button
                type="button"
                onClick={() => setModalTicket(null)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
