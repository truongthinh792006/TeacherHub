import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Award,
  Plus,
  Minus,
  TrendingUp,
  Calendar,
  User,
  Star,
  CheckCircle2,
  AlertTriangle,
  X,
  Edit2,
  Trash2,
} from 'lucide-react';
import { initialMembers } from '../../lib/mockData';
import { useAppContext } from '../../app/AppContext';
import { useSaveOnChange } from '../../hooks/useStorageController';

const STORAGE_KEY_KPI_RECORDS = 'tocm_kpi_records';

export interface KPILogEntry {
  id: string;
  teacherId: string;
  teacherName: string;
  type: 'PLUS' | 'MINUS';
  points: number;
  category: 'GIAO_AN' | 'THAO_GIANG' | 'DUNG_GIO' | 'HSG' | 'HOAT_DONG' | 'KHAC';
  reason: string;
  date: string;
}

export function KPIPage({ initialTab = 'bang-diem' }: { initialTab?: 'bang-diem' | 'xep-loai' }) {
  const { canManage } = useAppContext();
  const [activeTab, setActiveTab] = useState<'bang-diem' | 'xep-loai'>(initialTab);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const membersList = (() => {
    try {
      const saved = localStorage.getItem('tocm_members');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return initialMembers;
  })();

  const [kpiLogs, setKpiLogs] = useState<KPILogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_KPI_RECORDS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'kpi-1',
        teacherId: 'mem-1',
        teacherName: 'Bùi Thị Yến Nhi',
        type: 'PLUS',
        points: 5,
        category: 'THAO_GIANG',
        reason: 'Thao giảng chuyên đề Python Khối 10 đạt loại Giỏi',
        date: '2026-09-10',
      },
      {
        id: 'kpi-2',
        teacherId: 'mem-1',
        teacherName: 'Bùi Thị Yến Nhi',
        type: 'PLUS',
        points: 3,
        category: 'GIAO_AN',
        reason: 'Nộp kế hoạch bài dạy đúng hạn tuần 1-4',
        date: '2026-09-12',
      },
      {
        id: 'kpi-3',
        teacherId: 'mem-2',
        teacherName: 'Bùi Thị Kiều Oanh',
        type: 'PLUS',
        points: 3,
        category: 'GIAO_AN',
        reason: 'Nộp kế hoạch bài dạy đúng hạn tuần 1-4',
        date: '2026-09-12',
      },
      {
        id: 'kpi-4',
        teacherId: 'mem-3',
        teacherName: 'Đặng Thị Thúy Giang',
        type: 'PLUS',
        points: 5,
        category: 'HOAT_DONG',
        reason: 'Bảo dưỡng và cài đặt hoàn tất phòng máy tính số 2',
        date: '2026-09-08',
      },
    ];
  });

  useSaveOnChange(STORAGE_KEY_KPI_RECORDS, kpiLogs);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [formTeacherId, setFormTeacherId] = useState(membersList[0]?.id || '');
  const [formType, setFormType] = useState<'PLUS' | 'MINUS'>('PLUS');
  const [formPoints, setFormPoints] = useState<number>(3);
  const [formCategory, setFormCategory] = useState<KPILogEntry['category']>('GIAO_AN');
  const [formReason, setFormReason] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);

  const openCreateModal = () => {
    setEditingLogId(null);
    setFormTeacherId(membersList[0]?.id || '');
    setFormType('PLUS');
    setFormPoints(3);
    setFormCategory('GIAO_AN');
    setFormReason('');
    setFormDate(new Date().toISOString().split('T')[0]);
    setIsModalOpen(true);
  };

  const openEditModal = (log: KPILogEntry) => {
    setEditingLogId(log.id);
    const matched = membersList.find((m) => m.id === log.teacherId || m.name === log.teacherName);
    setFormTeacherId(matched?.id || log.teacherId);
    setFormType(log.type);
    setFormPoints(log.points);
    setFormCategory(log.category);
    setFormReason(log.reason);
    setFormDate(log.date || new Date().toISOString().split('T')[0]);
    setIsModalOpen(true);
  };

  const handleAddKpiLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formReason.trim()) return;

    const teacher = membersList.find((m) => m.id === formTeacherId) || membersList[0];

    if (editingLogId) {
      setKpiLogs((prev) =>
        prev.map((l) =>
          l.id === editingLogId
            ? {
                ...l,
                teacherId: teacher ? teacher.id : formTeacherId,
                teacherName: teacher ? teacher.name : 'Giáo viên',
                type: formType,
                points: Number(formPoints),
                category: formCategory,
                reason: formReason.trim(),
                date: formDate,
              }
            : l,
        ),
      );
    } else {
      const newLog: KPILogEntry = {
        id: 'kpi-' + Date.now(),
        teacherId: teacher ? teacher.id : formTeacherId,
        teacherName: teacher ? teacher.name : 'Giáo viên',
        type: formType,
        points: Number(formPoints),
        category: formCategory,
        reason: formReason.trim(),
        date: formDate,
      };
      setKpiLogs((prev) => [newLog, ...prev]);
    }

    setIsModalOpen(false);
    setEditingLogId(null);
    setFormReason('');
    setFormPoints(3);
  };

  const handleDeleteLog = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xoá bản ghi thi đua này không?')) {
      setKpiLogs((prev) => prev.filter((l) => l.id !== id));
    }
  };

  const availableMonths = Array.from(
    new Set(kpiLogs.map((l) => (l.date ? l.date.slice(0, 7) : '')).filter(Boolean)),
  ).sort((a, b) => b.localeCompare(a));

  const filteredLogs =
    selectedMonth === 'all'
      ? kpiLogs
      : kpiLogs.filter((l) => l.date?.startsWith(selectedMonth));

  // Calculate scores per teacher (Base score = 100)
  const teacherScores = membersList.map((member) => {
    const logs = filteredLogs.filter(
      (l) => l.teacherId === member.id || l.teacherName === member.name,
    );
    const plusPoints = logs
      .filter((l) => l.type === 'PLUS')
      .reduce((acc, curr) => acc + curr.points, 0);
    const minusPoints = logs
      .filter((l) => l.type === 'MINUS')
      .reduce((acc, curr) => acc + curr.points, 0);
    const totalScore = 100 + plusPoints - minusPoints;

    let rank = 'Hoàn thành Tốt';
    if (totalScore >= 108) rank = 'Hoàn thành Xuất sắc';
    else if (totalScore < 95) rank = 'Hoàn thành Nhiệm vụ';

    return {
      member,
      plusPoints,
      minusPoints,
      totalScore,
      rank,
      logsCount: logs.length,
    };
  });

  // Sort by total score descending
  teacherScores.sort((a, b) => b.totalScore - a.totalScore);

  return (
    <div className="space-y-5 font-sans pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Trophy size={20} className="text-[#fbbf24]" />
            <span>Thi đua & KPI Tổ Chuyên Môn</span>
          </h1>
          <p className="text-xs text-slate-500">
            Theo dõi, ghi nhận điểm cộng/trừ và xếp loại thi đua giáo viên (Điểm gốc: 100đ).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
          >
            <option value="all">Tất cả thời gian</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                Tháng {ym.split('-')[1]}/{ym.split('-')[0]}
              </option>
            ))}
          </select>

          {canManage && (
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>Ghi nhận Điểm thi đua</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800/70 p-1 rounded-xl gap-1 w-fit">
        <button
          onClick={() => setActiveTab('bang-diem')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'bang-diem'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          Bảng điểm thi đua
        </button>
        <button
          onClick={() => setActiveTab('xep-loai')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'xep-loai'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          Đánh giá & Xếp loại
        </button>
      </div>

      {activeTab === 'xep-loai' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4 text-center w-16">Hạng</th>
                  <th className="py-3 px-4">Giáo viên</th>
                  <th className="py-3 px-4 text-center">Điểm gốc</th>
                  <th className="py-3 px-4 text-center">Cộng</th>
                  <th className="py-3 px-4 text-center">Trừ</th>
                  <th className="py-3 px-4 text-center">Tổng điểm</th>
                  <th className="py-3 px-4">Xếp loại thi đua</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {teacherScores.map((item, idx) => (
                  <tr key={item.member.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-center font-black text-slate-900 dark:text-white">#{idx + 1}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{item.member.name}</td>
                    <td className="py-3 px-4 text-center text-slate-500">100</td>
                    <td className="py-3 px-4 text-center font-semibold text-emerald-600">+{item.plusPoints}</td>
                    <td className="py-3 px-4 text-center font-semibold text-rose-600">-{item.minusPoints}</td>
                    <td className="py-3 px-4 text-center font-black text-indigo-600 dark:text-indigo-400">{item.totalScore}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          item.rank === 'Hoàn thành Xuất sắc'
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        }`}
                      >
                        {item.rank}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'bang-diem' && (
        <>

      {/* Top 3 Emulation Ranking Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {teacherScores.map((item, index) => (
          <div
            key={item.member.id}
            className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm space-y-3 relative overflow-hidden ${
              index === 0
                ? 'border-amber-300 dark:border-amber-700/60 bg-gradient-to-b from-amber-50/40 to-white dark:from-amber-950/20 dark:to-slate-900'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs ${
                    index === 0
                      ? 'bg-amber-400 text-slate-950'
                      : index === 1
                      ? 'bg-slate-300 text-slate-900'
                      : 'bg-amber-700 text-white'
                  }`}
                >
                  #{index + 1}
                </span>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {item.member.name}
                </h3>
              </div>

              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  item.rank === 'Hoàn thành Xuất sắc'
                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200'
                    : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200'
                }`}
              >
                {item.rank}
              </span>
            </div>

            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                {item.totalScore}
              </span>
              <span className="text-xs text-slate-400">điểm</span>
              <span className="text-xs text-emerald-600 font-semibold ml-auto">
                +{item.plusPoints}
              </span>
              <span className="text-xs text-rose-600 font-semibold">
                -{item.minusPoints}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* History Log */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Nhật ký điểm thưởng / phạt gần đây
        </h3>

        <div className="space-y-2">
          {filteredLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Chưa có bản ghi điểm thi đua trong khoảng thời gian này.
            </p>
          ) : (
            filteredLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-xs border border-slate-100 dark:border-slate-800"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                    log.type === 'PLUS'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                  }`}
                >
                  {log.type === 'PLUS' ? '+' : '-'}
                  {log.points}
                </div>
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-200">
                    {log.teacherName} — <span className="font-normal text-slate-600 dark:text-slate-400">{log.reason}</span>
                  </p>
                  <p className="text-[10px] text-slate-400">{log.date}</p>
                </div>
              </div>

              {canManage && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEditModal(log)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                    title="Sửa điểm"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                    title="Xoá"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </div>
          )))}
        </div>
      </div>
        </>
      )}

      {/* Modal: Ghi nhận điểm thi đua */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingLogId ? 'Chỉnh sửa điểm thi đua' : 'Ghi nhận điểm thi đua'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddKpiLog} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1">Giáo viên *</label>
                <select
                  value={formTeacherId}
                  onChange={(e) => setFormTeacherId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                >
                  {membersList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Loại điểm *</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as 'PLUS' | 'MINUS')}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="PLUS">+ Điểm thưởng (Cộng)</option>
                    <option value="MINUS">- Điểm phạt (Trừ)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số điểm *</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={formPoints}
                    onChange={(e) => setFormPoints(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-center"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Danh mục tiêu chí</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as KPILogEntry['category'])}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                >
                  <option value="GIAO_AN">Nộp kế hoạch bài dạy đúng hạn</option>
                  <option value="THAO_GIANG">Thao giảng / Báo cáo chuyên đề</option>
                  <option value="DUNG_GIO">Đúng giờ, không trễ tiết</option>
                  <option value="HSG">Bồi dưỡng Học sinh giỏi</option>
                  <option value="HOAT_DONG">Hoạt động phong trào / Phòng máy</option>
                  <option value="KHAC">Khác</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Ngày ghi nhận *</label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Lý do chi tiết *</label>
                <input
                  type="text"
                  value={formReason}
                  onChange={(e) => setFormReason(e.target.value)}
                  placeholder="Thao giảng đạt loại Giỏi / Nộp trễ giáo án 1 ngày..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-bold hover:bg-indigo-700 mt-2"
              >
                {editingLogId ? 'Lưu thay đổi' : 'Ghi nhận vào sổ thi đua'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
