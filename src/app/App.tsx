import React, { useEffect, useState, useCallback } from 'react';
import {
  Menu,
  Search,
  Cloud,
  RefreshCw,
  Sun,
  Moon,
  Bell,
} from 'lucide-react';
import { AppProvider } from './AppContext';
import { useStorageController } from '../hooks/useStorageController';
import { useFirebaseAuthSync } from '../hooks/useFirebaseAuthSync';
import { localDateAfter } from '../lib/date';
import { Sidebar } from '../components/layout/Sidebar';

// Feature Pages
import { OverviewPage } from '../features/overview/OverviewPage';
import { AnnouncementsPage } from '../features/announcements/AnnouncementsPage';
import { AssignmentsPage } from '../features/assignments/AssignmentsPage';
import { DepartmentTasksPage } from '../features/tasks/DepartmentTasksPage';
import { PersonnelMembersPage } from '../features/personnel/PersonnelMembersPage';
import { PersonnelOrgChartPage } from '../features/personnel/PersonnelOrgChartPage';
import { CurriculumPage } from '../features/curriculum/CurriculumPage';
import { KPIPage } from '../features/kpi/KPIPage';
import { DepartmentDocsPage } from '../features/documents/DepartmentDocsPage';
import { ReportsPage } from '../features/reports/ReportsPage';
import { PPCTPage } from '../features/ppct/PPCTPage';
import { DepartmentPage } from '../features/department/DepartmentPage';
import { DocumentCenter } from '../features/documents/DocumentCenter';
import { PromptLibrary } from '../features/prompts/PromptLibrary';
import { StudentsPage } from '../features/students/StudentsPage';
import { JournalPage } from '../features/journal/JournalPage';
import { AIToolsPage } from '../features/ai-tools/AIToolsPage';
import { SettingsPage } from '../features/settings/SettingsPage';

// Utility Modals
import {
  GuideModal,
  ProfileModal,
  SettingsModal,
  ChangePasswordModal,
} from '../features/utilities/UtilitiesModals';

import { GlobalSearch } from '../components/ui/GlobalSearch';
import { AppModal } from '../components/ui/AppModal';
import { AuthModal } from '../components/auth/AuthModal';
import { InstallPWAButton } from '../components/pwa/InstallPWAButton';
import { AuthGate } from '../components/auth/AuthGate';
import {
  AppContextType,
  DepartmentRecord,
  DocumentLink,
  FirebaseAuthSyncState,
  GlobalFocus,
  JournalEntry,
  Member,
  ModalConfig,
  PPCTPlan,
  Prompt,
  Student,
  Task,
} from '../types';

import { presetGrade10, presetGrade12 } from '../features/ppct/ppctPresets';
import {
  initialMembers,
  initialTeachingAssignments,
  initialDepartmentTasks,
  initialAnnouncements,
  initialTimetableSlots,
  initialDepartmentSettings,
} from '../lib/mockData';

