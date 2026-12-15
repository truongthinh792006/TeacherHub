import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Users,
  X,
  ArrowRight,
  Clock,
  PieChart as PieChartIcon,
  Trophy,
  ChevronRight,
} from 'lucide-react';
import { useAppContext } from '../../app/AppContext';
import { initialMembers, initialDepartmentTasks } from '../../lib/mockData';
import { DepartmentTask, Member } from '../../types';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

export interface OverviewPageProps {
  onNavigateTab?: (tabId: string) => void;
  onOpenGuideModal?: () => void;
  onOpenProfileModal?: () => void;
}

export function OverviewPage({
  onNavigateTab,
  onOpenGuideModal,
  onOpenProfileModal,
}: OverviewPageProps) {
  const { setActiveTab, currentUser } = useAppContext();
  const [showWelcomeBanner, setShowWelcomeBanner] = useState<boolean>(true);

  const missingProfileFields: string[] = [];
  if (!currentUser?.name?.trim()) missingProfileFields.push('họ tên');
  if (!currentUser?.subject?.trim()) missingProfileFields.push('môn dạy');
  if (!currentUser?.phone?.trim()) missingProfileFields.push('số điện thoại');

  const handleNav = (tabId: string) => {
    if (onNavigateTab) {
      onNavigateTab(tabId);
    } else {
      setActiveTab(tabId);
    }
  };

  // Live calculations from localStorage (fallback to initial mock data only if missing)
  const members = readLocal<Member[]>('tocm_members', initialMembers);
  const membersCount = members.length || 1;
  const tasks = readLocal<DepartmentTask[]>('tocm_department_tasks', initialDepartmentTasks);
  const lessonPlans = readLocal<Array<{ status: string }>>('tocm_lesson_plans_5512', []);
  const kpiLogs = readLocal<Array<{ teacherId: string; type: 'PLUS' | 'MINUS'; points: number }>>(
    'tocm_kpi_records',
    [],
  );

  const completedTasksCount = tasks.filter((t) => t.status === 'Hoàn thành').length;
  const inProgressTasksCount = tasks.filter((t) => t.status === 'Đang thực hiện').length;
  const notStartedTasksCount = tasks.filter((t) => t.status === 'Chưa bắt đầu').length;
  const waitingTasksCount = tasks.filter((t) => t.status === 'Chờ duyệt sản phẩm').length;
  const completionRate = tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  const overdueTasksCount = tasks.filter((t) => {
    if (t.status === 'Hoàn thành') return false;
    const due = new Date(t.dueDate).getTime();
    return due < Date.now();
  }).length;

  const pendingPlansCount = lessonPlans.filter((p) => p.status === 'CHO_DUYET').length;
  const pendingApprovalCount = waitingTasksCount + pendingPlansCount;
  const urgentTasks = tasks.filter((t) => t.priority === 'Khẩn cấp' && t.status !== 'Hoàn thành');

  const topKpiMembers = [...members]
    .map((m) => {
      const mLogs = kpiLogs.filter((l) => l.teacherId === m.id);
      const plus = mLogs.filter((l) => l.type === 'PLUS').reduce((s, l) => s + l.points, 0);
      const minus = mLogs.filter((l) => l.type === 'MINUS').reduce((s, l) => s + l.points, 0);
      return { member: m, score: 100 + plus - minus };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return (
    <div className="space-y-6 font-sans pb-12">
      {/* ----------------------------------------------------------------- */}
      {/* 1. TOP ALERT BANNERS */}
      {/* ----------------------------------------------------------------- */}
      <div className="space-y-3">
        {/* Banner 1: Chào mừng lần đầu sử dụng (Màu vàng kem nhạt) */}
        {showWelcomeBanner && (
          <div className="relative bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl p-4 shadow-sm transition-all animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-6">
              <div className="flex items-start gap-2.5">
                <span className="text-xl select-none">👋</span>
                <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 font-medium leading-relaxed">
                  Chào mừng bạn lần đầu sử dụng! Xem qua hướng dẫn nhanh để biết từng mục trong hệ thống dùng để làm gì.
                </p>
              </div>

              <div className="flex items-center gap-2 pl-7 sm:pl-0">
                <button
                  onClick={() => {
                    if (onOpenGuideModal) onOpenGuideModal();
                    else handleNav('huong-dan');
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg shadow-sm transition-colors whitespace-nowrap"
                >
                  Xem hướng dẫn
                </button>
                <button
                  onClick={() => setShowWelcomeBanner(false)}
                  className="text-xs font-medium text-amber-800/80 dark:text-amber-300 hover:text-amber-950 px-2.5 py-1.5 rounded-lg hover:bg-amber-100/60 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap"
                >
                  Để sau
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowWelcomeBanner(false)}
              className="absolute top-3 right-3 p-1 text-amber-600 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-100 rounded-md hover:bg-amber-100/50"
              title="Đóng thông báo"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Banner 2: Hồ sơ chưa đầy đủ */}
        {missingProfileFields.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all">
          <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
            <span>
              Hồ sơ của bạn chưa đầy đủ (chưa có {missingProfileFields.join(', ')}) — bổ sung để đồng nghiệp dễ nhận diện.
            </span>
          </div>
          <button
            onClick={() => {
              if (onOpenProfileModal) onOpenProfileModal();
              else handleNav('ho-so-cua-toi');
            }}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 self-start sm:self-auto whitespace-nowrap"
          >
            <span>Cập nhật ngay</span>
            <ArrowRight size={13} />
          </button>
        </div>
        )}
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 2. FOUR HORIZONTAL KPI METRIC CARDS */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Nhiệm vụ hoàn thành */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Nhiệm vụ hoàn thành
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {completionRate}%
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
            <CheckCircle2 size={22} />
          </div>
        </div>

        {/* Card 2: Nhiệm vụ quá hạn */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Nhiệm vụ quá hạn
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {overdueTasksCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-inner">
            <AlertTriangle size={22} />
          </div>
        </div>

        {/* Card 3: Tài liệu chờ duyệt */}
        <div
          onClick={() => handleNav(pendingPlansCount > 0 ? 'chuyen-mon-giao-an' : 'cong-viec')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-all group"
        >
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tài liệu chờ duyệt
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {pendingApprovalCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
            <FileCheck size={22} />
          </div>
        </div>

        {/* Card 4: Giáo viên trong tổ */}
        <div
          onClick={() => handleNav('nhan-su-to-vien')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-all group"
        >
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors">
              Giáo viên trong tổ
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {membersCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
            <Users size={22} />
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 3. TWO CHARTS / STATUS PANELS */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Panel 1: Công việc theo trạng thái */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[220px]">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <PieChartIcon size={17} className="text-slate-400" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Công việc theo trạng thái
              </h3>
            </div>
            <button
              onClick={() => handleNav('cong-viec')}
              className="text-xs font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center gap-0.5"
            >
              <span>Xem chi tiết</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center text-center">
              <p className="text-xs text-slate-400 font-normal">
                Chưa có công việc nào để vẽ biểu đồ.
              </p>
            </div>
          ) : (
            <div className="py-4 space-y-3">
              {[
                { label: 'Hoàn thành', count: completedTasksCount, color: 'bg-emerald-500' },
                { label: 'Chờ duyệt sản phẩm', count: waitingTasksCount, color: 'bg-amber-500' },
                { label: 'Đang thực hiện', count: inProgressTasksCount, color: 'bg-indigo-500' },
                { label: 'Chưa bắt đầu', count: notStartedTasksCount, color: 'bg-slate-400' },
              ].map((row) => {
                const pct = tasks.length > 0 ? Math.round((row.count / tasks.length) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                      <span className="font-medium">{row.label}</span>
                      <span className="font-bold">{row.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full ${row.color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Panel 2: Điểm thi đua nổi bật */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[220px]">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Trophy size={17} className="text-[#fbbf24]" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Điểm thi đua nổi bật
              </h3>
            </div>
            <button
              onClick={() => handleNav('thi-dua-bang-diem')}
              className="text-xs font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center gap-0.5"
            >
              <span>Xem bảng xếp hạng</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {topKpiMembers.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center text-center">
              <p className="text-xs text-slate-400 font-normal">
                Chưa có điểm thi đua nào để vẽ biểu đồ.
              </p>
            </div>
          ) : (
            <div className="py-3 space-y-2.5">
              {topKpiMembers.map((entry, idx) => (
                <div
                  key={entry.member.id}
                  onClick={() => handleNav('thi-dua-bang-diem')}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-[11px] ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-900'
                          : 'bg-amber-700 text-white'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {entry.member.name}
                    </span>
                  </div>
                  <span className="font-black text-indigo-600 dark:text-indigo-400">
                    {entry.score}đ
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 4. URGENT TASKS WIDGET */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Clock size={17} className="text-rose-500" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Việc cần xử lý ngay
            </h3>
          </div>
          <button
            onClick={() => handleNav('cong-viec')}
            className="text-xs font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center gap-0.5"
          >
            <span>Tất cả công việc</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {urgentTasks.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center text-center">
            <p className="text-xs text-slate-400 font-normal">
              Không có việc nào cần xử lý gấp.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {urgentTasks.map((t) => (
              <div
                key={t.id}
                onClick={() => handleNav('cong-viec')}
                className="p-3 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-xl flex items-center justify-between cursor-pointer hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {t.title}
                  </p>
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    Hạn chót: {t.dueDate} • Người chủ trì: {t.leaderName}
                  </p>
                </div>
                <span className="text-xs font-bold text-rose-600 bg-rose-100 dark:bg-rose-900/60 px-2 py-0.5 rounded-full">
                  Khẩn cấp
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
