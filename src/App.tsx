import { useCallback, useEffect, useState } from 'react';
import type {
  AnalysisHistoryItem,
  ChatAnalysisResult,
  CommunicationIndicator,
  PageId,
  ReflectionNote,
  SheetsConnectionState,
} from './types/vibecheck';
import {
  DEFAULT_INDICATORS,
  appendHistoryToSheets,
  appendReflectionToSheets,
  deleteHistoryFromSheets,
  deleteReflectionFromSheets,
  exportHistoryToCSV,
  fetchSheetsData,
  loadLocalCache,
  saveLocalCache,
  saveSuggestionsCache,
} from './services/sheetsService';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { ScannerPage } from './components/ScannerPage';
import { DashboardPage } from './components/DashboardPage';
import { HistoryPage } from './components/HistoryPage';
import { GuideNotesPage } from './components/GuideNotesPage';
import { HistoryDetailModal } from './components/HistoryDetailModal';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('scanner');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [history, setHistory] = useState<AnalysisHistoryItem[]>(() => {
    return loadLocalCache().history;
  });
  const [indicators, setIndicators] = useState<CommunicationIndicator[]>(() => {
    return loadLocalCache().indicators || DEFAULT_INDICATORS;
  });
  const [reflections, setReflections] = useState<ReflectionNote[]>(() => {
    return loadLocalCache().reflections;
  });

  const [connectionState, setConnectionState] =
    useState<SheetsConnectionState>('syncing');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [selectedHistoryItem, setSelectedHistoryItem] =
    useState<AnalysisHistoryItem | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'info' | 'error' = 'info') => {
      const id = Date.now();
      setToast({ id, message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3600);
    },
    []
  );

  const syncWithSheets = useCallback(
    async (silent = false) => {
      setConnectionState('syncing');
      try {
        const data = await fetchSheetsData();
        setHistory((prev) => {
          // Merge remote rows with any locally pending entries not yet returned by Sheets
          const remoteIds = new Set(data.history.map((h) => h.id_analisis));
          const localOnly = prev.filter((p) => !remoteIds.has(p.id_analisis));
          const merged =
            data.history.length > 0 || localOnly.length === 0
              ? [...localOnly, ...data.history]
              : prev;
          saveLocalCache({ history: merged });
          return merged;
        });

        setIndicators(data.indicators);
        setReflections((prev) => {
          const remoteIds = new Set(data.reflections.map((r) => r.id_catatan));
          const localOnly = prev.filter((p) => !remoteIds.has(p.id_catatan));
          const merged =
            data.reflections.length > 0 || localOnly.length === 0
              ? [...localOnly, ...data.reflections]
              : prev;
          saveLocalCache({ reflections: merged });
          return merged;
        });

        setConnectionState('connected');
        setLastSyncedAt(data.timestamp);
        if (!silent) {
          showToast('Data berhasil disinkronkan dengan Google Sheets.', 'success');
        }
      } catch {
        setConnectionState('offline');
        if (!silent) {
          showToast(
            'Tidak dapat menjangkau Google Sheets. Menggunakan data cache lokal.',
            'error'
          );
        }
      }
    },
    [showToast]
  );

  useEffect(() => {
    void syncWithSheets(true);
  }, [syncWithSheets]);

  const handleSaveToHistory = async (
    item: AnalysisHistoryItem,
    result: ChatAnalysisResult
  ) => {
    saveSuggestionsCache(item.id_analisis, result.saran_balasan);

    setHistory((prev) => {
      const updated = [item, ...prev];
      saveLocalCache({ history: updated });
      return updated;
    });

    try {
      await appendHistoryToSheets(item);
      setConnectionState('connected');
      setLastSyncedAt(new Date().toISOString());
      showToast('Hasil analisis disimpan ke Riwayat & Google Sheets.', 'success');
    } catch {
      setConnectionState('offline');
      showToast(
        'Disimpan ke Riwayat lokal (pengiriman ke Google Sheets gagal).',
        'info'
      );
    }
  };

  const handleDeleteHistoryItem = async (item: AnalysisHistoryItem) => {
    setHistory((prev) => {
      const updated = prev.filter((h) => h.id_analisis !== item.id_analisis);
      saveLocalCache({ history: updated });
      return updated;
    });

    try {
      await deleteHistoryFromSheets(item);
      showToast('Riwayat berhasil dihapus dan disinkronkan ke Sheets.', 'success');
    } catch {
      showToast('Riwayat dihapus dari daftar lokal.', 'info');
    }
  };

  const handleAddReflection = async (note: ReflectionNote) => {
    setReflections((prev) => {
      const updated = [note, ...prev];
      saveLocalCache({ reflections: updated });
      return updated;
    });

    try {
      await appendReflectionToSheets(note);
      setConnectionState('connected');
      setLastSyncedAt(new Date().toISOString());
      showToast('Catatan refleksi tersimpan ke Google Sheets.', 'success');
    } catch {
      setConnectionState('offline');
      showToast('Catatan tersimpan secara lokal.', 'info');
    }
  };

  const handleDeleteReflection = async (note: ReflectionNote) => {
    setReflections((prev) => {
      const updated = prev.filter((r) => r.id_catatan !== note.id_catatan);
      saveLocalCache({ reflections: updated });
      return updated;
    });

    try {
      await deleteReflectionFromSheets(note);
      showToast('Catatan refleksi dihapus.', 'success');
    } catch {
      showToast('Catatan dihapus secara lokal.', 'info');
    }
  };

  const handleExportCSV = () => {
    if (history.length === 0) {
      showToast('Belum ada data riwayat untuk diekspor.', 'info');
      return;
    }
    exportHistoryToCSV(history);
    showToast('File CSV riwayat analisis berhasil diunduh.', 'success');
  };

  return (
    <div className="min-h-screen flex bg-[#FAF6F8] text-[#2A1124]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        historyCount={history.length}
        reflectionCount={reflections.length}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          activePage={activePage}
          connectionState={connectionState}
          lastSyncedAt={lastSyncedAt}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onSyncSheets={() => void syncWithSheets(false)}
          onExportCSV={handleExportCSV}
          canExportCSV={history.length > 0}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'scanner' && (
            <ScannerPage
              onSaveToHistory={handleSaveToHistory}
              onShowToast={showToast}
            />
          )}

          {activePage === 'dashboard' && (
            <DashboardPage
              history={history}
              onNavigate={setActivePage}
              onSelectHistoryItem={setSelectedHistoryItem}
            />
          )}

          {activePage === 'history' && (
            <HistoryPage
              history={history}
              onSelectHistoryItem={setSelectedHistoryItem}
              onDeleteHistoryItem={handleDeleteHistoryItem}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'guide' && (
            <GuideNotesPage
              indicators={indicators}
              reflections={reflections}
              onAddReflection={handleAddReflection}
              onDeleteReflection={handleDeleteReflection}
            />
          )}
        </main>
      </div>

      <HistoryDetailModal
        item={selectedHistoryItem}
        onClose={() => setSelectedHistoryItem(null)}
        onDelete={handleDeleteHistoryItem}
        onShowToast={showToast}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold max-w-sm ${
            toast.type === 'success'
              ? 'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]'
              : toast.type === 'error'
              ? 'bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]'
              : 'bg-[#3D1535] text-white border-[#55224B]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