// Initialize default mock data into LocalStorage on first launch and auto-migrate old versions
(() => {
  if (typeof window !== 'undefined') {
    const CURRENT_DATA_VERSION = '2026_09_14_v4';
    const savedVersion = localStorage.getItem('tocm_data_version');

    // Universal replacement map for any obsolete teacher names
    const sanitizeString = (str: string): string => {
      return str
        .replace(/Nguyễn Trường Thịnh/g, 'Bùi Thị Yến Nhi')
        .replace(/Trần Thị Mai Lan/g, 'Bùi Thị Kiều Oanh')
        .replace(/Lê Hoàng Nam/g, 'Đặng Thị Thúy Giang')
        .replace(/truongthinh@/g, 'yennhi@')
        .replace(/mailan@/g, 'kieuoanh@')
        .replace(/hoangnam@/g, 'thuygiang@')
        .replace(/"username":\s*"truongthinh"/g, '"username":"yennhi"')
        .replace(/"username":\s*"mailan"/g, '"username":"kieuoanh"')
        .replace(/"username":\s*"hoangnam"/g, '"username":"thuygiang"');
    };

    // Scrub all localStorage keys for any obsolete teacher names
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          const val = localStorage.getItem(key);
          if (val && (val.includes('Trường Thịnh') || val.includes('Mai Lan') || val.includes('Hoàng Nam') || val.includes('truongthinh'))) {
            localStorage.setItem(key, sanitizeString(val));
          }
        }
      }
    } catch (e) {
      console.error('Storage scrubber error:', e);
    }

    // If version is missing or old, refresh default datasets
    let needsMigration = savedVersion !== CURRENT_DATA_VERSION;
    try {
      const savedMembers = localStorage.getItem('tocm_members');
      if (!savedMembers || savedMembers.includes('Mai Lan') || savedMembers.includes('Hoàng Nam') || savedMembers.includes('Trường Thịnh')) {
        needsMigration = true;
      }
    } catch {
      needsMigration = true;
    }

    if (needsMigration) {
      localStorage.setItem('tocm_members', JSON.stringify(initialMembers));
      localStorage.setItem('tocm_teaching_assignments', JSON.stringify(initialTeachingAssignments));
      localStorage.setItem('tocm_department_tasks', JSON.stringify(initialDepartmentTasks));
      localStorage.setItem('tocm_announcements', JSON.stringify(initialAnnouncements));
      localStorage.setItem('tocm_timetable_slots', JSON.stringify(initialTimetableSlots));
      localStorage.setItem('tocm_department_settings', JSON.stringify(initialDepartmentSettings));

      try {
        const currentSaved = localStorage.getItem('tocm_current_user');
        if (currentSaved) {
          const parsed = JSON.parse(currentSaved);
          if (
            parsed.name?.includes('Thịnh') ||
            parsed.name?.includes('Lan') ||
            parsed.name?.includes('Nam') ||
            parsed.name?.includes('Nguyễn')
          ) {
            const matched =
              initialMembers.find((m) => m.id === parsed.id || m.role === parsed.role) ||
              initialMembers[0];
            localStorage.setItem('tocm_current_user', JSON.stringify(matched));
          }
        }
      } catch (e) {
        console.error(e);
      }

      localStorage.setItem('tocm_data_version', CURRENT_DATA_VERSION);
    }
  }
})();

