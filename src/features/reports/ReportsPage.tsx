import React, { useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  CheckCircle2,
  Users,
  Award,
  BookOpen,
  Printer,
  Sparkles,
} from 'lucide-react';
import { initialMembers, initialDepartmentSettings } from '../../lib/mockData';
import {
  DepartmentSettings,
  DepartmentTask,
  LessonEvaluationRecord,
  Member,
  TeachingAssignment,
} from '../../types';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

export function ReportsPage() {
  const [reportPeriod, setReportPeriod] = useState<'month' | 'semester1' | 'yearly'>('month');
  const [reportMonth, setReportMonth] = useState('Tháng 9/2026');
  const [recommendations, setRecommendations] = useState<string>(
    'Đề xuất nhà trường nâng cấp đường truyền Internet cáp quang cho phòng máy số 2 để phục vụ kiểm tra trực tuyến.',
  );

  const deptSettings = readJson<DepartmentSettings>('tocm_department_settings', initialDepartmentSettings);
  const members = readJson<Member[]>('tocm_members', initialMembers);
  const assignments = readJson<TeachingAssignment[]>('tocm_teaching_assignments', []);
  const tasks = readJson<DepartmentTask[]>('tocm_department_tasks', []);
  const lessonPlans = readJson<Array<{ status: string }>>('tocm_lesson_plans_5512', []);
  const evaluations = readJson<LessonEvaluationRecord[]>('tocm_evaluations_5555', []);

  const leaderCount = members.filter((m) => m.role === 'to_truong').length;
  const deputyCount = members.filter((m) => m.role === 'to_pho').length;
  const teacherCount = members.filter((m) => m.role === 'giao_vien').length;

  const totalAssignedPeriods = assignments.reduce((acc, a) => acc + (Number(a.periodsPerWeek) || 0), 0);
  const avgPeriods = members.length > 0 && totalAssignedPeriods > 0
    ? (totalAssignedPeriods / members.length).toFixed(1)
    : String(deptSettings.standardPeriodsPerWeek || 17);

  const approvedPlans = lessonPlans.filter((p) => p.status === 'DA_DUYET').length;
  const approvedRate = lessonPlans.length > 0 ? Math.round((approvedPlans / lessonPlans.length) * 100) : 100;

  const gioiEvals = evaluations.filter((e) => e.rating === 'GIOI').length;
  const gioiRate = evaluations.length > 0 ? Math.round((gioiEvals / evaluations.length) * 100) : 100;

  const completedTasks = tasks.filter((t) => t.status === 'Hoàn thành').length;

  const periodLabel =
    reportPeriod === 'month'
      ? reportMonth
      : reportPeriod === 'semester1'
      ? `Sơ kết Học kỳ 1 năm học ${deptSettings.currentSchoolYear}`
      : `Tổng kết Năm học ${deptSettings.currentSchoolYear}`;

  const handleExportWord = () => {
    // Generate styled HTML document exportable to MS Word (.doc)
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Báo cáo Chuyên môn</title>
        <style>
          body { font-family: 'Times New Roman', serif; font-size: 13pt; line-height: 1.3; }
          h2 { text-align: center; font-size: 14pt; margin-bottom: 5px; }
          h3 { text-align: center; font-size: 13pt; margin-top: 0; }
          p { margin: 6px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th, td { border: 1px solid black; padding: 6px 8px; font-size: 12pt; text-align: left; }
          th { background-color: #f2f2f2; text-align: center; }
        </style>
      </head>
      <body>
        <div style="display: flex; justify-content: space-between;">
          <div style="text-align: center;">
            <p><strong>TRƯỜNG THPT CHUYÊN</strong></p>
            <p><strong>TỔ: ${deptSettings.departmentName.toUpperCase()}</strong></p>
          </div>
          <div style="text-align: center;">
            <p><strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong></p>
            <p><strong>Độc lập - Tự do - Hạnh phúc</strong></p>
          </div>
        </div>
        <hr style="width: 150px; margin: 10px auto;" />
        <h2>BÁO CÁO CÔNG TÁC CHUYÊN MÔN</h2>
        <h3>Thời gian: ${periodLabel}</h3>
        
        <p><strong>I. TÌNH HÌNH ĐỘI NGŨ</strong></p>
        <p>- Tổng số giáo viên trong tổ: ${members.length} đồng chí (${leaderCount} Tổ trưởng, ${deputyCount} Tổ phó, ${teacherCount} Giáo viên).</p>
        <p>- Định mức tiết chuẩn áp dụng: ${deptSettings.standardPeriodsPerWeek} tiết/tuần (Trung bình thực tế: ${avgPeriods} tiết/tuần).</p>
        
        <p><strong>II. KẾT QUẢ THỰC HIỆN NHIỆM VỤ</strong></p>
        <p>1. Nhiệm vụ chuyên môn của tổ: Đã hoàn thành ${completedTasks}/${tasks.length} công việc được giao.</p>
        <p>2. Kế hoạch bài dạy (Giáo án 5512): Đã duyệt ${approvedPlans}/${lessonPlans.length} giáo án (${approvedRate}%).</p>
        <p>3. Thao giảng & dự giờ (CV 5555): ${evaluations.length} tiết dự giờ, tỷ lệ xếp loại Giỏi đạt ${gioiRate}%.</p>
        <p>4. Kiến nghị & đề xuất: ${recommendations}</p>

        <p><strong>III. PHÂN CÔNG GIẢNG DẠY</strong></p>
        <table>
          <thead>
            <tr>
              <th>STT</th>
              <th>Họ và tên</th>
              <th>Chức vụ</th>
              <th>Môn dạy</th>
              <th>Điểm trường</th>
            </tr>
          </thead>
          <tbody>
            ${members
              .map(
                (m, idx) => `
              <tr>
                <td style="text-align: center;">${idx + 1}</td>
                <td>${m.name}</td>
                <td>${m.role === 'to_truong' ? 'Tổ trưởng' : m.role === 'to_pho' ? 'Tổ phó' : 'Giáo viên'}</td>
                <td>${m.subject}</td>
                <td>${m.campus || 'Điểm chính'}</td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>

        <div style="margin-top: 30px; display: flex; justify-content: flex-end;">
          <div style="text-align: center; width: 250px;">
            <p><em>Ngày ..... tháng ..... năm 2026</em></p>
            <p><strong>TỔ TRƯỞNG CHUYÊN MÔN</strong></p>
            <br/><br/><br/>
            <p><strong>${deptSettings.headTeacherName || 'Bùi Thị Yến Nhi'}</strong></p>
          </div>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(['\uFEFF', htmlContent], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bao_cao_to_chuyen_mon_${deptSettings.departmentCode}_${new Date().toISOString().split('T')[0]}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportExcel = () => {
    // Generate CSV for assignments and workload
    const headers = ['STT', 'Họ và tên', 'Chức vụ', 'Môn dạy', 'Điện thoại', 'Điểm trường', 'Quyền duyệt'];
    const rows = members.map((m, idx) => [
      idx + 1,
      m.name,
      m.role === 'to_truong' ? 'Tổ trưởng' : m.role === 'to_pho' ? 'Tổ phó' : 'Giáo viên',
      m.subject,
      m.phone,
      m.campus || 'Điểm chính',
      m.canApproveDocuments ? 'Có' : 'Không',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Bang_phan_cong_chuyen_mon_${deptSettings.departmentCode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5 font-sans pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileText size={20} className="text-indigo-600 dark:text-white" />
            <span>Báo cáo & Thống kê Chuyên môn</span>
          </h1>
          <p className="text-xs text-slate-500">
            Tổng hợp tiến độ chuyên môn định kỳ và xuất văn bản chuẩn gửi Ban Giám Hiệu.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportWord}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Download size={14} />
            <span>Xuất báo cáo Word (.docx)</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Download size={14} />
            <span>Xuất bảng phân công Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Period Selector */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl gap-1 w-fit">
          <button
            onClick={() => setReportPeriod('month')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              reportPeriod === 'month'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Báo cáo Tháng
          </button>
          <button
            onClick={() => setReportPeriod('semester1')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              reportPeriod === 'semester1'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sơ kết Học kỳ 1
          </button>
          <button
            onClick={() => setReportPeriod('yearly')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              reportPeriod === 'yearly'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Tổng kết Năm học
          </button>
        </div>

        {reportPeriod === 'month' && (
          <input
            type="text"
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
            placeholder="Tháng .../2026"
            className="text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-semibold text-slate-700 dark:text-slate-200"
          />
        )}
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Giáo viên trong tổ</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{members.length}</p>
          <p className="text-[11px] text-slate-400">
            {leaderCount} Tổ trưởng • {deputyCount} Tổ phó • {teacherCount} GV
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Tiết dạy / tuần trung bình</p>
          <p className="text-2xl font-black text-emerald-600">{avgPeriods} tiết</p>
          <p className="text-[11px] text-slate-400">Định mức chuẩn: {deptSettings.standardPeriodsPerWeek} tiết</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Kế hoạch bài dạy đã duyệt</p>
          <p className="text-2xl font-black text-blue-600">{approvedRate}%</p>
          <p className="text-[11px] text-slate-400">
            {approvedPlans}/{lessonPlans.length} giáo án theo CV 5512
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Tiết dạy thao giảng xếp Giỏi</p>
          <p className="text-2xl font-black text-amber-600">{gioiRate}%</p>
          <p className="text-[11px] text-slate-400">
            {gioiEvals}/{evaluations.length} phiếu đánh giá CV 5555
          </p>
        </div>
      </div>

      {/* Report Preview Document Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="text-center space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {deptSettings.departmentName.toUpperCase()} — NĂM HỌC {deptSettings.currentSchoolYear}
          </p>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            BÁO CÁO CÔNG TÁC CHUYÊN MÔN ĐỊNH KỲ
          </h2>
          <p className="text-xs text-slate-400">
            Kỳ báo cáo: {periodLabel}
          </p>
        </div>

        <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">I. Tình hình đội ngũ giáo viên</h3>
            <p className="pt-1">
              - Tổng số thành viên trong tổ: <strong>{members.length} đồng chí</strong> ({leaderCount} Tổ trưởng, {deputyCount} Tổ phó, {teacherCount} Giáo viên).
            </p>
            <p>- Phân bổ công tác tại: {deptSettings.campuses.join(', ')}.</p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">II. Thực hiện quy chế chuyên môn</h3>
            <p className="pt-1">
              - Công việc tổ chuyên môn: Đã hoàn thành <strong>{completedTasks}/{tasks.length}</strong> nhiệm vụ được giao.
            </p>
            <p>
              - Kế hoạch bài dạy (CV 5512): Đã phê duyệt <strong>{approvedPlans}/{lessonPlans.length}</strong> giáo án ({approvedRate}%).
            </p>
            <p>
              - Dự giờ, thao giảng (CV 5555): Đã đánh giá <strong>{evaluations.length}</strong> tiết dạy, xếp loại Giỏi đạt <strong>{gioiRate}%</strong>.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5">III. Kiến nghị & Đề xuất (có thể chỉnh sửa trước khi xuất Word)</h3>
            <textarea
              rows={2}
              value={recommendations}
              onChange={(e) => setRecommendations(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <div className="text-center text-xs space-y-1">
            <p className="text-slate-400"><em>Lập báo cáo ngày {new Date().toLocaleDateString('vi-VN')}</em></p>
            <p className="font-bold text-slate-900 dark:text-white">TỔ TRƯỞNG CHUYÊN MÔN</p>
            <p className="font-bold pt-10 text-slate-900 dark:text-white">
              {deptSettings.headTeacherName || 'Bùi Thị Yến Nhi'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
