import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react';
import {
  Menu,
  Search,
  Cloud,
  RefreshCw,
  Sun,
  Moon,
  Bell,
  WifiOff,
} from 'lucide-react';
import { AppProvider } from './AppContext';
import { useStorageController } from '../hooks/useStorageController';
import { useFirebaseAuthSync } from '../hooks/useFirebaseAuthSync';
import { localDateAfter } from '../lib/date';
import { Sidebar } from '../components/layout/Sidebar';

// Feature Pages (Overview eager for instant first paint; others lazy-loaded)
import { OverviewPage } from '../features/overview/OverviewPage';
const AnnouncementsPage = lazy(() => import('../features/announcements/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage })));
const AssignmentsPage = lazy(() => import('../features/assignments/AssignmentsPage').then((m) => ({ default: m.AssignmentsPage })));
const DepartmentTasksPage = lazy(() => import('../features/tasks/DepartmentTasksPage').then((m) => ({ default: m.DepartmentTasksPage })));
const PersonnelMembersPage = lazy(() => import('../features/personnel/PersonnelMembersPage').then((m) => ({ default: m.PersonnelMembersPage })));
const PersonnelOrgChartPage = lazy(() => import('../features/personnel/PersonnelOrgChartPage').then((m) => ({ default: m.PersonnelOrgChartPage })));
const CurriculumPage = lazy(() => import('../features/curriculum/CurriculumPage').then((m) => ({ default: m.CurriculumPage })));
const KPIPage = lazy(() => import('../features/kpi/KPIPage').then((m) => ({ default: m.KPIPage })));
const DepartmentDocsPage = lazy(() => import('../features/documents/DepartmentDocsPage').then((m) => ({ default: m.DepartmentDocsPage })));
const ReportsPage = lazy(() => import('../features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const PPCTPage = lazy(() => import('../features/ppct/PPCTPage').then((m) => ({ default: m.PPCTPage })));
const DepartmentPage = lazy(() => import('../features/department/DepartmentPage').then((m) => ({ default: m.DepartmentPage })));
const DocumentCenter = lazy(() => import('../features/documents/DocumentCenter').then((m) => ({ default: m.DocumentCenter })));
const PromptLibrary = lazy(() => import('../features/prompts/PromptLibrary').then((m) => ({ default: m.PromptLibrary })));
const StudentsPage = lazy(() => import('../features/students/StudentsPage').then((m) => ({ default: m.StudentsPage })));
const JournalPage = lazy(() => import('../features/journal/JournalPage').then((m) => ({ default: m.JournalPage })));
const AIToolsPage = lazy(() => import('../features/ai-tools/AIToolsPage').then((m) => ({ default: m.AIToolsPage })));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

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

// Seed default data into LocalStorage ONLY when missing (never overwrite user/Cloud data)
(() => {
  if (typeof window === 'undefined') return;
  const CURRENT_DATA_VERSION = '2026_09_14_v4';

  const defaults: Array<[string, unknown]> = [
    ['tocm_members', initialMembers],
    ['tocm_teaching_assignments', initialTeachingAssignments],
    ['tocm_department_tasks', initialDepartmentTasks],
    ['tocm_announcements', initialAnnouncements],
    ['tocm_timetable_slots', initialTimetableSlots],
    ['tocm_department_settings', initialDepartmentSettings],
  ];

  for (const [key, fallback] of defaults) {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, JSON.stringify(fallback));
    }
  }

  if (localStorage.getItem('tocm_data_version') !== CURRENT_DATA_VERSION) {
    localStorage.setItem('tocm_data_version', CURRENT_DATA_VERSION);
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
        className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 transition-colors shadow-sm"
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

  if (!firebaseAuth.isOnline) {
    return (
      <div
        className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shadow-sm"
        title="Mất kết nối Internet. Thay đổi đang được lưu tạm trên máy và sẽ tự động đồng bộ khi có mạng."
      >
        <WifiOff size={12} className="text-rose-500" />
        <span>
          {firebaseAuth.hasPendingOfflineSync ? 'Mất mạng (Chờ đồng bộ)' : 'Ngoại tuyến'}
        </span>
      </div>
    );
  }

  return (
    <button
      onClick={() => firebaseAuth.syncNow()}
      disabled={firebaseAuth.isSyncing}
      className={`flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full transition-all shadow-sm ${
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
          : firebaseAuth.hasPendingOfflineSync
          ? 'Đang đẩy dữ liệu chờ...'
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
        return <CurriculumPage key="khgd" initialTab="khgd" />;

      case 'chuyen-mon-giao-an':
        return <CurriculumPage key="giao-an" initialTab="giao-an" />;

      case 'chuyen-mon-thao-giang':
        return <CurriculumPage key="thao-giang" initialTab="thao-giang" />;

      case 'chuyen-mon-kho-ca-nhan':
        return <CurriculumPage key="kho-ca-nhan" initialTab="kho-ca-nhan" />;

      case 'thi-dua-bang-diem':
        return <KPIPage key="bang-diem" initialTab="bang-diem" />;

      case 'thi-dua-xep-loai':
        return <KPIPage key="xep-loai" initialTab="xep-loai" />;

      case 'ho-so-so-sach':
        return <DepartmentDocsPage key="SO_HOP" initialCategory="SO_HOP" />;

      case 'ho-so-kiem-tra':
        return <DepartmentDocsPage key="KE_HOACH" initialCategory="KE_HOACH" />;

      case 'ho-so-tai-lieu-chung':
      case 'docs':
        return <DepartmentDocsPage key="all" initialCategory="all" />;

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
              onOpenSettings={() => setActiveTab('cai-dat')}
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
                    setActiveTab('cai-dat');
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
            <header className="px-3 sm:px-6 pb-3 safe-top-header shrink-0 flex items-center justify-between gap-2 sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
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
                  className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-500 p-2 sm:px-3.5 sm:py-1.5 rounded-full text-xs transition-colors"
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

                {/* In-app Notification Bell (Leader only, next to profile) */}
                {isLeader && (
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
                )}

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
              className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 safe-bottom-scroll relative z-20"
              id="scroll-container"
            >
              <div key={syncRevision} className="max-w-7xl mx-auto">
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center py-20 text-slate-400 text-xs gap-2">
                      <RefreshCw size={16} className="animate-spin text-indigo-500" />
                      <span>Đang tải phân hệ...</span>
                    </div>
                  }
                >
                  {renderPage()}
                </Suspense>
              </div>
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
