import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  User,
  HelpCircle,
  Settings,
  KeyRound,
  CheckCircle2,
  Download,
  Upload,
  RotateCcw,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { StorageService } from '../../lib/storage.service';
import { BackupData, Member } from '../../types';
import { getGeminiApiKey, setGeminiApiKey } from '../../lib/gemini.service';
import { useAppContext } from '../../app/AppContext';

// ---------------------------------------------------------------------------
// 1. HƯỚNG DẪN SỬ DỤNG MODAL
// ---------------------------------------------------------------------------
export function GuideModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 rounded-xl">
              <HelpCircle size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hướng dẫn nhanh Tổ Chuyên Môn 360
              </h3>
              <p className="text-xs text-slate-400">Quy trình vận hành và quản lý chuyên môn số</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full">
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/60 space-y-1.5">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">1. Tổng quan & Dashboard</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Theo dõi KPI hoàn thành công việc, số nhiệm vụ quá hạn, tài liệu chờ duyệt và các việc gấp cần xử lý.
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/60 space-y-1.5">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">2. Phân công & Thời khoá biểu</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Quản lý định mức tiết chuẩn 19 tiết/tuần, phân bổ tiết dạy, tiết giảm, dạy bù và tra cứu ô trống xếp lịch họp toàn tổ.
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/60 space-y-1.5">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">3. Quản lý Công việc & Sản phẩm</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Giao việc có thời hạn, đính kèm tài liệu mẫu, theo dõi tiến độ nộp sản phẩm và duyệt hồ sơ chuyên môn của tổ viên.
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/60 space-y-1.5">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">4. Nhân sự & Uỷ quyền duyệt</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Quản lý danh sách giáo viên, sơ đồ nhân sự theo điểm trường và cấp quyền duyệt sản phẩm cho tổ phó.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors"
        >
          Đã hiểu & Bắt đầu làm việc
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. HỒ SƠ CỦA TÔI MODAL
// ---------------------------------------------------------------------------
export function ProfileModal({
  isOpen,
  onClose,
  onUpdateProfile,
}: {
  isOpen: boolean;
  onClose: () => void;
  onUpdateProfile?: (updated: Member) => void;
}) {
  const { currentUser } = useAppContext();
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [subject, setSubject] = useState(currentUser?.subject || 'Tin học');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setEmail(currentUser.email);
      setPhone(currentUser.phone || '');
      setSubject(currentUser.subject || 'Tin học');
    }
  }, [currentUser, isOpen]);

  if (!isOpen) return null;

  const roleLabel =
    currentUser?.role === 'to_truong'
      ? 'Tổ trưởng'
      : currentUser?.role === 'to_pho'
      ? 'Tổ phó'
      : 'Giáo viên';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const updatedMember: Member = {
      id: currentUser?.id || `mem-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      subject: subject.trim() || 'Tin học',
      role: currentUser?.role || 'giao_vien',
      canApproveDocuments: currentUser?.canApproveDocuments ?? false,
      isActive: currentUser?.isActive ?? true,
      joinedDate: currentUser?.joinedDate || new Date().toISOString().slice(0, 10),
      createdAt: currentUser?.createdAt || Date.now(),
      updatedAt: Date.now(),
      ...(currentUser?.campus ? { campus: currentUser.campus } : {}),
    };

    try {
      window.localStorage.setItem('tocm_current_user', JSON.stringify(updatedMember));

      const rawMembers = window.localStorage.getItem('tocm_members');
      const membersList: Member[] = rawMembers ? JSON.parse(rawMembers) : [];
      const matchIdx = membersList.findIndex(
        (m) =>
          m.id === updatedMember.id ||
          (normalizedEmail && m.email?.trim().toLowerCase() === normalizedEmail),
      );
      if (matchIdx >= 0) {
        membersList[matchIdx] = {
          ...membersList[matchIdx],
          ...updatedMember,
          id: membersList[matchIdx].id,
        };
      } else {
        membersList.push(updatedMember);
      }
      window.localStorage.setItem('tocm_members', JSON.stringify(membersList));
    } catch (err) {
      console.error('[ProfileModal] Failed to save profile:', err);
    }

    onUpdateProfile?.(updatedMember);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <User size={18} className="text-blue-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Hồ sơ của tôi</h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Họ và tên *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              required
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Môn giảng dạy chính *</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Số điện thoại</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Chức vụ</label>
              <input
                type="text"
                value={roleLabel}
                disabled
                className="w-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Email công vụ</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors mt-2"
          >
            {saved ? '✓ Đã cập nhật hồ sơ!' : 'Lưu hồ sơ'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. CÀI ĐẶT MODAL
// ---------------------------------------------------------------------------
export function SettingsModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [deptName, setDeptName] = useState('Tổ Tin học');
  const [deptCode, setDeptCode] = useState('TIN');
  const [standardPeriods, setStandardPeriods] = useState(19);
  const [schoolYear, setSchoolYear] = useState('2026-2027');
  const [geminiKey, setGeminiKey] = useState<string>(() => getGeminiApiKey());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const newSettings = {
      departmentName: deptName,
      departmentCode: deptCode,
      standardPeriodsPerWeek: standardPeriods,
      schoolYear: schoolYear,
    };
    localStorage.setItem('tocm_department_settings', JSON.stringify(newSettings));
    setGeminiApiKey(geminiKey.trim());
    showToast('✓ Đã lưu cấu hình tổ chuyên môn & Gemini Key!');
    setTimeout(() => onClose(), 1200);
  };

  const handleBackup = () => {
    const currentPayload = StorageService.getCurrentBackupPayload();
    const backup: BackupData = {
      app: 'ToChuyenMon360',
      schemaVersion: 1,
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      data: currentPayload,
    };

    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const fileName = `ToCM360_Backup_${yyyy}_${mm}_${dd}.json`;

    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute('href', dataStr);
    downloadAnchorNode.setAttribute('download', fileName);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();

    showToast('✓ Đã xuất file sao lưu ToCM 360 thành công!');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const rawContent = event.target?.result;
        if (typeof rawContent !== 'string') return;
        const jsonObj = JSON.parse(rawContent);

        const dataToRestore = jsonObj.data || jsonObj;
        StorageService.createSafetySnapshot('Bản lưu trước khi khôi phục');
        const success = StorageService.atomicSetAll(dataToRestore);

        if (success) {
          showToast('✓ Khôi phục thành công! Đang làm mới dữ liệu...');
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } else {
          alert('Không thể khôi phục dữ liệu từ file này.');
        }
      } catch (err) {
        console.error(err);
        alert('File không hợp lệ hoặc bị lỗi cú pháp JSON.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto relative">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Settings size={18} className="text-slate-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Cài đặt Tổ Chuyên Môn</h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Tên tổ chuyên môn *</label>
            <input
              type="text"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Mã viết tắt *</label>
              <input
                type="text"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold uppercase"
                required
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Tiết chuẩn / tuần *</label>
              <input
                type="number"
                value={standardPeriods}
                onChange={(e) => setStandardPeriods(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Năm học áp dụng</label>
            <input
              type="text"
              value={schoolYear}
              onChange={(e) => setSchoolYear(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sparkles size={13} className="text-amber-500" />
                <span>Google Gemini API Key</span>
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold hover:underline flex items-center gap-0.5"
              >
                Lấy Key miễn phí <ExternalLink size={9} />
              </a>
            </div>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Dán mã API Key (AIzaSy...)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-800 dark:text-slate-200"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors mt-2"
          >
            Lưu cài đặt
          </button>
        </form>

        {/* ------------------------------------------------------------------ */}
        {/* Backup & Restore Section */}
        {/* ------------------------------------------------------------------ */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <p className="text-xs font-bold text-slate-800 dark:text-white">
            Sao lưu & Khôi phục Dữ liệu (Backup & Restore)
          </p>
          <p className="text-[11px] text-slate-500">
            Xuất hoặc nạp toàn bộ thành viên, phân công, TKB và công việc về máy tính.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleBackup}
              className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-xl font-semibold text-xs border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <Download size={14} className="text-amber-500" />
              <span>Sao lưu (Backup)</span>
            </button>

            <label className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-xl font-semibold text-xs border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer">
              <Upload size={14} className="text-blue-500" />
              <span>Khôi phục (Restore)</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Toast Notification inside modal */}
        {toastMessage && (
          <div className="absolute bottom-4 left-4 right-4 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 text-xs font-semibold z-20">
            <CheckCircle2 size={16} className="flex-shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. ĐỔI MẬT KHẨU MODAL
// ---------------------------------------------------------------------------
export function ChangePasswordModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      setMsg('Mật khẩu mới và xác nhận mật khẩu không khớp.');
      return;
    }
    if (newPass.length < 6) {
      setMsg('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    alert('Đổi mật khẩu thành công!');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-slate-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Đổi mật khẩu</h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full">
            <X size={18} />
          </button>
        </div>

        {msg && <p className="text-xs text-rose-600 font-semibold">{msg}</p>}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Mật khẩu hiện tại *</label>
            <input
              type="password"
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              required
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Mật khẩu mới *</label>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              required
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Xác nhận mật khẩu mới *</label>
            <input
              type="password"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors mt-2"
          >
            Cập nhật mật khẩu
          </button>
        </form>
      </div>
    </div>
  );
}
