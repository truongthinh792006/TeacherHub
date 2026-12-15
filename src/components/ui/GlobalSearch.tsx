import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  CheckSquare,
  MessageSquareQuote,
  FolderOpen,
  BookOpen,
  Users,
  CalendarDays,
  Briefcase,
  Search,
  X,
  LucideIcon,
} from 'lucide-react';
import { useAppContext } from '../../app/AppContext';

interface SearchResultItem {
  id: string;
  type: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  tab: string;
}

export function GlobalSearch() {
  const {
    globalSearchOpen,
    setGlobalSearchOpen,
    setActiveTab,
    setGlobalFocus,
    tasksCtrl,
    promptsCtrl,
    docsCtrl,
    journalCtrl,
    studentsCtrl,
    ppctCtrl,
    departmentCtrl,
  } = useAppContext();

  const [searchTerm, setSearchTerm] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (globalSearchOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [globalSearchOpen]);

  const results = useMemo(() => {
    if (!searchTerm || searchTerm.length < 2) return [];
    const lowerTerm = searchTerm.toLowerCase();
    const res: SearchResultItem[] = [];

    const readArr = <T,>(key: string): T[] => {
      try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : null;
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    // 1. Thông báo Tổ chuyên môn
    readArr<{ id: string; title: string; content: string; type: string }>('tocm_announcements')
      .filter(
        (a) =>
          a.title?.toLowerCase().includes(lowerTerm) ||
          a.content?.toLowerCase().includes(lowerTerm),
      )
      .forEach((a) =>
        res.push({
          id: a.id,
          type: 'Thông báo',
          icon: Briefcase,
          title: a.title,
          desc: a.type,
          tab: 'thong-bao',
        }),
      );

    // 2. Công việc Tổ chuyên môn
    readArr<{ id: string; title: string; dueDate: string; leaderName: string }>('tocm_department_tasks')
      .filter(
        (t) =>
          t.title?.toLowerCase().includes(lowerTerm) ||
          t.leaderName?.toLowerCase().includes(lowerTerm),
      )
      .forEach((t) =>
        res.push({
          id: t.id,
          type: 'Công việc tổ',
          icon: CheckSquare,
          title: t.title,
          desc: `${t.leaderName || ''} • Hạn ${t.dueDate || ''}`,
          tab: 'cong-viec',
        }),
      );

    // 3. Tổ viên / Giáo viên
    readArr<{ id: string; name: string; email: string; subject: string }>('tocm_members')
      .filter(
        (m) =>
          m.name?.toLowerCase().includes(lowerTerm) ||
          m.email?.toLowerCase().includes(lowerTerm),
      )
      .forEach((m) =>
        res.push({
          id: m.id,
          type: 'Giáo viên',
          icon: Users,
          title: m.name,
          desc: `${m.subject || 'Tin học'} • ${m.email || ''}`,
          tab: 'nhan-su-to-vien',
        }),
      );

    // 4. Giáo án 5512
    readArr<{ id: string; title: string; teacherName: string; grade: string }>('tocm_lesson_plans_5512')
      .filter(
        (s) =>
          s.title?.toLowerCase().includes(lowerTerm) ||
          s.teacherName?.toLowerCase().includes(lowerTerm),
      )
      .forEach((s) =>
        res.push({
          id: s.id,
          type: 'Giáo án 5512',
          icon: BookOpen,
          title: s.title,
          desc: `Khối ${s.grade} • ${s.teacherName}`,
          tab: 'chuyen-mon-giao-an',
        }),
      );

    // 5. Hồ sơ & Tài liệu tổ
    readArr<{ id: string; title: string; category: string; uploaderName: string }>('tocm_department_documents')
      .filter(
        (d) =>
          d.title?.toLowerCase().includes(lowerTerm) ||
          d.uploaderName?.toLowerCase().includes(lowerTerm),
      )
      .forEach((d) =>
        res.push({
          id: d.id,
          type: 'Hồ sơ & Tài liệu',
          icon: FolderOpen,
          title: d.title,
          desc: d.uploaderName || d.category || '',
          tab: 'ho-so-tai-lieu-chung',
        }),
      );

    tasksCtrl.data
      .filter((t) => t.title.toLowerCase().includes(lowerTerm))
      .forEach((t) =>
        res.push({
          id: t.id,
          type: 'Công việc',
          icon: CheckSquare,
          title: t.title,
          desc: t.dueDate,
          tab: 'tasks',
        }),
      );

    ppctCtrl.data.forEach((plan) => {
      if (plan.title.toLowerCase().includes(lowerTerm)) {
        res.push({
          id: plan.id,
          type: 'Kế hoạch PPCT',
          icon: CalendarDays,
          title: plan.title,
          desc: `Khối ${plan.grade} - ${plan.academicYear}`,
          tab: 'ppct',
        });
      }
      plan.lessons
        .filter(
          (l) =>
            l.lessonName.toLowerCase().includes(lowerTerm) ||
            l.topic.toLowerCase().includes(lowerTerm),
        )
        .slice(0, 3)
        .forEach((l) =>
          res.push({
            id: l.id,
            type: `PPCT Lớp ${plan.grade}`,
            icon: CalendarDays,
            title: l.lessonName,
            desc: `Tuần ${l.week} (Tiết ${l.order}) - ${l.topic}`,
            tab: 'ppct',
          }),
        );
    });

    departmentCtrl.data.forEach((d) => {
      if (d.recordType === 'EVALUATION') {
        if (
          d.teacherName.toLowerCase().includes(lowerTerm) ||
          d.lessonName.toLowerCase().includes(lowerTerm) ||
          d.className.toLowerCase().includes(lowerTerm)
        ) {
          res.push({
            id: d.id,
            type: 'Phiếu dự giờ',
            icon: Briefcase,
            title: `${d.teacherName} - ${d.lessonName}`,
            desc: `Lớp ${d.className} (${d.totalScore}/20đ)`,
            tab: 'department',
          });
        }
      } else if (d.recordType === 'MEETING') {
        if (
          d.title.toLowerCase().includes(lowerTerm) ||
          d.content.toLowerCase().includes(lowerTerm)
        ) {
          res.push({
            id: d.id,
            type: 'Biên bản họp tổ',
            icon: Briefcase,
            title: d.title,
            desc: `Ngày ${d.date} - Chủ trì: ${d.chair}`,
            tab: 'department',
          });
        }
      } else if (d.recordType === 'ASSIGNMENT') {
        if (
          d.teacherName.toLowerCase().includes(lowerTerm) ||
          d.assignedClasses.toLowerCase().includes(lowerTerm)
        ) {
          res.push({
            id: d.id,
            type: 'Giáo viên tổ',
            icon: Briefcase,
            title: d.teacherName,
            desc: `Dạy: ${d.assignedClasses} (${d.periodsPerWeek} tiết/tuần)`,
            tab: 'department',
          });
        }
      }
    });

    promptsCtrl.data
      .filter(
        (p) =>
          p.title.toLowerCase().includes(lowerTerm) ||
          p.content.toLowerCase().includes(lowerTerm),
      )
      .forEach((p) =>
        res.push({
          id: p.id,
          type: 'Prompt',
          icon: MessageSquareQuote,
          title: p.title,
          desc: p.category,
          tab: 'prompts',
        }),
      );

    studentsCtrl.data
      .filter(
        (s) =>
          s.name.toLowerCase().includes(lowerTerm) ||
          s.className.toLowerCase().includes(lowerTerm),
      )
      .forEach((s) =>
        res.push({
          id: s.id,
          type: 'Học sinh',
          icon: Users,
          title: s.name,
          desc: s.className,
          tab: 'students',
        }),
      );

    journalCtrl.data
      .filter(
        (j) =>
          j.title.toLowerCase().includes(lowerTerm) ||
          j.content.toLowerCase().includes(lowerTerm),
      )
      .forEach((j) =>
        res.push({
          id: j.id,
          type: 'Nhật ký',
          icon: BookOpen,
          title: j.title,
          desc: j.date,
          tab: 'journal',
        }),
      );

    docsCtrl.data
      .filter(
        (d) =>
          d.title.toLowerCase().includes(lowerTerm) ||
          d.category.toLowerCase().includes(lowerTerm),
      )
      .forEach((d) =>
        res.push({
          id: d.id,
          type: 'Tài liệu',
          icon: FolderOpen,
          title: d.title,
          desc: d.category,
          tab: 'docs',
        }),
      );

    return res.slice(0, 15);
  }, [
    searchTerm,
    globalSearchOpen,
    tasksCtrl.data,
    ppctCtrl.data,
    departmentCtrl.data,
    promptsCtrl.data,
    studentsCtrl.data,
    journalCtrl.data,
    docsCtrl.data,
  ]);

  if (!globalSearchOpen) return null;

  const handleSelect = (res: SearchResultItem) => {
    setActiveTab(res.tab);
    setGlobalFocus({ id: res.id, action: 'view' });
    setGlobalSearchOpen(false);
    setSearchTerm('');
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-start justify-center pt-safe-top sm:p-4 animate-in fade-in duration-200">
      <div className="w-full h-full sm:h-auto sm:max-h-[80vh] max-w-2xl bg-white dark:bg-slate-900 sm:rounded-2xl shadow-2xl flex flex-col animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Search className="text-slate-400" size={20} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Tìm kiếm thông báo, công việc, giáo viên, giáo án, tài liệu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent text-base text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 min-h-[40px]"
          />
          <button
            onClick={() => setSearchTerm('')}
            className={`p-1.5 ${
              searchTerm ? 'opacity-100' : 'opacity-0'
            } transition-opacity text-slate-400`}
          >
            <X size={18} />
          </button>
          <button
            onClick={() => setGlobalSearchOpen(false)}
            className="p-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-semibold whitespace-nowrap"
          >
            Đóng
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {searchTerm.length > 0 && searchTerm.length < 2 && (
            <p className="p-4 text-center text-xs text-slate-500">Nhập ít nhất 2 ký tự để tìm kiếm...</p>
          )}
          {searchTerm.length >= 2 && results.length === 0 && (
            <p className="p-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
              <Search size={28} className="opacity-30" /> Không tìm thấy kết quả nào phù hợp.
            </p>
          )}
          {results.map((res, idx) => {
            const Icon = res.icon;
            return (
              <button
                key={idx}
                onClick={() => handleSelect(res)}
                className="w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-start gap-3.5 rounded-xl transition-colors min-h-[56px]"
              >
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg text-indigo-600 dark:text-indigo-400 flex-shrink-0">
                  <Icon size={18} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {res.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {res.desc}
                  </p>
                </div>
                <span className="text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded flex-shrink-0">
                  {res.type}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
