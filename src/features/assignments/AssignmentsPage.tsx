import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarDays,
  Plus,
  ArrowLeft,
  Edit2,
  Trash2,
  X,
  Users,
  CheckCircle2,
  Clock,
  HelpCircle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  TeachingAssignment,
  TimetableSlot,
  Member,
  DayOfWeek,
  TimetableSession,
  PeriodIndex,
} from '../../types';
import {
  initialTeachingAssignments,
  initialTimetableSlots,
  initialMembers,
  initialDepartmentSettings,
} from '../../lib/mockData';
import { useAppContext } from '../../app/AppContext';
import { useSaveOnChange } from '../../hooks/useStorageController';

const STORAGE_KEY_ASSIGNMENTS = 'tocm_teaching_assignments';
const STORAGE_KEY_TIMETABLE = 'tocm_timetable_slots';

export function AssignmentsPage() {
  const { isLeader, canManage, currentUser } = useAppContext();
  const [viewMode, setViewMode] = useState<'assignments' | 'timetable'>(() => {
    try {
      const saved = sessionStorage.getItem('tocm_assignments_view_mode');
      return saved === 'timetable' ? 'timetable' : 'assignments';
    } catch {
      return 'assignments';
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('tocm_assignments_view_mode', viewMode);
    } catch {
      // ignore sessionStorage errors
    }
  }, [viewMode]);
  const [members] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem('tocm_members');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : initialMembers;
    } catch {
      return initialMembers;
    }
  });

  const [assignments, setAssignments] = useState<TeachingAssignment[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ASSIGNMENTS);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : initialTeachingAssignments;
    } catch {
      return initialTeachingAssignments;
    }
  });

  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TIMETABLE);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : initialTimetableSlots;
    } catch {
      return initialTimetableSlots;
    }
  });

  useSaveOnChange(STORAGE_KEY_ASSIGNMENTS, assignments);
  useSaveOnChange(STORAGE_KEY_TIMETABLE, timetableSlots);

  // Modal State for Add/Edit Assignment
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);
  const [formTeacherId, setFormTeacherId] = useState<string>('');
  const [formSubject, setFormSubject] = useState<string>('Tin học');
  const [formClasses, setFormClasses] = useState<string>('');
  const [formPeriods, setFormPeriods] = useState<number>(16);
  const [formReduced, setFormReduced] = useState<number>(3);
  const [formSubstitute, setFormSubstitute] = useState<number>(0);
  const [formConcurrent, setFormConcurrent] = useState<string>('');

  // Modal State for Slot Detail
  const [selectedCell, setSelectedCell] = useState<{
    day: DayOfWeek;
    session: TimetableSession;
    period: PeriodIndex;
  } | null>(null);

  // Modal State for Edit Personal Timetable
  const [isEditTkbModalOpen, setIsEditTkbModalOpen] = useState<boolean>(false);
  const [tkbFormDay, setTkbFormDay] = useState<DayOfWeek>(2);
  const [tkbFormSession, setTkbFormSession] = useState<TimetableSession>('morning');
  const [tkbFormPeriod, setTkbFormPeriod] = useState<PeriodIndex>(1);
  const [tkbFormTeacherId, setTkbFormTeacherId] = useState<string>(members[0]?.id || '');
  const [tkbFormClass, setTkbFormClass] = useState<string>('10A1');
  const [tkbFormRoom, setTkbFormRoom] = useState<string>('PM1');
  const [roomFilter, setRoomFilter] = useState<'all' | 'PM1' | 'PM2'>('all');
  const [tkbError, setTkbError] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingAssignmentId(null);
    setFormTeacherId(members[0]?.id || '');
    setFormSubject('Tin học');
    setFormClasses('');
    setFormPeriods(16);
    setFormReduced(3);
    setFormSubstitute(0);
    setFormConcurrent('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: TeachingAssignment) => {
    setEditingAssignmentId(item.id);
    setFormTeacherId(item.teacherId);
    setFormSubject(item.subject);
    setFormClasses(item.classes);
    setFormPeriods(item.periodsPerWeek);
    setFormReduced(item.reducedPeriods);
    setFormSubstitute(item.substitutePeriods);
    setFormConcurrent(item.concurrentDuties || '');
    setIsModalOpen(true);
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = members.find((m) => m.id === formTeacherId) || members[0];
    const totalConverted = Number(formPeriods) + Number(formReduced) + Number(formSubstitute);

    if (editingAssignmentId) {
      setAssignments((prev) =>
        prev.map((item) =>
          item.id === editingAssignmentId
            ? {
                ...item,
                teacherId: formTeacherId,
                teacherName: teacher?.name || 'Giáo viên',
                subject: formSubject,
                classes: formClasses,
                periodsPerWeek: Number(formPeriods),
                reducedPeriods: Number(formReduced),
                substitutePeriods: Number(formSubstitute),
                concurrentDuties: formConcurrent,
                totalConvertedPeriods: totalConverted,
                updatedAt: Date.now(),
              }
            : item,
        ),
      );
    } else {
      const newItem: TeachingAssignment = {
        id: 'assign-' + Date.now(),
        teacherId: formTeacherId,
        teacherName: teacher?.name || 'Giáo viên',
        subject: formSubject,
        classes: formClasses,
        periodsPerWeek: Number(formPeriods),
        reducedPeriods: Number(formReduced),
        substitutePeriods: Number(formSubstitute),
        concurrentDuties: formConcurrent,
        totalConvertedPeriods: totalConverted,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setAssignments((prev) => [newItem, ...prev]);
    }
    setIsModalOpen(false);
  };

  const handleDeleteAssignment = (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xoá phân công này không?')) {
      setAssignments((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleAddTkbSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setTkbError(null);
    const day = Number(tkbFormDay) as DayOfWeek;
    const period = Number(tkbFormPeriod) as PeriodIndex;
    const normalizedRoom = tkbFormRoom.trim().toUpperCase();
    const teacher = members.find((m) => m.id === tkbFormTeacherId) || members[0];

    const sameCell = timetableSlots.filter(
      (s) => s.dayOfWeek === day && s.session === tkbFormSession && s.period === period,
    );

    const roomConflict = normalizedRoom && normalizedRoom !== 'LỚP HỌC'
      ? sameCell.find((s) => (s.room || '').trim().toUpperCase() === normalizedRoom)
      : undefined;
    if (roomConflict) {
      setTkbError(
        `Phòng ${normalizedRoom} đã có ${roomConflict.teacherName} đặt dạy lớp ${roomConflict.className} vào tiết này.`,
      );
      return;
    }

    const teacherConflict = sameCell.find((s) => s.teacherId === tkbFormTeacherId);
    if (teacherConflict) {
      setTkbError(
        `${teacher?.name || 'Giáo viên'} đã có lịch dạy lớp ${teacherConflict.className} vào tiết này.`,
      );
      return;
    }

    const newSlot: TimetableSlot = {
      id: 'tkb-' + Date.now(),
      dayOfWeek: day,
      session: tkbFormSession,
      period,
      teacherId: tkbFormTeacherId,
      teacherName: teacher?.name || 'Giáo viên',
      subject: 'Tin học',
      className: tkbFormClass,
      room: tkbFormRoom.trim() || 'PM1',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setTimetableSlots((prev) => [...prev, newSlot]);
    setIsEditTkbModalOpen(false);
  };

  const handleDeleteTkbSlot = (id: string) => {
    setTimetableSlots((prev) => prev.filter((s) => s.id !== id));
  };

  // Helper for timetable matrix
  const days: { label: string; value: DayOfWeek }[] = [
    { label: 'Thứ 2', value: 2 },
    { label: 'Thứ 3', value: 3 },
    { label: 'Thứ 4', value: 4 },
    { label: 'Thứ 5', value: 5 },
    { label: 'Thứ 6', value: 6 },
    { label: 'Thứ 7', value: 7 },
  ];
  const periods: PeriodIndex[] = [1, 2, 3, 4, 5];

  const getSlotsForCell = (day: DayOfWeek, session: TimetableSession, period: PeriodIndex) => {
    return timetableSlots.filter((s) => {
      if (s.dayOfWeek !== day || s.session !== session || s.period !== period) return false;
      if (roomFilter === 'all') return true;
      return (s.room || '').trim().toUpperCase() === roomFilter;
    });
  };

  const hasCellConflict = (slots: TimetableSlot[]) => {
    if (slots.length < 2) return false;
    const rooms = slots
      .map((s) => (s.room || '').trim().toUpperCase())
      .filter((r) => r && r !== 'LỚP HỌC');
    if (new Set(rooms).size < rooms.length) return true;
    const teachers = slots.map((s) => s.teacherId);
    return new Set(teachers).size < teachers.length;
  };

  return (
    <div className="space-y-5 font-sans pb-12">
      {/* ----------------------------------------------------------------- */}
      {/* VIEW 1: DANH SÁCH PHÂN CÔNG GIẢNG DẠY */}
      {/* ----------------------------------------------------------------- */}
      {viewMode === 'assignments' && (
        <div className="space-y-4">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:px-6 shadow-sm">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>
                Tiết chuẩn/tuần đang áp dụng:{' '}
                <strong className="font-bold text-slate-900 dark:text-white">
                  {initialDepartmentSettings.standardPeriodsPerWeek} tiết
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setViewMode('timetable')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors shadow-sm"
              >
                <CalendarDays size={15} className="text-slate-500" />
                <span>Thời khoá biểu</span>
              </button>

              {canManage && (
                <button
                  onClick={openAddModal}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  <Plus size={15} />
                  <span>Thêm phân công</span>
                </button>
              )}
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Giáo viên</th>
                    <th className="py-3.5 px-4">Môn dạy</th>
                    <th className="py-3.5 px-4">Khối/lớp</th>
                    <th className="py-3.5 px-4 text-center">Tiết/tuần</th>
                    <th className="py-3.5 px-4">Kiêm nhiệm</th>
                    <th className="py-3.5 px-4 text-center">Quy đổi</th>
                    {canManage && <th className="py-3.5 px-4 text-right">Thao tác</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {assignments.length === 0 ? (
                    <tr>
                      <td colSpan={canManage ? 7 : 6} className="py-12 text-center text-slate-400 text-xs">
                        Chưa có dữ liệu phân công.
                      </td>
                    </tr>
                  ) : (
                    assignments.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900 dark:text-white">
                          {item.teacherName}
                        </td>
                        <td className="py-3.5 px-4">{item.subject}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {item.classes || '—'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold">
                          {item.periodsPerWeek}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                          {item.concurrentDuties || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50">
                            {item.totalConvertedPeriods} tiết
                          </span>
                        </td>
                        {canManage && (
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openEditModal(item)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                                title="Chỉnh sửa"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteAssignment(item.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                                title="Xoá"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 2: THỜI KHOÁ BIỂU TOÀN TỔ */}
      {/* ----------------------------------------------------------------- */}
      {viewMode === 'timetable' && (
        <div className="space-y-4">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:px-6 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setViewMode('assignments')}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <ArrowLeft size={15} />
                <span>Quay lại Phân công</span>
              </button>
              <h2 className="text-base font-bold text-slate-900 dark:text-white border-l border-slate-200 dark:border-slate-700 pl-3">
                Thời khoá biểu toàn tổ
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1 text-[11px] font-semibold">
                {(
                  [
                    { id: 'all', label: 'Tất cả phòng' },
                    { id: 'PM1', label: 'Phòng máy 1' },
                    { id: 'PM2', label: 'Phòng máy 2' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoomFilter(r.id)}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      roomFilter === r.id
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  setTkbError(null);
                  if (roomFilter !== 'all') setTkbFormRoom(roomFilter);
                  setIsEditTkbModalOpen(true);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm"
              >
                <Plus size={14} />
                <span>Đăng ký phòng máy / TKB</span>
              </button>
            </div>
          </div>

          {/* Subtitle Note */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <HelpCircle size={15} className="text-slate-400 flex-shrink-0 mt-0.5" />
            <span>
              Ô 1 người dạy hiện thẳng môn/lớp; từ 2 người trở lên hiện số lượng, bấm vào để xem chi tiết.
              Xanh đậm = trống hoàn toàn, thích hợp xếp lịch họp.
            </span>
          </div>

          {/* Timetable Grid Container */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden p-4 space-y-6">
            {/* Section A: Buổi sáng */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Buổi sáng</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[600px] text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                      <th className="p-2.5 text-center font-bold border border-slate-200 dark:border-slate-700 w-16">
                        Tiết
                      </th>
                      {days.map((d) => (
                        <th
                          key={d.value}
                          className="p-2.5 text-center font-bold border border-slate-200 dark:border-slate-700"
                        >
                          {d.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {periods.map((period) => (
                      <tr key={`m-${period}`}>
                        <td className="p-2 text-center font-bold text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30">
                          Tiết {period}
                        </td>
                        {days.map((d) => {
                          const slots = getSlotsForCell(d.value, 'morning', period);
                          const isFree = slots.length === 0;
                          const conflict = hasCellConflict(slots);
                          return (
                            <td
                              key={`m-${period}-${d.value}`}
                              onClick={() =>
                                setSelectedCell({ day: d.value, session: 'morning', period })
                              }
                              className="p-1.5 border border-slate-200 dark:border-slate-700 text-center cursor-pointer hover:opacity-90 transition-opacity"
                            >
                              {isFree ? (
                                <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-dashed border-emerald-300 dark:border-emerald-800/60 rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] font-semibold transition-colors">
                                  <span>Trống</span>
                                </div>
                              ) : conflict ? (
                                <div className="bg-rose-600 text-white rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] font-bold shadow-sm">
                                  <span>Trùng phòng! ({slots.length})</span>
                                </div>
                              ) : slots.length === 1 ? (
                                <div className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] leading-tight shadow-sm transition-colors">
                                  <span className="font-bold">{slots[0].className} • {slots[0].room || 'PM'}</span>
                                  <span className="text-[10px] opacity-90 truncate max-w-[90px]">
                                    {(slots[0].teacherName || 'GV').split(' ').pop()}
                                  </span>
                                </div>
                              ) : (
                                <div className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] font-bold shadow-sm transition-colors">
                                  <span>{slots.length} phòng/GV</span>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section B: Buổi chiều */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>Buổi chiều</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[600px] text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                      <th className="p-2.5 text-center font-bold border border-slate-200 dark:border-slate-700 w-16">
                        Tiết
                      </th>
                      {days.map((d) => (
                        <th
                          key={d.value}
                          className="p-2.5 text-center font-bold border border-slate-200 dark:border-slate-700"
                        >
                          {d.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {periods.map((period) => (
                      <tr key={`a-${period}`}>
                        <td className="p-2 text-center font-bold text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30">
                          Tiết {period}
                        </td>
                        {days.map((d) => {
                          const slots = getSlotsForCell(d.value, 'afternoon', period);
                          const isFree = slots.length === 0;
                          const conflict = hasCellConflict(slots);
                          return (
                            <td
                              key={`a-${period}-${d.value}`}
                              onClick={() =>
                                setSelectedCell({ day: d.value, session: 'afternoon', period })
                              }
                              className="p-1.5 border border-slate-200 dark:border-slate-700 text-center cursor-pointer hover:opacity-90 transition-opacity"
                            >
                              {isFree ? (
                                <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-dashed border-emerald-300 dark:border-emerald-800/60 rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] font-semibold transition-colors">
                                  <span>Trống</span>
                                </div>
                              ) : conflict ? (
                                <div className="bg-rose-600 text-white rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] font-bold shadow-sm">
                                  <span>Trùng phòng! ({slots.length})</span>
                                </div>
                              ) : slots.length === 1 ? (
                                <div className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] leading-tight shadow-sm transition-colors">
                                  <span className="font-bold">{slots[0].className} • {slots[0].room || 'PM'}</span>
                                  <span className="text-[10px] opacity-90 truncate max-w-[90px]">
                                    {(slots[0].teacherName || 'GV').split(' ').pop()}
                                  </span>
                                </div>
                              ) : (
                                <div className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg h-12 flex flex-col items-center justify-center p-1 text-[11px] font-bold shadow-sm transition-colors">
                                  <span>{slots.length} phòng/GV</span>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* MODAL 1: THÊM / SỬA PHÂN CÔNG GIẢNG DẠY */}
      {/* ----------------------------------------------------------------- */}
      {isModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl space-y-5">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingAssignmentId ? 'Chỉnh sửa phân công' : 'Thêm phân công giảng dạy'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full"
                >
                  <X size={18} />
                </button>
              </div>

            {/* Form */}
            <form onSubmit={handleSaveAssignment} className="space-y-4 text-xs">
              {/* Dropdown Giáo viên */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Giáo viên *
                </label>
                <select
                  value={formTeacherId}
                  onChange={(e) => setFormTeacherId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                  required
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role === 'to_truong' ? 'Tổ trưởng' : m.role === 'to_pho' ? 'Tổ phó' : 'Giáo viên'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Dropdown Môn dạy chính */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Môn dạy chính *
                </label>
                <select
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                >
                  <option value="Tin học">Tin học</option>
                  <option value="Tin học ứng dụng">Tin học ứng dụng</option>
                  <option value="Khoa học máy tính">Khoa học máy tính</option>
                  <option value="Hoạt động trải nghiệm">Hoạt động trải nghiệm</option>
                </select>
              </div>

              {/* Text: Khối/lớp phụ trách */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Khối/lớp phụ trách
                </label>
                <input
                  type="text"
                  value={formClasses}
                  onChange={(e) => setFormClasses(e.target.value)}
                  placeholder="6A1, 6A2 hoặc 10A1, 10A2"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                />
              </div>

              {/* 3 Number Columns */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Tiết/tuần (TKB)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formPeriods}
                    onChange={(e) => setFormPeriods(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-center outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Tiết giảm/tuần
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formReduced}
                    onChange={(e) => setFormReduced(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-center outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Dạy thay/bù
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formSubstitute}
                    onChange={(e) => setFormSubstitute(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-center outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>
              </div>

              {/* Dropdown Kiêm nhiệm */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Kiêm nhiệm (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={formConcurrent}
                  onChange={(e) => setFormConcurrent(e.target.value)}
                  placeholder="Tổ trưởng, Chủ nhiệm, Phụ trách phòng máy..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Total Calculation Note */}
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 rounded-xl flex items-center justify-between text-blue-900 dark:text-blue-300">
                <span className="font-semibold">Tổng tiết quy đổi:</span>
                <span className="text-sm font-black">
                  {Number(formPeriods) + Number(formReduced) + Number(formSubstitute)} tiết / tuần
                </span>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors"
              >
                {editingAssignmentId ? 'Lưu thay đổi' : 'Thêm phân công'}
              </button>
            </form>
          </div>
        </div>,
        document.body,
      )}

      {/* ----------------------------------------------------------------- */}
      {/* MODAL 2: XEM CHI TIẾT Ô THỜI KHOÁ BIỂU */}
      {/* ----------------------------------------------------------------- */}
      {selectedCell &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Chi tiết Tiết {selectedCell.period} — {days.find((d) => d.value === selectedCell.day)?.label}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedCell.session === 'morning' ? 'Buổi sáng' : 'Buổi chiều'}
                </p>
              </div>
              <button
                onClick={() => setSelectedCell(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            {/* List slots in this cell */}
            <div className="space-y-2">
              {getSlotsForCell(selectedCell.day, selectedCell.session, selectedCell.period).length === 0 ? (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-center space-y-1">
                  <CheckCircle2 size={24} className="mx-auto text-emerald-600 dark:text-emerald-400" />
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                    Tất cả giáo viên trong tổ đều trống tiết này!
                  </p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    Thời điểm lý tưởng để xếp lịch sinh hoạt chuyên môn hoặc họp tổ.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Giáo viên đang có tiết dạy ({getSlotsForCell(selectedCell.day, selectedCell.session, selectedCell.period).length}):
                  </p>
                  {getSlotsForCell(selectedCell.day, selectedCell.session, selectedCell.period).map((slot) => (
                    <div
                      key={slot.id}
                      className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{slot.teacherName}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Lớp {slot.className} • Phòng: {slot.room || 'PM'}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteTkbSlot(slot.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 rounded"
                        title="Xoá tiết này"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!selectedCell) return;
                  setTkbError(null);
                  setTkbFormDay(selectedCell.day);
                  setTkbFormSession(selectedCell.session);
                  setTkbFormPeriod(selectedCell.period);
                  if (roomFilter !== 'all') setTkbFormRoom(roomFilter);
                  setSelectedCell(null);
                  setIsEditTkbModalOpen(true);
                }}
                className="py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors"
              >
                + Đăng ký vào tiết này
              </button>
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* ----------------------------------------------------------------- */}
      {/* MODAL 3: SỬA THỜI KHOÁ BIỂU CỦA TÔI */}
      {/* ----------------------------------------------------------------- */}
      {isEditTkbModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Thêm / Xếp tiết thời khoá biểu
              </h3>
              <button
                onClick={() => setIsEditTkbModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddTkbSlot} className="space-y-3 text-xs">
              {tkbError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold">
                  {tkbError}
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Giáo viên *
                </label>
                <select
                  value={tkbFormTeacherId}
                  onChange={(e) => setTkbFormTeacherId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Thứ trong tuần *
                  </label>
                  <select
                    value={tkbFormDay}
                    onChange={(e) => setTkbFormDay(Number(e.target.value) as DayOfWeek)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  >
                    {days.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Buổi *
                  </label>
                  <select
                    value={tkbFormSession}
                    onChange={(e) => setTkbFormSession(e.target.value as TimetableSession)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="morning">Buổi sáng</option>
                    <option value="afternoon">Buổi chiều</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Tiết *
                  </label>
                  <select
                    value={tkbFormPeriod}
                    onChange={(e) => setTkbFormPeriod(Number(e.target.value) as PeriodIndex)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  >
                    {periods.map((p) => (
                      <option key={p} value={p}>
                        Tiết {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Lớp *
                  </label>
                  <input
                    type="text"
                    value={tkbFormClass}
                    onChange={(e) => setTkbFormClass(e.target.value)}
                    placeholder="10A1"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Phòng
                  </label>
                  <select
                    value={['PM1', 'PM2', 'Lớp học'].includes(tkbFormRoom) ? tkbFormRoom : 'PM1'}
                    onChange={(e) => setTkbFormRoom(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="PM1">Phòng máy 1 (PM1)</option>
                    <option value="PM2">Phòng máy 2 (PM2)</option>
                    <option value="Lớp học">Lớp học</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors mt-2"
              >
                Lưu vào thời khoá biểu
              </button>
            </form>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