const initialTasks: Task[] = [
  {
    id: '1',
    title: 'Xây dựng kế hoạch giáo dục tổ năm học 2026-2027',
    dueDate: localDateAfter(86400000 * 10),
    priority: 'HIGH',
    completed: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

const initialPrompts: Prompt[] = [
  {
    id: '1',
    title: 'Tạo dàn ý bài giảng Tin học 5512',
    content:
      'Đóng vai là một giáo viên Tin học THPT giàu kinh nghiệm, hãy soạn kế hoạch bài dạy 45 phút theo Công văn 5512 cho chủ đề Python với đầy đủ 4 hoạt động.',
    description: 'Soạn giáo án chuẩn 5512',
    category: 'Giáo án',
    tags: 'tin-hoc, 5512',
    favorite: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

const initialPPCT: PPCTPlan[] = [
  {
    ...presetGrade10,
    id: 'plan-default-10',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    ...presetGrade12,
    id: 'plan-default-12',
    createdAt: Date.now() + 1,
    updatedAt: Date.now() + 1,
  },
];

function HeaderCloudSyncIndicator({
  firebaseAuth,
  openAuthModal,
}: {
  firebaseAuth: FirebaseAuthSyncState;
  openAuthModal: () => void;
}) {
  if (!firebaseAuth.isAuthenticated) {
    return (
      <button
        onClick={openAuthModal}
        className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 transition-colors shadow-sm"
        title="Đăng nhập để đồng bộ Realtime qua Google Cloud Firestore"
      >
        <Cloud size={13} className="text-slate-400" />
        <span>Đăng nhập Cloud</span>
      </button>
    );
  }

  const formatLastSync = (iso: string | null) => {
    if (!iso) return 'Realtime';
    const d = new Date(iso);
    const hours = d.getHours().toString().padStart(2, '0');
    const mins = d.getMinutes().toString().padStart(2, '0');
    return `${hours}:${mins}`;
  };

  return (
    <button
      onClick={() => firebaseAuth.syncNow()}
      disabled={firebaseAuth.isSyncing}
      className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-all shadow-sm ${
        firebaseAuth.isSyncing
          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/15'
      }`}
      title={
        firebaseAuth.lastSyncedAt
          ? `Đã đồng bộ Cloud lúc ${new Date(firebaseAuth.lastSyncedAt).toLocaleString('vi-VN')} (Nhấn để đồng bộ lại)`
          : 'Đồng bộ đám mây Realtime'
      }
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          firebaseAuth.isSyncing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
        }`}
      />
      <RefreshCw
        size={12}
        className={firebaseAuth.isSyncing ? 'animate-spin text-amber-500' : 'text-emerald-500'}
      />
      <span>
        {firebaseAuth.isSyncing
          ? 'Đang đồng bộ...'
          : `Đã đồng bộ ${formatLastSync(firebaseAuth.lastSyncedAt)}`}
      </span>
    </button>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<Member | null>(() => {
    try {
      const saved = window.localStorage.getItem('tocm_current_user');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  const [darkMode, setDarkMode] = useState<boolean>(
    () => window.localStorage.getItem('thp_darkMode') === 'true',
  );
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  // Modals state
  const [modalConfig, setModalConfig] = useState<ModalConfig>({
    isOpen: false,
    title: '',
    message: '',
    type: 'alert',
    onConfirm: null,
  });
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState<boolean>(false);
  const [globalFocus, setGlobalFocus] = useState<GlobalFocus | null>(null);
  const [syncRevision, setSyncRevision] = useState<number>(0);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);

  // Utility modals state
  const [guideModalOpen, setGuideModalOpen] = useState<boolean>(false);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState<boolean>(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    window.localStorage.setItem('thp_darkMode', String(darkMode));
  }, [darkMode]);

  const tasksCtrl = useStorageController<Task>('tasks', initialTasks);
  const promptsCtrl = useStorageController<Prompt>('prompts', initialPrompts);
  const docsCtrl = useStorageController<DocumentLink>('docs', []);
  const journalCtrl = useStorageController<JournalEntry>('journals', []);
  const studentsCtrl = useStorageController<Student>('students', []);
  const ppctCtrl = useStorageController<PPCTPlan>('ppct', initialPPCT);
  const departmentCtrl = useStorageController<DepartmentRecord>('department', []);

  const showAlert = useCallback((title: string, message: string) => {
    setModalConfig({ isOpen: true, title, message, type: 'alert', onConfirm: null });
  }, []);

  const showConfirm = useCallback((title: string, message: string, onConfirm: () => void) => {
    setModalConfig({ isOpen: true, title, message, type: 'confirm', onConfirm });
  }, []);

  const closeModal = useCallback(() => {
    setModalConfig((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const refreshAllControllers = useCallback(() => {
    tasksCtrl.refresh();
    promptsCtrl.refresh();
    docsCtrl.refresh();
    journalCtrl.refresh();
    studentsCtrl.refresh();
    ppctCtrl.refresh();
    departmentCtrl.refresh();
    setSyncRevision((prev) => prev + 1);
  }, [tasksCtrl, promptsCtrl, docsCtrl, journalCtrl, studentsCtrl, ppctCtrl, departmentCtrl]);

  // Firebase Auth & Cloud Firestore Sync hook
  const firebaseAuth = useFirebaseAuthSync({
    onDataRestored: refreshAllControllers,
    showAlert,
  });

  const matchedMember = (() => {
    try {
      const email = firebaseAuth.user?.email?.trim().toLowerCase();
      if (!email) return null;
      const raw = window.localStorage.getItem('tocm_members');
      if (!raw) return null;
      const list: Member[] = JSON.parse(raw);
      return list.find((m) => m.email?.trim().toLowerCase() === email) || null;
    } catch {
      return null;
    }
  })();

  const effectiveUser: Member = currentUser || matchedMember || {
    id: firebaseAuth.user?.uid || 'cloud-user',
    name: firebaseAuth.user?.displayName || firebaseAuth.user?.email || 'Giáo viên',
    email: firebaseAuth.user?.email || '',
    role: firebaseAuth.isLeader ? 'to_truong' : 'giao_vien',
    subject: 'Tin học',
    phone: '',
    canApproveDocuments: firebaseAuth.isLeader,
    isActive: true,
    joinedDate: new Date().toISOString().slice(0, 10),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const isLeader = firebaseAuth.isLeader || effectiveUser.role === 'to_truong';
  const isDeputy = effectiveUser.role === 'to_pho';
  const canManage = isLeader || isDeputy;
  const canApprove = isLeader || isDeputy || Boolean(effectiveUser.canApproveDocuments);

  const openAuthModal = () => setAuthModalOpen(true);
  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const contextValue: AppContextType = {
    currentUser: effectiveUser,
    isLeader,
    isDeputy,
    canManage,
    canApprove,
    darkMode,
    toggleDarkMode,
    activeTab,
    setActiveTab,
    globalFocus,
    setGlobalFocus,
    globalSearchOpen,
    setGlobalSearchOpen,
    tasksCtrl,
    promptsCtrl,
    docsCtrl,
    journalCtrl,
    studentsCtrl,
    ppctCtrl,
    departmentCtrl,
    firebaseAuth,
    openAuthModal,
    showAlert,
    showConfirm,
    closeModal,
    glassClass:
      'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl',
    inputClass:
      'w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 min-h-[42px] text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none transition-all',
    btnPrimary:
      'bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 min-h-[42px] rounded-xl font-medium transition-colors flex items-center justify-center gap-2 shadow-sm',
    btnSecondary:
      'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-5 py-2.5 min-h-[42px] rounded-xl font-medium transition-colors flex items-center justify-center gap-2 border border-slate-200/60 dark:border-slate-700/60',
  };

  // Main Page Switcher
  const renderPage = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewPage
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenGuideModal={() => setGuideModalOpen(true)}
            onOpenProfileModal={() => setProfileModalOpen(true)}
          />
        );

      case 'thong-bao':
        return <AnnouncementsPage />;

      case 'phan-cong':
      case 'phan-cong-tkb':
        return <AssignmentsPage />;

      case 'cong-viec':
        return <DepartmentTasksPage />;

      case 'nhan-su-to-vien':
        return (
          <PersonnelMembersPage
            onNavigateToOrgChart={() => setActiveTab('nhan-su-so-do')}
          />
        );

      case 'nhan-su-so-do':
        return (
          <PersonnelOrgChartPage
            onBackToMembers={() => setActiveTab('nhan-su-to-vien')}
          />
        );

      case 'chuyen-mon-khgd':
      case 'ppct':
        return <CurriculumPage initialTab="khgd" />;

      case 'chuyen-mon-giao-an':
        return <CurriculumPage initialTab="giao-an" />;

      case 'chuyen-mon-thao-giang':
        return <CurriculumPage initialTab="thao-giang" />;

      case 'thi-dua-bang-diem':
      case 'thi-dua-xep-loai':
        return <KPIPage />;

      case 'ho-so-so-sach':
        return <DepartmentDocsPage initialCategory="SO_HOP" />;

      case 'ho-so-kiem-tra':
        return <DepartmentDocsPage initialCategory="KE_HOACH" />;

      case 'ho-so-tai-lieu-chung':
      case 'docs':
        return <DepartmentDocsPage initialCategory="all" />;

      case 'bao-cao':
        return <ReportsPage />;

      case 'huong-dan':
        return (
          <OverviewPage
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenGuideModal={() => setGuideModalOpen(true)}
          />
        );

      case 'ho-so-cua-toi':
        return (
          <OverviewPage
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenProfileModal={() => setProfileModalOpen(true)}
          />
        );

      case 'cai-dat':
      case 'settings':
        return <SettingsPage />;

      case 'doi-mat-khau':
        return (
          <OverviewPage
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenGuideModal={() => setChangePasswordModalOpen(true)}
          />
        );

      case 'prompts':
        return <PromptLibrary />;

      case 'students':
        return <StudentsPage />;

      case 'journal':
        return <JournalPage />;

      case 'ai-tools':
        return <AIToolsPage />;

      default:
        return (
          <OverviewPage
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenGuideModal={() => setGuideModalOpen(true)}
          />
        );
    }
  };

  const handleLogout = useCallback(() => {
    if (window.confirm('Bạn có chắc muốn đăng xuất khỏi Tổ Chuyên Môn?')) {
      window.localStorage.removeItem('tocm_current_user');
      setCurrentUser(null);
      firebaseAuth.logout();
    }
  }, [firebaseAuth]);

  const userRoleTitle =
    firebaseAuth.isLeader || effectiveUser.role === 'to_truong'
      ? 'Tổ trưởng'
      : effectiveUser.role === 'to_pho'
      ? 'Tổ phó'
      : 'Giáo viên';

  return (
    <AppProvider value={contextValue}>
      {firebaseAuth.isLoading || !firebaseAuth.isAuthenticated ? (
        <>
          <AuthGate />
          <AppModal modalConfig={modalConfig} closeModal={closeModal} />
        </>
      ) : (
      <div
        className={`min-h-[100dvh] flex flex-col font-sans transition-colors duration-200 ${
          darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        <div className="flex h-[100dvh] overflow-hidden">
          {/* Desktop Sidebar */}
          <div className="hidden lg:block h-full">
            <Sidebar
              activeTab={activeTab}
              onSelectTab={(tab) => setActiveTab(tab)}
              departmentCode={initialDepartmentSettings.departmentCode}
              userRoleTitle={userRoleTitle}
              onOpenGuide={() => setGuideModalOpen(true)}
              onOpenProfile={() => setProfileModalOpen(true)}
              onOpenSettings={() => setSettingsModalOpen(true)}
              onOpenChangePassword={() => setChangePasswordModalOpen(true)}
              onLogout={handleLogout}
            />
          </div>

          {/* Mobile Drawer Sidebar */}
          {mobileSidebarOpen && (
            <div
              className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
              onClick={() => setMobileSidebarOpen(false)}
            >
              <div
                className="w-64 h-full animate-in slide-in-from-left duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                <Sidebar
                  activeTab={activeTab}
                  onSelectTab={(tab) => {
                    setActiveTab(tab);
                    setMobileSidebarOpen(false);
                  }}
                  departmentCode={initialDepartmentSettings.departmentCode}
                  userRoleTitle={userRoleTitle}
                  onOpenGuide={() => {
                    setGuideModalOpen(true);
                    setMobileSidebarOpen(false);
                  }}
                  onOpenProfile={() => {
                    setProfileModalOpen(true);
                    setMobileSidebarOpen(false);
                  }}
                  onOpenSettings={() => {
                    setSettingsModalOpen(true);
                    setMobileSidebarOpen(false);
                  }}
                  onOpenChangePassword={() => {
                    setChangePasswordModalOpen(true);
                    setMobileSidebarOpen(false);
                  }}
                  onLogout={() => {
                    handleLogout();
                    setMobileSidebarOpen(false);
                  }}
                  onCloseMobile={() => setMobileSidebarOpen(false)}
                />
              </div>
            </div>
          )}

          {/* Main Area */}
          <main className="flex-1 flex flex-col h-full relative overflow-hidden">
            {/* Top Navigation Bar */}
            <header className="px-4 py-3 sm:px-6 flex items-center justify-between sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <button
                  onClick={() => setMobileSidebarOpen(true)}
                  className="lg:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                  title="Mở menu"
                >
                  <Menu size={20} />
                </button>

                {/* Cloud Sync Status Pill */}
                <HeaderCloudSyncIndicator
                  firebaseAuth={firebaseAuth}
                  openAuthModal={openAuthModal}
                />
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* PWA Install Button */}
                <InstallPWAButton />

                {/* Search Bar */}
                <button
                  onClick={() => setGlobalSearchOpen(true)}
                  className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-500 px-3.5 py-1.5 rounded-full text-xs transition-colors"
                >
                  <Search size={14} className="flex-shrink-0" />
                  <span className="hidden sm:inline font-medium">Tìm kiếm nhanh...</span>
                </button>

                {/* Light / Dark Mode Toggle */}
                <button
                  onClick={toggleDarkMode}
                  className="p-2 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-600 dark:text-amber-400 transition-colors"
                  title={darkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                >
                  {darkMode ? <Sun size={15} /> : <Moon size={15} />}
                </button>

                {/* In-app Notification Bell (next to profile) */}
                <div className="relative">
                  <button
                    onClick={() => {
                      const next = !notifOpen;
                      setNotifOpen(next);
                      if (next && firebaseAuth.notifications.some((n) => !n.read)) {
                        firebaseAuth.markNotificationsRead();
                      }
                    }}
                    className="relative p-2 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-300 transition-colors"
                    title="Thông báo cập nhật từ Tổ chuyên môn"
                  >
                    <Bell size={15} />
                    {firebaseAuth.notifications.some((n) => !n.read) && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-950 animate-pulse" />
                    )}
                  </button>

                  {notifOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setNotifOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            Cập nhật từ Tổ chuyên môn
                          </span>
                          {firebaseAuth.notifications.length > 0 && (
                            <button
                              onClick={() => firebaseAuth.clearNotifications()}
                              className="text-[11px] font-medium text-slate-400 hover:text-rose-500 transition-colors"
                            >
                              Xóa tất cả
                            </button>
                          )}
                        </div>
                        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                          {firebaseAuth.notifications.length === 0 ? (
                            <div className="px-4 py-6 text-center text-xs text-slate-400">
                              Chưa có cập nhật mới từ thành viên khác.
                            </div>
                          ) : (
                            firebaseAuth.notifications.map((n) => (
                              <div key={n.id} className="px-3.5 py-2.5 space-y-0.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                  {n.message}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {new Date(n.timestamp).toLocaleTimeString('vi-VN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* User avatar / profile button */}
                <button
                  onClick={() => setProfileModalOpen(true)}
                  className="flex items-center gap-2 p-1 pl-2.5 pr-1.5 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full border border-slate-200/60 dark:border-slate-700/60 transition-colors"
                  title="Xem hồ sơ cá nhân"
                >
                  <div className="text-right hidden sm:block leading-tight">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                      {effectiveUser.name}
                    </span>
                    <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 block">
                      {userRoleTitle}
                    </span>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-indigo-600 text-amber-400 border border-amber-400/40 flex items-center justify-center font-black text-xs shadow-sm">
                    {effectiveUser.name.charAt(0)}
                  </div>
                </button>
              </div>
            </header>

            {/* Content Scroll Container */}
            <div
              className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 relative z-20"
              id="scroll-container"
            >
              <div key={syncRevision} className="max-w-7xl mx-auto">{renderPage()}</div>
            </div>
          </main>
        </div>

        {/* Global Dialogs & Modals */}
        <GlobalSearch />
        <AppModal modalConfig={modalConfig} closeModal={closeModal} />
        <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />

        {/* Utility Modals */}
        <GuideModal isOpen={guideModalOpen} onClose={() => setGuideModalOpen(false)} />
        <ProfileModal
          isOpen={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          onUpdateProfile={(updated) => setCurrentUser(updated)}
        />
        <SettingsModal isOpen={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
        <ChangePasswordModal
          isOpen={changePasswordModalOpen}
          onClose={() => setChangePasswordModalOpen(false)}
        />
      </div>
      )}
    </AppProvider>
  );
}
