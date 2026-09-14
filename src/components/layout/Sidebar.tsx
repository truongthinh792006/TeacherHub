import React, { useState } from 'react';
import {
  LayoutGrid,
  Bell,
  ClipboardList,
  CheckSquare,
  Users2,
  GitFork,
  Users,
  TrendingUp,
  Award,
  FolderOpen,
  FileText,
  HelpCircle,
  User,
  Settings,
  KeyRound,
  LogOut,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';

export interface SidebarProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  departmentCode?: string;
  userRoleTitle?: string;
  onOpenGuide?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
  onCloseMobile?: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  departmentCode = 'TIN',
  userRoleTitle = 'Tổ trưởng',
  onOpenGuide,
  onOpenProfile,
  onOpenSettings,
  onOpenChangePassword,
  onLogout,
  onCloseMobile,
}: SidebarProps) {
  // State for collapsible accordions
  const [personnelOpen, setPersonnelOpen] = useState<boolean>(true);
  const [curriculumOpen, setCurriculumOpen] = useState<boolean>(
    ['chuyen-mon-khgd', 'chuyen-mon-giao-an', 'chuyen-mon-thao-giang'].includes(activeTab),
  );
  const [kpiOpen, setKpiOpen] = useState<boolean>(
    ['thi-dua-bang-diem', 'thi-dua-xep-loai'].includes(activeTab),
  );
  const [docsOpen, setDocsOpen] = useState<boolean>(
    ['ho-so-so-sach', 'ho-so-kiem-tra', 'ho-so-tai-lieu-chung'].includes(activeTab),
  );

  const handleItemClick = (id: string) => {
    onSelectTab(id);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const isPersonnelActive = activeTab === 'nhan-su-to-vien' || activeTab === 'nhan-su-so-do';
  const isCurriculumActive =
    activeTab.startsWith('chuyen-mon') || activeTab === 'ppct';
  const isKpiActive = activeTab.startsWith('thi-dua');
  const isDocsActive = activeTab.startsWith('ho-so') || activeTab === 'docs';

  return (
    <aside className="w-64 h-full bg-[#0f1e36] text-slate-200 flex flex-col select-none border-r border-slate-800/80 shadow-2xl overflow-hidden font-sans">
      {/* Brand Header */}
      <div className="px-5 pt-6 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white tracking-wider leading-none">
            {departmentCode}
          </h1>
          <p className="text-xs font-semibold text-[#fbbf24] mt-1 tracking-wide">
            {userRoleTitle}
          </p>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Scrollable Area */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1 scrollbar-thin scrollbar-thumb-slate-700">
        {/* 1. Tổng quan */}
        <button
          onClick={() => handleItemClick('overview')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
            activeTab === 'overview'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <LayoutGrid size={18} className="flex-shrink-0" />
          <span className="truncate">Tổng quan</span>
        </button>

        {/* 2. Thông báo */}
        <button
          onClick={() => handleItemClick('thong-bao')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
            activeTab === 'thong-bao'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <div className="flex items-center gap-3 truncate">
            <Bell size={18} className="flex-shrink-0" />
            <span className="truncate">Thông báo</span>
          </div>
          <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
            MỚI
          </span>
        </button>

        {/* 3. Phân công */}
        <button
          onClick={() => handleItemClick('phan-cong')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
            activeTab === 'phan-cong' || activeTab === 'phan-cong-tkb'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <ClipboardList size={18} className="flex-shrink-0" />
          <span className="truncate">Phân công</span>
        </button>

        {/* 4. Công việc */}
        <button
          onClick={() => handleItemClick('cong-viec')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
            activeTab === 'cong-viec'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <CheckSquare size={18} className="flex-shrink-0" />
          <span className="truncate">Công việc</span>
        </button>

        {/* 5. Nhân sự (Collapsible) */}
        <div>
          <button
            onClick={() => setPersonnelOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
              isPersonnelActive && !personnelOpen
                ? 'bg-[#fbbf24]/20 text-[#fbbf24] font-semibold'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
            }`}
          >
            <div className="flex items-center gap-3 truncate">
              <Users2 size={18} className="flex-shrink-0" />
              <span className="truncate">Nhân sự</span>
            </div>
            {personnelOpen ? (
              <ChevronUp size={16} className="text-slate-400" />
            ) : (
              <ChevronDown size={16} className="text-slate-400" />
            )}
          </button>

          {personnelOpen && (
            <div className="mt-1 ml-4 pl-3 border-l border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('nhan-su-to-vien')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'nhan-su-to-vien'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <GitFork size={15} className="flex-shrink-0" />
                <span className="truncate">Tổ viên</span>
              </button>
              <button
                onClick={() => handleItemClick('nhan-su-so-do')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'nhan-su-so-do'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <Users size={15} className="flex-shrink-0" />
                <span className="truncate">Sơ đồ nhân sự</span>
              </button>
            </div>
          )}
        </div>

        {/* 6. Chuyên môn (Collapsible) */}
        <div>
          <button
            onClick={() => setCurriculumOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
              isCurriculumActive && !curriculumOpen
                ? 'bg-[#fbbf24]/20 text-[#fbbf24] font-semibold'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
            }`}
          >
            <div className="flex items-center gap-3 truncate relative">
              <div className="relative">
                <TrendingUp size={18} className="flex-shrink-0" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
              </div>
              <span className="truncate">Chuyên môn</span>
            </div>
            {curriculumOpen ? (
              <ChevronUp size={16} className="text-slate-400" />
            ) : (
              <ChevronDown size={16} className="text-slate-400" />
            )}
          </button>

          {curriculumOpen && (
            <div className="mt-1 ml-4 pl-3 border-l border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('chuyen-mon-khgd')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'chuyen-mon-khgd' || activeTab === 'ppct'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Kế hoạch GD (KHGD)</span>
              </button>
              <button
                onClick={() => handleItemClick('chuyen-mon-giao-an')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'chuyen-mon-giao-an'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Kế hoạch bài dạy (Giáo án)</span>
              </button>
              <button
                onClick={() => handleItemClick('chuyen-mon-thao-giang')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'chuyen-mon-thao-giang'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Thao giảng / Chuyên đề</span>
              </button>
            </div>
          )}
        </div>

        {/* 7. Thi đua & KPI (Collapsible) */}
        <div>
          <button
            onClick={() => setKpiOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
              isKpiActive && !kpiOpen
                ? 'bg-[#fbbf24]/20 text-[#fbbf24] font-semibold'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
            }`}
          >
            <div className="flex items-center gap-3 truncate">
              <Award size={18} className="flex-shrink-0" />
              <span className="truncate">Thi đua & KPI</span>
            </div>
            {kpiOpen ? (
              <ChevronUp size={16} className="text-slate-400" />
            ) : (
              <ChevronDown size={16} className="text-slate-400" />
            )}
          </button>

          {kpiOpen && (
            <div className="mt-1 ml-4 pl-3 border-l border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('thi-dua-bang-diem')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'thi-dua-bang-diem'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Bảng điểm thi đua</span>
              </button>
              <button
                onClick={() => handleItemClick('thi-dua-xep-loai')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'thi-dua-xep-loai'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Đánh giá & Xếp loại</span>
              </button>
            </div>
          )}
        </div>

        {/* 8. Hồ sơ & Tài liệu (Collapsible) */}
        <div>
          <button
            onClick={() => setDocsOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
              isDocsActive && !docsOpen
                ? 'bg-[#fbbf24]/20 text-[#fbbf24] font-semibold'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
            }`}
          >
            <div className="flex items-center gap-3 truncate relative">
              <div className="relative">
                <FolderOpen size={18} className="flex-shrink-0" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
              </div>
              <span className="truncate">Hồ sơ & Tài liệu</span>
            </div>
            {docsOpen ? (
              <ChevronUp size={16} className="text-slate-400" />
            ) : (
              <ChevronDown size={16} className="text-slate-400" />
            )}
          </button>

          {docsOpen && (
            <div className="mt-1 ml-4 pl-3 border-l border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('ho-so-so-sach')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'ho-so-so-sach'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Sổ kế hoạch & Biên bản</span>
              </button>
              <button
                onClick={() => handleItemClick('ho-so-kiem-tra')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'ho-so-kiem-tra'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Hồ sơ kiểm tra chuyên đề</span>
              </button>
              <button
                onClick={() => handleItemClick('ho-so-tai-lieu-chung')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                  activeTab === 'ho-so-tai-lieu-chung' || activeTab === 'docs'
                    ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                }`}
              >
                <span className="truncate">Kho tài liệu chung</span>
              </button>
            </div>
          )}
        </div>

        {/* 9. Báo cáo */}
        <button
          onClick={() => handleItemClick('bao-cao')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-150 ${
            activeTab === 'bao-cao'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <FileText size={18} className="flex-shrink-0" />
          <span className="truncate">Báo cáo</span>
        </button>

        {/* Divider */}
        <div className="pt-2 pb-1">
          <div className="border-t border-slate-700/60" />
        </div>

        {/* Utilities Bottom Section */}
        <button
          onClick={() => {
            if (onOpenGuide) onOpenGuide();
            else handleItemClick('huong-dan');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs transition-all duration-150 ${
            activeTab === 'huong-dan'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <HelpCircle size={16} className="flex-shrink-0 text-slate-400" />
          <span className="truncate">Hướng dẫn sử dụng</span>
        </button>

        <button
          onClick={() => {
            if (onOpenProfile) onOpenProfile();
            else handleItemClick('ho-so-cua-toi');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs transition-all duration-150 ${
            activeTab === 'ho-so-cua-toi'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <User size={16} className="flex-shrink-0 text-slate-400" />
          <span className="truncate">Hồ sơ của tôi</span>
        </button>

        <button
          onClick={() => {
            if (onOpenSettings) onOpenSettings();
            else handleItemClick('cai-dat');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs transition-all duration-150 ${
            activeTab === 'cai-dat' || activeTab === 'settings'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <Settings size={16} className="flex-shrink-0 text-slate-400" />
          <span className="truncate">Cài đặt</span>
        </button>

        <button
          onClick={() => {
            if (onOpenChangePassword) onOpenChangePassword();
            else handleItemClick('doi-mat-khau');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs transition-all duration-150 ${
            activeTab === 'doi-mat-khau'
              ? 'bg-[#fbbf24] text-slate-950 font-bold shadow-md'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
          }`}
        >
          <KeyRound size={16} className="flex-shrink-0 text-slate-400" />
          <span className="truncate">Đổi mật khẩu</span>
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 font-medium transition-all duration-150"
          >
            <LogOut size={16} className="flex-shrink-0" />
            <span className="truncate">Đăng xuất</span>
          </button>
        )}
      </nav>
    </aside>
  );
}
