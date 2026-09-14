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

export function KPIPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>('Tháng 9/2026');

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
        teacherName: 'Nguyễn Trường Thịnh',
        type: 'PLUS',
        points: 5,
        category: 'THAO_GIANG',
        reason: 'Thao giảng chuyên đề Python Khối 10 đạt loại Giỏi',
        date: '2026-09-10',
      },
      {
        id: 'kpi-2',
        teacherId: 'mem-1',
        teacherName: 'Nguyễn Trường Thịnh',
        type: 'PLUS',
        points: 3,
        category: 'GIAO_AN',
        reason: 'Nộp kế hoạch bài dạy đúng hạn tuần 1-4',
        date: '2026-09-12',
      },
      {
        id: 'kpi-3',
        teacherId: 'mem-2',
        teacherName: 'Trần Thị Mai Lan',
        type: 'PLUS',
        points: 3,
        category: 'GIAO_AN',
        reason: 'Nộp kế hoạch bài dạy đúng hạn tuần 1-4',
        date: '2026-09-12',
      },
      {
        id: 'kpi-4',
        teacherId: 'mem-3',
        teacherName: 'Lê Hoàng Nam',
        type: 'PLUS',
        points: 5,
        category: 'HOAT_DONG',
        reason: 'Bảo dưỡng và cài đặt hoàn tất phòng máy tính số 2',
        date: '2026-09-08',
      },
    ];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_KPI_RECORDS, JSON.stringify(kpiLogs));
  }, [kpiLogs]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formTeacherId, setFormTeacherId] = useState(initialMembers[0]?.id || '');
  const [formType, setFormType] = useState<'PLUS' | 'MINUS'>('PLUS');
  const [formPoints, setFormPoints] = useState<number>(3);
  const [formCategory, setFormCategory] = useState<KPILogEntry['category']>('GIAO_AN');
  const [formReason, setFormReason] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);

  const handleAddKpiLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formReason.trim()) return;

    const teacher = initialMembers.find((m) => m.id === formTeacherId) || initialMembers[0];

    const newLog: KPILogEntry = {
      id: 'kpi-' + Date.now(),
      teacherId: formTeacherId,
      teacherName: teacher ? teacher.name : 'Giáo viên',
      type: formType,
      points: Number(formPoints),
      category: formCategory,
      reason: formReason.trim(),
      date: formDate,
    };

    setKpiLogs((prev) => [newLog, ...prev]);
    setIsModalOpen(false);
    setFormReason('');
    setFormPoints(3);
  };

  const handleDeleteLog = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xoá bản ghi thi đua này không?')) {
      setKpiLogs((prev) => prev.filter((l) => l.id !== id));
    }
  };

  // Calculate scores per teacher (Base score = 100)
  const teacherScores = initialMembers.map((member) => {
    const logs = kpiLogs.filter((l) => l.teacherId === member.id);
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
            <option value="Tháng 9/2026">Tháng 9/2026</option>
            <option value="Tháng 10/2026">Tháng 10/2026</option>
            <option value="Học kỳ 1">Học kỳ 1 (Tổng kết)</option>
          </select>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-[#0f1e36] hover:bg-[#1a2e4c] text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>+ Ghi nhận Điểm thi đua</span>
          </button>
        </div>
      </div>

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
            {index === 0 && (
              <div className="absolute top-3 right-3 text-amber-500">
                <Star size={18} className="fill-amber-400" />
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0f1e36] text-white flex items-center justify-center font-bold text-sm">
                #{index + 1}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {item.member.name}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {item.member.role === 'to_truong' ? 'Tổ trưởng' : item.member.role === 'to_pho' ? 'Tổ phó' : 'Giáo viên'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-500 font-medium">Tổng điểm thi đua:</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                {item.totalScore} đ
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="text-emerald-600 font-semibold">+{item.plusPoints}đ</span>
              <span className="text-rose-600 font-semibold">-{item.minusPoints}đ</span>
              <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-full font-bold">
                {item.rank}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Emulation Logs List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Nhật ký cộng / trừ điểm thi đua gần đây
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {kpiLogs.map((log) => (
            <div key={log.id} className="py-3 flex items-center justify-between text-xs gap-3">
              <div className="flex items-center gap-3">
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

              <button
                onClick={() => handleDeleteLog(log.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                title="Xoá"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: Ghi nhận điểm thi đua */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ghi nhận điểm thi đua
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
                  {initialMembers.map((m) => (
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
                className="w-full bg-[#0f1e36] text-white py-2.5 rounded-xl font-bold hover:bg-[#1a2e4c] mt-2"
              >
                Ghi nhận vào sổ thi đua
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
