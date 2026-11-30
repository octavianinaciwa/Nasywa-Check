import {
  Menu,
  RefreshCw,
  Download,
  CheckCircle2,
  CloudOff,
  Loader2,
} from 'lucide-react';
import type { PageId, SheetsConnectionState } from '../types/vibecheck';

interface TopHeaderProps {
  activePage: PageId;
  connectionState: SheetsConnectionState;
  lastSyncedAt: string | null;
  onOpenMobileMenu: () => void;
  onSyncSheets: () => void;
  onExportCSV: () => void;
  canExportCSV: boolean;
}

const PAGE_TITLES: Record<PageId, { title: string; breadcrumb: string }> = {
  scanner: {
    title: 'Chat Vibe Scanner',
    breadcrumb: 'Workspace / Analisis Percakapan',
  },
  dashboard: {
    title: 'Dashboard Tren Vibe',
    breadcrumb: 'Workspace / Ringkasan & Statistik',
  },
  history: {
    title: 'Riwayat & Log Analisis',
    breadcrumb: 'Workspace / Arsip Google Sheets',
  },
  guide: {
    title: 'Panduan Sinyal & Catatan',
    breadcrumb: 'Workspace / Kamus & Jurnal Refleksi',
  },
};

export function TopHeader({
  activePage,
  connectionState,
  lastSyncedAt,
  onOpenMobileMenu,
  onSyncSheets,
  onExportCSV,
  canExportCSV,
}: TopHeaderProps) {
  const pageInfo = PAGE_TITLES[activePage];

  const formatSyncTime = (iso: string | null) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <header className="bg-white border-b border-[#EFE4EA] px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="p-2 rounded-lg text-[#4A1942] hover:bg-[#FAF1F5] lg:hidden shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE185D]"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="text-xs text-[#7D5871] truncate">
            {pageInfo.breadcrumb}
          </div>
          <h1 className="font-display font-bold text-lg sm:text-xl text-[#2A1124] truncate">
            {pageInfo.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {/* Google Sheets Connection Status Badge */}
        <div
          className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 ${
            connectionState === 'connected'
              ? 'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]'
              : connectionState === 'syncing'
              ? 'bg-[#FDF2F8] text-[#9D174D] border-[#FBCFE8]'
              : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
          }`}
          title={
            lastSyncedAt
              ? `Terakhir sinkronisasi pukul ${formatSyncTime(lastSyncedAt)}`
              : 'Status koneksi Google Sheets'
          }
        >
          {connectionState === 'connected' && (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Google Sheets Terhubung
                {lastSyncedAt ? ` · ${formatSyncTime(lastSyncedAt)}` : ''}
              </span>
            </>
          )}
          {connectionState === 'syncing' && (
            <>
              <Loader2
                className="w-3.5 h-3.5 shrink-0 animate-spin"
                aria-hidden="true"
              />
              <span>Menyinkronkan Sheets...</span>
            </>
          )}
          {connectionState === 'offline' && (
            <>
              <CloudOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Cache Lokal (Offline)</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onSyncSheets}
          disabled={connectionState === 'syncing'}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5D4DE] bg-white text-[#4A1942] text-xs font-semibold hover:bg-[#FDF2F7] hover:border-[#F472B6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE185D]"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 shrink-0 ${
              connectionState === 'syncing' ? 'animate-spin' : ''
            }`}
            aria-hidden="true"
          />
          <span>Sync Sheets</span>
        </button>

        <button
          type="button"
          onClick={onExportCSV}
          disabled={!canExportCSV}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#4A1942] text-white text-xs font-semibold hover:bg-[#612357] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE185D]"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">Export CSV</span>
          <span className="md:hidden">CSV</span>
        </button>
      </div>
    </header>
  );
}
