import {
  MessageSquareHeart,
  BarChart3,
  History,
  BookOpenCheck,
  X,
} from 'lucide-react';
import type { PageId } from '../types/vibecheck';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  historyCount: number;
  reflectionCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: PageId;
  label: string;
  caption: string;
  Icon: typeof MessageSquareHeart;
}[] = [
  {
    id: 'scanner',
    label: 'Chat Vibe Scanner',
    caption: 'Analisis teks & screenshot',
    Icon: MessageSquareHeart,
  },
  {
    id: 'dashboard',
    label: 'Dashboard Tren Vibe',
    caption: 'Ringkasan & grafik sinyal',
    Icon: BarChart3,
  },
  {
    id: 'history',
    label: 'Riwayat & Log Analisis',
    caption: 'Arsip & detail pemeriksaan',
    Icon: History,
  },
  {
    id: 'guide',
    label: 'Panduan Sinyal & Catatan',
    caption: 'Kamus pola & jurnal pribadi',
    Icon: BookOpenCheck,
  },
];

export function Sidebar({
  activePage,
  onSelectPage,
  historyCount,
  reflectionCount,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const handleNav = (id: PageId) => {
    onSelectPage(id);
    onCloseMobile();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-[#240B1F]/45 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[268px] bg-[#3D1535] text-white flex flex-col justify-between border-r border-[#55224B] transition-transform duration-200 ease-out lg:static lg:translate-x-0 shrink-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navigasi Utama"
      >
        <div>
          <div className="px-6 py-6 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#F472B6]/20 border border-[#F9A8D4]/30 flex items-center justify-center shrink-0">
                <MessageSquareHeart
                  className="w-5 h-5 text-[#FBCFE8]"
                  aria-hidden="true"
                />
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-white truncate">
                VibeCheck Chat AI
              </span>
            </div>

            <button
              type="button"
              onClick={onCloseMobile}
              className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F9A8D4]"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="px-4 py-6 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              const Icon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full text-left px-3.5 py-3 rounded-xl flex items-start gap-3 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F9A8D4] ${
                    isActive
                      ? 'bg-[#FCE7F0] text-[#3D1535] shadow-sm'
                      : 'text-[#F5DCE9] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 mt-0.5 shrink-0 ${
                      isActive ? 'text-[#9D174D]' : 'text-[#F4A6CA]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold leading-snug truncate ${
                        isActive ? 'text-[#3D1535]' : 'text-white'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div
                      className={`text-xs mt-0.5 truncate ${
                        isActive ? 'text-[#6B2D59]' : 'text-[#D6B4C8]'
                      }`}
                    >
                      {item.caption}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10">
          <div className="rounded-xl bg-white/8 border border-white/10 p-4 space-y-2.5">
            <div className="text-xs font-medium text-[#F5DCE9]">
              Ringkasan Penyimpanan
            </div>
            <div className="flex items-center justify-between text-xs text-white/85">
              <span>Riwayat analisis</span>
              <span className="font-mono tabular-nums font-semibold text-[#FBCFE8]">
                {historyCount}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-white/85">
              <span>Catatan refleksi</span>
              <span className="font-mono tabular-nums font-semibold text-[#FBCFE8]">
                {reflectionCount}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
