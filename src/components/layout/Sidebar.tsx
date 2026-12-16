import React, { useState, useEffect } from 'react';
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
    ['chuyen-mon-khgd', 'chuyen-mon-giao-an', 'chuyen-mon-thao-giang', 'chuyen-mon-kho-ca-nhan'].includes(activeTab),
  );
  const [kpiOpen, setKpiOpen] = useState<boolean>(
    ['thi-dua-bang-diem', 'thi-dua-xep-loai'].includes(activeTab),
  );
  const [docsOpen, setDocsOpen] = useState<boolean>(
    ['ho-so-so-sach', 'ho-so-kiem-tra', 'ho-so-tai-lieu-chung'].includes(activeTab),
  );
  const [badgeTick, setBadgeTick] = useState(0);

  useEffect(() => {
    if (activeTab === 'thong-bao') {
      try {
        localStorage.setItem('tocm_ann_last_seen', String(Date.now()));
      } catch {
        // ignore
      }
    }
    setBadgeTick((t) => t + 1);
  }, [activeTab]);

  useEffect(() => {
    const onStorageChange = () => setBadgeTick((t) => t + 1);
    window.addEventListener('thp_storage_changed', onStorageChange);
    return () => window.removeEventListener('thp_storage_changed', onStorageChange);
  }, []);

  const { unreadAnnCount, pendingTasksCount, pendingPlansCount, pendingDocsCount } = React.useMemo(() => {
    void badgeTick;
    const readArr = <T,>(key: string): T[] => {
      try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : null;
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    const lastSeen = Number(localStorage.getItem('tocm_ann_last_seen') || 0);
    const anns = readArr<{ createdAt?: number | string }>('tocm_announcements');
    const unreadAnn = activeTab === 'thong-bao'
      ? 0
      : anns.filter((a) => {
          const ts = typeof a.createdAt === 'number' ? a.createdAt : new Date(a.createdAt || 0).getTime();
          return ts > lastSeen;
        }).length;

    const tasks = readArr<{ status?: string }>('tocm_department_tasks');
    const pendingTasks = tasks.filter((t) => t.status !== 'Hoàn thành').length;

    const plans = readArr<{ status?: string }>('tocm_lesson_plans_5512');
    const pendingPlans = plans.filter((p) => p.status === 'CHO_DUYET').length;

    const docs = readArr<{ status?: string }>('tocm_department_documents');
    const pendingDocs = docs.filter((d) => d.status === 'CHO_DUYET').length;

    return {
      unreadAnnCount: unreadAnn,
      pendingTasksCount: pendingTasks,
      pendingPlansCount: pendingPlans,
      pendingDocsCount: pendingDocs,
    };
  }, [badgeTick, activeTab]);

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

  const itemClass = (isActive: boolean) =>
    isActive
      ? 'bg-indigo-600 text-white font-semibold shadow-sm'
      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white font-medium';

  const groupClass = (isCollapsedActive: boolean) =>
    isCollapsedActive
      ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-semibold'
      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white font-medium';

  return (
    <aside className="w-64 h-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex flex-col select-none border-r border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl overflow-hidden font-sans transition-colors duration-200">
      {/* Brand Header */}
      <div className="px-5 pb-4 safe-top-sidebar flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-wider leading-none">
            {departmentCode}
          </h1>
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-1 tracking-wide">
            {userRoleTitle}
          </p>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Scrollable Area */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
        {/* 1. Tổng quan */}
        <button
          onClick={() => handleItemClick('overview')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${itemClass(activeTab === 'overview')}`}
        >
          <LayoutGrid size={18} className="flex-shrink-0" />
          <span className="truncate">Tổng quan</span>
        </button>

        {/* 2. Thông báo */}
        <button
          onClick={() => handleItemClick('thong-bao')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${itemClass(activeTab === 'thong-bao')}`}
        >
          <div className="flex items-center gap-3 truncate">
            <Bell size={18} className="flex-shrink-0" />
            <span className="truncate">Thông báo</span>
          </div>
          {unreadAnnCount > 0 && (
            <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
              {unreadAnnCount}
            </span>
          )}
        </button>

        {/* 3. Phân công */}
        <button
          onClick={() => handleItemClick('phan-cong')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${itemClass(activeTab === 'phan-cong' || activeTab === 'phan-cong-tkb')}`}
        >
          <ClipboardList size={18} className="flex-shrink-0" />
          <span className="truncate">Phân công</span>
        </button>

        {/* 4. Công việc */}
        <button
          onClick={() => handleItemClick('cong-viec')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${itemClass(activeTab === 'cong-viec')}`}
        >
          <div className="flex items-center gap-3 truncate">
            <CheckSquare size={18} className="flex-shrink-0" />
            <span className="truncate">Công việc</span>
          </div>
          {pendingTasksCount > 0 && (
            <span className="bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {pendingTasksCount}
            </span>
          )}
        </button>

        {/* 5. Nhân sự (Collapsible) */}
        <div>
          <button
            onClick={() => setPersonnelOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${groupClass(isPersonnelActive && !personnelOpen)}`}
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
            <div className="mt-1 ml-4 pl-3 border-l border-slate-200 dark:border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('nhan-su-to-vien')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'nhan-su-to-vien')}`}
              >
                <GitFork size={15} className="flex-shrink-0" />
                <span className="truncate">Tổ viên</span>
              </button>
              <button
                onClick={() => handleItemClick('nhan-su-so-do')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'nhan-su-so-do')}`}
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
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${groupClass(isCurriculumActive && !curriculumOpen)}`}
          >
            <div className="flex items-center gap-3 truncate relative">
              <div className="relative">
                <TrendingUp size={18} className="flex-shrink-0" />
                {pendingPlansCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full" />
                )}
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
            <div className="mt-1 ml-4 pl-3 border-l border-slate-200 dark:border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('chuyen-mon-khgd')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'chuyen-mon-khgd' || activeTab === 'ppct')}`}
              >
                <span className="truncate">Kế hoạch GD (KHGD)</span>
              </button>
              <button
                onClick={() => handleItemClick('chuyen-mon-giao-an')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'chuyen-mon-giao-an')}`}
              >
                <span className="truncate">Kế hoạch bài dạy (Giáo án)</span>
              </button>
              <button
                onClick={() => handleItemClick('chuyen-mon-thao-giang')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'chuyen-mon-thao-giang')}`}
              >
                <span className="truncate">Thao giảng / Chuyên đề</span>
              </button>
              <button
                onClick={() => handleItemClick('chuyen-mon-kho-ca-nhan')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'chuyen-mon-kho-ca-nhan')}`}
              >
                <span className="truncate">Kho cá nhân</span>
              </button>
            </div>
          )}
        </div>

        {/* 7. Thi đua & KPI (Collapsible) */}
        <div>
          <button
            onClick={() => setKpiOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${groupClass(isKpiActive && !kpiOpen)}`}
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
            <div className="mt-1 ml-4 pl-3 border-l border-slate-200 dark:border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('thi-dua-bang-diem')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'thi-dua-bang-diem')}`}
              >
                <span className="truncate">Bảng điểm thi đua</span>
              </button>
              <button
                onClick={() => handleItemClick('thi-dua-xep-loai')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'thi-dua-xep-loai')}`}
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
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${groupClass(isDocsActive && !docsOpen)}`}
          >
            <div className="flex items-center gap-3 truncate relative">
              <div className="relative">
                <FolderOpen size={18} className="flex-shrink-0" />
                {pendingDocsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full" />
                )}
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
            <div className="mt-1 ml-4 pl-3 border-l border-slate-200 dark:border-slate-700/60 space-y-1">
              <button
                onClick={() => handleItemClick('ho-so-so-sach')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'ho-so-so-sach')}`}
              >
                <span className="truncate">Sổ kế hoạch & Biên bản</span>
              </button>
              <button
                onClick={() => handleItemClick('ho-so-kiem-tra')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'ho-so-kiem-tra')}`}
              >
                <span className="truncate">Hồ sơ kiểm tra chuyên đề</span>
              </button>
              <button
                onClick={() => handleItemClick('ho-so-tai-lieu-chung')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'ho-so-tai-lieu-chung' || activeTab === 'docs')}`}
              >
                <span className="truncate">Kho tài liệu chung</span>
              </button>
            </div>
          )}
        </div>

        {/* 9. Báo cáo */}
        <button
          onClick={() => handleItemClick('bao-cao')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${itemClass(activeTab === 'bao-cao')}`}
        >
          <FileText size={18} className="flex-shrink-0" />
          <span className="truncate">Báo cáo</span>
        </button>

        {/* Divider */}
        <div className="pt-2 pb-1">
          <div className="border-t border-slate-200 dark:border-slate-800" />
        </div>

        {/* Utilities Bottom Section */}
        <button
          onClick={() => {
            if (onOpenGuide) onOpenGuide();
            else handleItemClick('huong-dan');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'huong-dan')}`}
        >
          <HelpCircle size={16} className="flex-shrink-0 opacity-75" />
          <span className="truncate">Hướng dẫn sử dụng</span>
        </button>

        <button
          onClick={() => {
            if (onOpenProfile) onOpenProfile();
            else handleItemClick('ho-so-cua-toi');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'ho-so-cua-toi')}`}
        >
          <User size={16} className="flex-shrink-0 opacity-75" />
          <span className="truncate">Hồ sơ của tôi</span>
        </button>

        <button
          onClick={() => {
            if (onOpenSettings) onOpenSettings();
            else handleItemClick('cai-dat');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs transition-all duration-150 ${itemClass(activeTab === 'cai-dat' || activeTab === 'settings')}`}
        >
          <Settings size={16} className="flex-shrink-0 opacity-75" />
          <span className="truncate">Cài đặt</span>
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium transition-all duration-150"
          >
            <LogOut size={16} className="flex-shrink-0" />
            <span className="truncate">Đăng xuất</span>
          </button>
        )}
      </nav>
    </aside>
  );
}
