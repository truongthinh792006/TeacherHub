import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  X,
  Copy,
  Download,
  KeyRound,
  FileText,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  BookOpen,
  Sliders,
  Edit2,
  Eye,
  Save,
  Trash2,
} from 'lucide-react';
import {
  getGeminiApiKey,
  setGeminiApiKey,
  generateLessonPlanWithAI,
  exportLessonPlanToWord,
} from '../../lib/gemini.service';
import { GradeLevel, PersonalLessonDraft } from '../../types';

const STORAGE_KEY_PERSONAL_DRAFTS = 'thp_personal_lesson_drafts';

interface AILessonPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultGrade?: GradeLevel;
  defaultTitle?: string;
  initialDraft?: PersonalLessonDraft | null;
}

export function AILessonPlanModal({
  isOpen,
  onClose,
  defaultGrade = '10',
  defaultTitle = '',
  initialDraft = null,
}: AILessonPlanModalProps) {
  const [grade, setGrade] = useState<string>(defaultGrade);
  const [lessonTitle, setLessonTitle] = useState<string>(defaultTitle);
  const [periods, setPeriods] = useState<number>(2);
  const [model, setModel] = useState<string>('gemini-2.5-flash');
  const [notes, setNotes] = useState<string>('');

  // API Key state
  const [apiKey, setApiKeyInput] = useState<string>('');
  const [isKeySaved, setIsKeySaved] = useState<boolean>(false);
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);

  // Generation state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedContent, setGeneratedContent] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<PersonalLessonDraft[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const savedKey = getGeminiApiKey();
      setApiKeyInput(savedKey);
      setIsKeySaved(Boolean(savedKey));
      if (!savedKey) {
        setShowKeyInput(true);
      }
      if (initialDraft) {
        setActiveDraftId(initialDraft.id);
        setLessonTitle(initialDraft.title);
        setGrade(initialDraft.grade);
        setPeriods(initialDraft.periods);
        setGeneratedContent(initialDraft.content);
        setIsEditing(true);
      } else {
        setActiveDraftId(null);
        setIsEditing(false);
        if (defaultTitle) {
          setLessonTitle(defaultTitle);
        }
        if (defaultGrade) {
          setGrade(defaultGrade);
        }
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY_PERSONAL_DRAFTS);
        const parsed = raw ? JSON.parse(raw) : [];
        setDrafts(Array.isArray(parsed) ? parsed : []);
      } catch {
        setDrafts([]);
      }
    }
  }, [isOpen, defaultGrade, defaultTitle, initialDraft]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSaveKey = () => {
    if (!apiKey.trim()) {
      setErrorMsg('Vui lòng nhập API Key hợp lệ.');
      return;
    }
    setGeminiApiKey(apiKey.trim());
    setIsKeySaved(true);
    setShowKeyInput(false);
    setErrorMsg(null);
    showToast('✓ Đã lưu Gemini API Key an toàn!');
  };

  const handleGenerate = async () => {
    const currentKey = apiKey.trim() || getGeminiApiKey();
    if (!currentKey) {
      setShowKeyInput(true);
      setErrorMsg('Vui lòng nhập và lưu Gemini API Key trước khi tạo giáo án.');
      return;
    }

    if (!lessonTitle.trim()) {
      setErrorMsg('Vui lòng nhập tên bài học cần soạn giáo án.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const result = await generateLessonPlanWithAI({
        grade,
        lessonTitle,
        periods,
        notes,
        model,
      });

      setGeneratedContent(result);
      showToast('✓ Đã tạo xong khung Kế hoạch bài dạy 5512!');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Có lỗi xảy ra khi kết nối tới Gemini API.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!generatedContent) return;
    navigator.clipboard.writeText(generatedContent);
    showToast('✓ Đã sao chép nội dung vào Clipboard!');
  };

  const handleExportWord = () => {
    if (!generatedContent) return;
    exportLessonPlanToWord(lessonTitle || 'GiaoAn_5512', grade, generatedContent);
    showToast('✓ Đã tải file Word (.doc) về máy tính!');
  };

  const persistDrafts = (next: PersonalLessonDraft[]) => {
    setDrafts(next);
    try {
      localStorage.setItem(STORAGE_KEY_PERSONAL_DRAFTS, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent('thp_storage_changed', { detail: { collection: 'personalDrafts' } }),
      );
    } catch (err) {
      console.error('Failed to save personal drafts:', err);
    }
  };

  const handleSavePersonalDraft = () => {
    if (!generatedContent.trim()) return;
    const now = Date.now();
    const title = lessonTitle.trim() || `Giáo án Khối ${grade}`;

    if (activeDraftId) {
      const next = drafts.map((d) =>
        d.id === activeDraftId
          ? { ...d, title, grade, periods, content: generatedContent, updatedAt: now }
          : d,
      );
      persistDrafts(next);
    } else {
      const newId = `draft-${now}`;
      const newDraft: PersonalLessonDraft = {
        id: newId,
        title,
        grade,
        periods,
        content: generatedContent,
        updatedAt: now,
      };
      setActiveDraftId(newId);
      persistDrafts([newDraft, ...drafts]);
    }
    showToast('✓ Đã lưu giáo án vào Kho cá nhân (đồng bộ theo Gmail của bạn)!');
  };

  const handleLoadDraft = (draft: PersonalLessonDraft) => {
    setActiveDraftId(draft.id);
    setLessonTitle(draft.title);
    setGrade(draft.grade);
    setPeriods(draft.periods);
    setGeneratedContent(draft.content);
    setIsEditing(true);
    showToast(`Đã mở bản nháp "${draft.title}"`);
  };

  const handleDeleteDraft = (id: string) => {
    const next = drafts.filter((d) => d.id !== id);
    if (activeDraftId === id) setActiveDraftId(null);
    persistDrafts(next);
  };

  const handleOpenGoogleDocs = () => {
    if (!generatedContent) return;
    navigator.clipboard.writeText(generatedContent);
    window.open('https://docs.new', '_blank', 'noopener,noreferrer');
    showToast('✓ Đã copy! Nhấn Ctrl+V trong tab Google Docs vừa mở để lưu vào Drive của bạn.');
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full p-5 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-2xl shadow-md">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Trợ lý AI Soạn Giáo Án 5512
                <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-extrabold px-2 py-0.5 rounded-full uppercase">
                  Gemini AI
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Tự động thiết kế mục tiêu, thiết bị dạy học và tiến trình 4 hoạt động theo chuẩn Công văn 5512/BGDĐT.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700">
          {/* API Key Banner / Settings Toggle */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/70 dark:border-slate-700/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <KeyRound size={14} className="text-amber-500" />
                <span>Google Gemini API Key</span>
                {isKeySaved && (
                  <span className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                    ✓ Đã cấu hình
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowKeyInput((prev) => !prev)}
                className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
              >
                {showKeyInput ? 'Ẩn ô nhập' : 'Thay đổi Key'}
              </button>
            </div>

            {showKeyInput && (
              <div className="space-y-2 pt-1">
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Dán mã API Key của bạn (AIzaSy...)"
                    className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleSaveKey}
                    className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors"
                  >
                    Lưu Key
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Khóa được lưu cục bộ trên máy bạn, an toàn và bảo mật.</span>
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-medium"
                  >
                    Lấy API Key miễn phí <ExternalLink size={11} />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Form Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            <div className="sm:col-span-3">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Khối lớp
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="10">Khối 10 (GDPT 2018)</option>
                <option value="11">Khối 11 (GDPT 2018)</option>
                <option value="12">Khối 12 (GDPT 2018)</option>
                <option value="6">Khối 6 (THCS)</option>
                <option value="7">Khối 7 (THCS)</option>
                <option value="8">Khối 8 (THCS)</option>
                <option value="9">Khối 9 (THCS)</option>
              </select>
            </div>

            <div className="sm:col-span-6">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tên bài học / Chủ đề *
              </label>
              <input
                type="text"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="VD: Bài 12: Kiểu dữ liệu xâu trong Python"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Thời lượng (Số tiết)
              </label>
              <select
                value={periods}
                onChange={(e) => setPeriods(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-800 dark:text-slate-200"
              >
                <option value={1}>1 Tiết (45 phút)</option>
                <option value={2}>2 Tiết (90 phút)</option>
                <option value={3}>3 Tiết</option>
                <option value={4}>4 Tiết</option>
              </select>
            </div>

            <div className="sm:col-span-8">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Yêu cầu trọng tâm / Ghi chú thêm (Không bắt buộc)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="VD: Tăng cường hoạt động thực hành trên máy tính, bài tập phân hóa..."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Mô hình AI
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-medium"
              >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (Nhanh & Chuẩn xác)</option>
                <option value="gemini-2.5-pro">Gemini 2.5 Pro (Chi tiết sâu)</option>
                <option value="gemini-2.0-flash">Gemini 2.0 Flash (Dự phòng)</option>
              </select>
            </div>
          </div>

          {/* Action Trigger Button */}
          <div className="pt-2">
            <button
              onClick={handleGenerate}
              disabled={isLoading}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:opacity-95 text-white rounded-2xl font-bold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <RefreshCw size={16} className="animate-spin text-amber-400" />
                  <span>AI đang phân tích chương trình GDPT 2018 & soạn giáo án 5512...</span>
                </>
              ) : (
                <>
                  <Sparkles size={16} className="text-amber-400" />
                  <span>Tạo khung Kế hoạch bài dạy (Chuẩn 5512) ngay</span>
                </>
              )}
            </button>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-2xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5 text-rose-600" />
              <div className="space-y-1">
                <p className="font-bold">Không thể tạo giáo án:</p>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Saved Personal Drafts Bar */}
          {drafts.length > 0 && (
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Bản nháp cá nhân đã lưu ({drafts.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {drafts.slice(0, 6).map((d) => (
                  <div
                    key={d.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] border ${
                      activeDraftId === d.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadDraft(d)}
                      className="font-semibold max-w-[180px] truncate hover:underline"
                      title="Mở để chỉnh sửa tiếp"
                    >
                      K{d.grade}: {d.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(d.id)}
                      className="opacity-70 hover:opacity-100 hover:text-rose-400"
                      title="Xóa bản nháp"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Generated Result View */}
          {generatedContent && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <FileText size={14} className="text-blue-500" />
                  <span>{isEditing ? 'Đang chỉnh sửa giáo án' : 'Kết quả Kế hoạch bài dạy'}</span>
                </h4>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsEditing((prev) => !prev)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors border ${
                      isEditing
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/50'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200/60 dark:border-slate-700/60'
                    }`}
                  >
                    {isEditing ? <Eye size={13} /> : <Edit2 size={13} />}
                    <span>{isEditing ? 'Xem trước' : 'Chỉnh sửa'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePersonalDraft}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Save size={13} />
                    <span>Lưu kho cá nhân</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenGoogleDocs}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                    title="Copy nội dung & mở Google Docs mới để lưu vào Drive của bạn"
                  >
                    <ExternalLink size={13} />
                    <span>Mở Google Docs</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-colors border border-slate-200/60 dark:border-slate-700/60"
                  >
                    <Copy size={13} className="text-emerald-500" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportWord}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow transition-colors"
                  >
                    <Download size={13} className="text-amber-400" />
                    <span>Word (.doc)</span>
                  </button>
                </div>
              </div>

              {isEditing ? (
                <textarea
                  rows={14}
                  value={generatedContent}
                  onChange={(e) => setGeneratedContent(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-indigo-300 dark:border-indigo-700 rounded-2xl p-4 text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-sans outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                />
              ) : (
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-sans max-h-96 overflow-y-auto whitespace-pre-wrap select-text shadow-inner">
                  {generatedContent}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="absolute bottom-4 left-6 right-6 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-2 text-xs font-semibold z-30 justify-center">
            <CheckCircle2 size={16} className="flex-shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
}
