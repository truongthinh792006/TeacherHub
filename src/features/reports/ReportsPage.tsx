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

export function ReportsPage() {
  const [reportPeriod, setReportPeriod] = useState<'month' | 'semester1' | 'yearly'>('month');
  const [reportMonth, setReportMonth] = useState('Tháng 9/2026');

  const deptSettings = initialDepartmentSettings;
  const members = initialMembers;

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
        <h3>Thời gian: ${reportPeriod === 'month' ? reportMonth : 'Học kỳ 1 năm học ' + deptSettings.currentSchoolYear}</h3>
        
        <p><strong>I. TÌNH HÌNH ĐỘI NGŨ</strong></p>
        <p>- Tổng số giáo viên trong tổ: ${members.length} đồng chí.</p>
        <p>- Định mức tiết chuẩn áp dụng: ${deptSettings.standardPeriodsPerWeek} tiết/tuần.</p>
        
        <p><strong>II. KẾT QUẢ THỰC HIỆN NHIỆM VỤ</strong></p>
        <p>1. Công tác giảng dạy & thực hiện chương trình GDPT 2018: 100% giáo viên hoàn thành đúng tiến độ.</p>
        <p>2. Kế hoạch bài dạy (Giáo án 5512): Đã duyệt 100% giáo án trước khi lên lớp.</p>
        <p>3. Sinh hoạt chuyên môn theo nghiên cứu bài học: Đã tổ chức 02 buổi sinh hoạt chuyên đề hiệu quả.</p>
        <p>4. Công tác kiểm tra & đánh giá: Chuẩn bị đầy đủ ma trận và đề kiểm tra định kỳ.</p>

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
            <p><strong>${deptSettings.headTeacherName || 'Nguyễn Trường Thịnh'}</strong></p>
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
            <FileText size={20} className="text-[#0f1e36] dark:text-white" />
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

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Giáo viên trong tổ</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{members.length}</p>
          <p className="text-[11px] text-slate-400">100% đạt chuẩn đào tạo</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Tiết dạy / tuần trung bình</p>
          <p className="text-2xl font-black text-emerald-600">17.3 tiết</p>
          <p className="text-[11px] text-slate-400">Định mức chuẩn: 19 tiết</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Kế hoạch bài dạy đã duyệt</p>
          <p className="text-2xl font-black text-blue-600">100%</p>
          <p className="text-[11px] text-slate-400">Soạn theo CV 5512</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
          <p className="text-xs text-slate-500 font-medium">Tiết dạy thao giảng xếp Giỏi</p>
          <p className="text-2xl font-black text-amber-600">100%</p>
          <p className="text-[11px] text-slate-400">Đánh giá theo CV 5555</p>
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
            Kỳ báo cáo: {reportPeriod === 'month' ? reportMonth : 'Học kỳ 1'}
          </p>
        </div>

        <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">I. Tình hình đội ngũ giáo viên</h3>
            <p className="pt-1">
              - Tổng số thành viên trong tổ: <strong>{members.length} đồng chí</strong> (01 Tổ trưởng, 01 Tổ phó, 01 Giáo viên).
            </p>
            <p>- Phân bổ công tác tại: {deptSettings.campuses.join(', ')}.</p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">II. Thực hiện quy chế chuyên môn</h3>
            <p className="pt-1">
              - 100% giáo viên thực hiện đúng phân phối chương trình môn Tin học theo định hướng GDPT 2018.
            </p>
            <p>
              - Hồ sơ sổ sách, kế hoạch giáo dục, kế hoạch bài dạy được kiểm tra và ký duyệt đúng quy định trước ngày lên lớp.
            </p>
            <p>
              - Duy trì phòng máy tính số 1 và số 2 hoạt động ổn định, đảm bảo 100% học sinh được thực hành trên máy tính.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">III. Kiến nghị & Đề xuất</h3>
            <p className="pt-1">
              - Đề xuất nhà trường nâng cấp đường truyền Internet cáp quang cho phòng máy số 2 để phục vụ kiểm tra trực tuyến.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <div className="text-center text-xs space-y-1">
            <p className="text-slate-400"><em>Lập báo cáo ngày {new Date().toLocaleDateString('vi-VN')}</em></p>
            <p className="font-bold text-slate-900 dark:text-white">TỔ TRƯỞNG CHUYÊN MÔN</p>
            <p className="font-bold pt-10 text-slate-900 dark:text-white">
              {deptSettings.headTeacherName || 'Nguyễn Trường Thịnh'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
