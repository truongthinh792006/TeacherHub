import React, { useRef, useState, useEffect } from 'react';
import {
  Download,
  Upload,
  Sun,
  Moon,
  RotateCcw,
  AlertTriangle,
  FileCheck,
  X,
  History,
  CheckCircle2,
  CloudUpload,
  CloudDownload,
  LogIn,
  LogOut,
  RefreshCw,
  Flame,
  Sparkles,
  KeyRound,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAppContext } from '../../app/AppContext';
import { localDateString } from '../../lib/date';
import { StorageService } from '../../lib/storage.service';
import { validateBackupData } from '../../lib/backup.validator';
import { BackupData, BackupValidationResult, SafetySnapshotInfo } from '../../types';
import { getGeminiApiKey, setGeminiApiKey } from '../../lib/gemini.service';
import {
  getStoredFirebaseConfig,
  saveStoredFirebaseConfig,
  resetStoredFirebaseConfig,
  DEFAULT_FIREBASE_CONFIG,
} from '../../lib/firebase';
import { MemberAccessManager } from './MemberAccessManager';

export function SettingsPage() {
  const {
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
    glassClass,
    btnPrimary,
    btnSecondary,
    darkMode,
    toggleDarkMode,
  } = useAppContext();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewResult, setPreviewResult] = useState<BackupValidationResult | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [geminiKeyInput, setGeminiKeyInput] = useState<string>(() => getGeminiApiKey());
  const [showKeyText, setShowKeyText] = useState<boolean>(false);
  const [showFirebaseConfig, setShowFirebaseConfig] = useState<boolean>(false);
  const [fbConfigInput, setFbConfigInput] = useState(() =>
    JSON.stringify(getStoredFirebaseConfig(), null, 2),
  );
  const [snapshotInfo, setSnapshotInfo] = useState<SafetySnapshotInfo | null>(() =>
    StorageService.getSafetySnapshotInfo(),
  );

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSaveGeminiKey = (e: React.FormEvent) => {
    e.preventDefault();
    setGeminiApiKey(geminiKeyInput.trim());
    showToast('✓ Đã lưu Google Gemini API Key an toàn!');
  };

  const refreshSnapshotInfo = () => {
    setSnapshotInfo(StorageService.getSafetySnapshotInfo());
  };

  const handleExport = () => {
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

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const rawContent = event.target?.result;
        if (typeof rawContent !== 'string') {
          showAlert('Lỗi', 'Không thể đọc nội dung file.');
          return;
        }

        const jsonObj = JSON.parse(rawContent);
        const result = validateBackupData(jsonObj);

        if (!result.isValid) {
          showAlert(
            'File không hợp lệ',
            `Phát hiện các lỗi trong file sao lưu:\n• ${result.errors.slice(0, 5).join('\n• ')}${
              result.errors.length > 5 ? `\n(và ${result.errors.length - 5} lỗi khác...)` : ''
            }`,
          );
          return;
        }

        setPreviewResult(result);
      } catch (error) {
        console.error('Error parsing JSON backup:', error);
        showAlert('Lỗi', 'File không đúng định dạng JSON hoặc bị hỏng.');
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    reader.onerror = () => {
      showAlert('Lỗi', 'Không thể đọc file backup từ thiết bị.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    reader.readAsText(file);
  };

  const handleConfirmRestore = () => {
    if (!previewResult || !previewResult.data) return;

    const backupData = previewResult.data.data;

    // 1. Tạo Safety Snapshot trước khi ghi đè
    const snapshotCreated = StorageService.createSafetySnapshot(
      `Snapshot tự động trước khi khôi phục ngày ${new Date().toLocaleString('vi-VN')}`,
    );

    // 2. Ghi đè atomically toàn bộ collections
    const success = StorageService.atomicSetAll(backupData);

    if (success) {
      // 3. Cập nhật state React của các controllers
      tasksCtrl.hardSetData(backupData.tasks || []);
      promptsCtrl.hardSetData(backupData.prompts || []);
      docsCtrl.hardSetData(backupData.docs || []);
      journalCtrl.hardSetData(backupData.journals || []);
      studentsCtrl.hardSetData(backupData.students || []);
      if (backupData.ppct) {
        ppctCtrl.hardSetData(backupData.ppct);
      }
      if (backupData.department) {
        departmentCtrl.hardSetData(backupData.department);
      }

      if (backupData.darkMode !== undefined && backupData.darkMode !== darkMode) {
        toggleDarkMode();
      }

      setPreviewResult(null);
      refreshSnapshotInfo();

      showToast(
        '✓ Khôi phục dữ liệu thành công! Đã nạp lại toàn bộ thành viên, phân công, công việc và TKB.',
      );
    } else {
      setPreviewResult(null);
      showAlert(
        'Lỗi khôi phục',
        'Có lỗi xảy ra trong quá trình ghi dữ liệu (có thể do LocalStorage bị đầy). Dữ liệu đã được giữ nguyên trạng thái cũ.',
      );
    }
  };

  const handleRollback = () => {
    const info = StorageService.getSafetySnapshotInfo();
    if (!info) {
      showAlert('Thông báo', 'Chưa có bản Snapshot an toàn nào được lưu.');
      return;
    }

    const formattedTime = new Date(info.timestamp).toLocaleString('vi-VN');

    showConfirm(
      'Xác nhận hoàn tác',
      `Khôi phục dữ liệu về trạng thái trước đó (lưu lúc ${formattedTime})?\n\nDữ liệu sẽ gồm: ${info.counts.tasks} việc, ${info.counts.prompts} prompt, ${info.counts.students} học sinh, ${info.counts.journals} nhật ký, ${info.counts.docs} tài liệu, ${info.counts.ppct} PPCT, ${info.counts.department || 0} hồ sơ tổ.`,
      () => {
        const restored = StorageService.restoreSafetySnapshot();
        if (restored) {
          tasksCtrl.hardSetData(restored.tasks);
          promptsCtrl.hardSetData(restored.prompts);
          docsCtrl.hardSetData(restored.docs);
          journalCtrl.hardSetData(restored.journals);
          studentsCtrl.hardSetData(restored.students);
          if (restored.ppct) {
            ppctCtrl.hardSetData(restored.ppct);
          }
          if (restored.department) {
            departmentCtrl.hardSetData(restored.department);
          }
          if (restored.darkMode !== undefined && restored.darkMode !== darkMode) {
            toggleDarkMode();
          }
          showAlert('Thành công', 'Đã khôi phục thành công về bản Snapshot trước đó!');
        } else {
          showAlert('Lỗi', 'Không thể khôi phục từ snapshot.');
        }
      },
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-6">Cài đặt</h1>

      <div className={`${glassClass} p-5 lg:p-6 space-y-6`}>
        {/* Giao diện */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h3 className="font-bold text-slate-800 dark:text-white">Giao diện</h3>
            <p className="text-sm text-slate-500">Chuyển đổi Sáng / Tối</p>
          </div>
          <button
            onClick={toggleDarkMode}
            className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
          >
            {darkMode ? <Sun size={24} /> : <Moon size={24} />}
          </button>
        </div>

        {/* 1. Đồng bộ Firebase Cloud Firestore (Real-time) */}
        <div className="pb-6 border-b border-slate-200 dark:border-slate-700 space-y-4">
          <div>
            <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Flame className="text-amber-500" size={20} /> Firebase Cloud (Đồng bộ Realtime)
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Lưu trữ tự động trên Google Cloud Firestore, đồng bộ tức thì đa thiết bị.
            </p>
          </div>

          {firebaseAuth.isAuthenticated && firebaseAuth.user ? (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {firebaseAuth.user.photoURL ? (
                    <img
                      src={firebaseAuth.user.photoURL}
                      alt={firebaseAuth.user.displayName || ''}
                      className="w-11 h-11 rounded-full border-2 border-amber-300 dark:border-amber-700 shadow-sm"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-amber-600 text-white font-bold flex items-center justify-center text-lg shadow-sm">
                      {(firebaseAuth.user.displayName || 'G').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                      {firebaseAuth.user.displayName}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{firebaseAuth.user.email}</p>
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 font-medium">
                      {firebaseAuth.lastSyncedAt
                        ? `Đồng bộ lần cuối: ${new Date(firebaseAuth.lastSyncedAt).toLocaleString('vi-VN')}`
                        : 'Sẵn sàng đồng bộ đa thiết bị'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => firebaseAuth.syncNow()}
                    disabled={firebaseAuth.isSyncing}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white flex items-center justify-center gap-1.5 min-h-[38px] shadow-sm transition-all disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={firebaseAuth.isSyncing ? 'animate-spin' : ''} />
                    <span>{firebaseAuth.isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
                  </button>
                  <button
                    onClick={() => firebaseAuth.logout()}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors min-h-[38px]"
                    title="Đăng xuất khỏi Firebase Cloud"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              </div>

              {/* Secondary Actions: Manual Cloud Overrides (Leader only) */}
              {firebaseAuth.isLeader && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => firebaseAuth.forceUpload()}
                    disabled={firebaseAuth.isSyncing}
                    className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors border border-slate-200/60 dark:border-slate-700/60"
                    title="Đẩy đè toàn bộ dữ liệu máy hiện tại lên Cloud"
                  >
                    <CloudUpload size={14} className="text-amber-500" />
                    <span>Tải lên Cloud (Upload)</span>
                  </button>
                  <button
                    onClick={() => firebaseAuth.forceDownload()}
                    disabled={firebaseAuth.isSyncing}
                    className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors border border-slate-200/60 dark:border-slate-700/60"
                    title="Nạp đè toàn bộ dữ liệu từ Cloud về máy hiện tại"
                  >
                    <CloudDownload size={14} className="text-emerald-500" />
                    <span>Tải về Máy (Download)</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Đăng nhập tài khoản để đồng bộ Realtime
                </p>
                <p className="text-[11px] text-slate-500">
                  Tự động lưu và đồng bộ tức thì giữa máy tính ở trường và thiết bị ở nhà.
                </p>
              </div>
              <button
                onClick={openAuthModal}
                className="px-4 py-2.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white flex items-center justify-center gap-2 shadow-sm transition-all min-h-[40px]"
              >
                <LogIn size={16} />
                <span>Đăng nhập / Đăng ký</span>
              </button>
            </div>
          )}

          {/* Firebase SDK Config Inspector & Custom Setup (Leader only) */}
          {firebaseAuth.isLeader && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowFirebaseConfig((prev) => !prev)}
              className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              <span>⚙️ {showFirebaseConfig ? 'Ẩn cấu hình Firebase Project SDK' : 'Tùy chỉnh cấu hình Firebase Project SDK'}</span>
            </button>

            {showFirebaseConfig && (
              <div className="mt-3 p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Firebase Web App Configuration (JSON)
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      resetStoredFirebaseConfig();
                      showToast('✓ Đã khôi phục cấu hình Firebase mặc định!');
                    }}
                    className="text-[10px] text-slate-500 hover:text-red-500 underline"
                  >
                    Khôi phục mặc định
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Lấy tại: <strong>Firebase Console</strong> → <strong>Project Settings (⚙️)</strong> → Mục <strong>Your apps (Web)</strong> → Chọn <strong>Config</strong>.
                </p>
                <textarea
                  rows={8}
                  value={fbConfigInput}
                  onChange={(e) => setFbConfigInput(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  placeholder={`{\n  "apiKey": "AIzaSy...",\n  "authDomain": "...",\n  "projectId": "..."\n}`}
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const parsed = JSON.parse(fbConfigInput);
                        saveStoredFirebaseConfig(parsed);
                      } catch (err: unknown) {
                        const msg = err instanceof Error ? err.message : 'JSON không hợp lệ';
                        showToast(`❌ Lỗi định dạng JSON: ${msg}`);
                      }
                    }}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                  >
                    Lưu & Khởi động lại Firebase
                  </button>
                </div>
              </div>
            )}
          </div>
          )}
        </div>

        {/* 2. Trợ lý AI Chuyên Môn (Google Gemini API) */}
        <div className="pb-6 border-b border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <Sparkles className="text-amber-500" size={20} /> Trợ lý AI Chuyên Môn (Google Gemini)
              </h3>
              <p className="text-sm text-slate-500 mt-0.5">
                Tự động tạo khung Kế hoạch bài dạy (Giáo án 5512), hỗ trợ gợi ý sư phạm và kiểm tra chuyên đề.
              </p>
            </div>
            {geminiKeyInput && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 size={11} /> Đã kích hoạt
              </span>
            )}
          </div>

          <form onSubmit={handleSaveGeminiKey} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Gemini API Key
              </label>
              <div className="relative flex items-center">
                <input
                  type={showKeyText ? 'text' : 'password'}
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  placeholder="Dán mã API Key (AIzaSy...)"
                  className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl pl-3 pr-20 py-2.5 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowKeyText((prev) => !prev)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title={showKeyText ? 'Ẩn khóa' : 'Hiện khóa'}
                  >
                    {showKeyText ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-indigo-600 text-white hover:bg-slate-800 rounded-lg text-xs font-bold transition-colors shadow-sm"
                  >
                    Lưu
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Khóa được lưu cục bộ an toàn trong trình duyệt của bạn.</span>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-600 dark:text-amber-400 font-medium hover:underline flex items-center gap-1"
              >
                Lấy API Key miễn phí tại Google AI Studio <ExternalLink size={11} />
              </a>
            </div>
          </form>
        </div>

        {/* Quản lý Gmail Tổ viên (chỉ hiển thị cho Tổ trưởng) */}
        <MemberAccessManager />

        {/* 3. Sao lưu dữ liệu Cục bộ (Local JSON & Safety Snapshot) */}
        <div className="pb-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-800 dark:text-white mb-1">
            Sao lưu & Phục hồi Cục bộ (Local JSON)
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            Lưu trữ file backup offline đề phòng rủi ro mất dữ liệu trình duyệt.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleExport}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-medium transition-colors"
            >
              <Download size={20} /> Tải file Backup
            </button>
            {firebaseAuth.isLeader && (
              <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-white rounded-xl font-medium transition-colors cursor-pointer border border-slate-200 dark:border-slate-700">
                <Upload size={20} /> Phục hồi từ file
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileSelected}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Rollback Snapshot Section (Leader only) */}
          {firebaseAuth.isLeader && snapshotInfo && (
            <div className="mt-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <History className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                    Bản sao lưu an toàn tự động
                  </p>
                  <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                    Lưu lúc: {new Date(snapshotInfo.timestamp).toLocaleString('vi-VN')} ({snapshotInfo.counts.tasks} việc, {snapshotInfo.counts.prompts} prompt, {snapshotInfo.counts.students} HS, {snapshotInfo.counts.ppct || 0} PPCT, {snapshotInfo.counts.department || 0} hồ sơ tổ)
                  </p>
                </div>
              </div>
              <button
                onClick={handleRollback}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-1.5 min-h-[36px] transition-colors whitespace-nowrap"
              >
                <RotateCcw size={14} /> Hoàn tác bản này
              </button>
            </div>
          )}
        </div>

        {/* Thông tin phiên bản */}
        <div className="pt-6 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl text-white font-bold text-2xl shadow-lg mb-3">
            T
          </div>
          <p className="font-bold text-slate-800 dark:text-white">Teacher Hub Pro</p>
          <p className="text-xs text-slate-500 mt-1">Version 1.2.0 (Firebase Realtime & PWA Offline)</p>
        </div>
      </div>

      {/* Restore Preview & Confirmation Modal */}
      {previewResult && previewResult.data && (
        <div className="fixed inset-0 z-[250] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <FileCheck className="text-emerald-500" size={24} />
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                  Xem trước dữ liệu Khôi phục
                </h3>
              </div>
              <button
                onClick={() => setPreviewResult(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                <p>
                  <strong>Ngày xuất file:</strong>{' '}
                  {new Date(previewResult.data.exportedAt).toLocaleString('vi-VN')}
                </p>
                <p>
                  <strong>Phiên bản cấu trúc:</strong> Schema v{previewResult.data.schemaVersion} ({previewResult.data.version})
                </p>
              </div>

              {/* Bảng so sánh số lượng */}
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  So sánh số lượng bản ghi
                </p>
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden text-sm">
                  <table className="w-full text-left">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold">
                      <tr>
                        <th className="p-3">Danh mục</th>
                        <th className="p-3 text-center">Hiện tại</th>
                        <th className="p-3 text-center text-blue-600 dark:text-blue-400">File sao lưu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      <tr>
                        <td className="p-3 font-medium">Giáo viên trong tổ</td>
                        <td className="p-3 text-center text-slate-500">
                          {(() => {
                            const raw = localStorage.getItem('tocm_members');
                            return raw ? JSON.parse(raw).length : 0;
                          })()}
                        </td>
                        <td className="p-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {previewResult.summary.members ?? previewResult.data.data.members?.length ?? 0}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium">Phân công giảng dạy</td>
                        <td className="p-3 text-center text-slate-500">
                          {(() => {
                            const raw = localStorage.getItem('tocm_teaching_assignments');
                            return raw ? JSON.parse(raw).length : 0;
                          })()}
                        </td>
                        <td className="p-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {previewResult.summary.assignments ?? previewResult.data.data.assignments?.length ?? 0}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium">Công việc của tổ</td>
                        <td className="p-3 text-center text-slate-500">
                          {(() => {
                            const raw = localStorage.getItem('tocm_department_tasks');
                            return raw ? JSON.parse(raw).length : 0;
                          })()}
                        </td>
                        <td className="p-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {previewResult.summary.departmentTasks ?? previewResult.data.data.departmentTasks?.length ?? 0}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium">Tiết Thời khóa biểu</td>
                        <td className="p-3 text-center text-slate-500">
                          {(() => {
                            const raw = localStorage.getItem('tocm_timetable_slots');
                            return raw ? JSON.parse(raw).length : 0;
                          })()}
                        </td>
                        <td className="p-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {previewResult.summary.timetable ?? previewResult.data.data.timetable?.length ?? 0}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium">Thông báo</td>
                        <td className="p-3 text-center text-slate-500">
                          {(() => {
                            const raw = localStorage.getItem('tocm_announcements');
                            return raw ? JSON.parse(raw).length : 0;
                          })()}
                        </td>
                        <td className="p-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {previewResult.summary.announcements ?? previewResult.data.data.announcements?.length ?? 0}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium">Kế hoạch GD / PPCT</td>
                        <td className="p-3 text-center text-slate-500">{ppctCtrl.data.length}</td>
                        <td className="p-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {previewResult.summary.ppct}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium">Tài liệu & Hồ sơ sổ sách</td>
                        <td className="p-3 text-center text-slate-500">{docsCtrl.data.length}</td>
                        <td className="p-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {previewResult.summary.docs}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cảnh báo ghi đè */}
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
                <AlertTriangle className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" size={20} />
                <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                  <strong>Cảnh báo:</strong> Quá trình khôi phục sẽ nạp lại toàn bộ dữ liệu từ file sao lưu. Bản Snapshot an toàn sẽ tự động được lưu để hoàn tác nếu cần.
                </p>
              </div>
            </div>

            <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end gap-3">
              <button
                onClick={() => setPreviewResult(null)}
                className={btnSecondary}
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmRestore}
                className={btnPrimary}
              >
                <Upload size={18} /> Xác nhận Khôi phục
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[300] bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-200 border border-emerald-400/40 backdrop-blur-md">
          <CheckCircle2 size={20} className="flex-shrink-0 text-white" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
