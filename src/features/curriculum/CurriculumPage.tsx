import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  FileCheck,
  Award,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  Calendar,
  Layers,
  ChevronRight,
  X,
  Eye,
  Send,
  Sparkles,
  Download,
  Search,
} from 'lucide-react';
import { PPCTPlan, PPCTLesson, Member, GradeLevel, LessonEvaluationRecord, PersonalLessonDraft } from '../../types';
import { initialMembers } from '../../lib/mockData';
import { presetGrade10, presetGrade11ICT, presetGrade12 } from '../ppct/ppctPresets';
import { AILessonPlanModal } from './AILessonPlanModal';
import { exportLessonPlanToWord } from '../../lib/gemini.service';
import { useAppContext } from '../../app/AppContext';
import { useSaveOnChange } from '../../hooks/useStorageController';

const STORAGE_KEY_CURRICULUM_PPCT = 'tocm_curriculum_ppct';
const STORAGE_KEY_LESSON_PLANS = 'tocm_lesson_plans_5512';
const STORAGE_KEY_EVALUATIONS = 'tocm_evaluations_5555';
const STORAGE_KEY_PERSONAL_DRAFTS = 'thp_personal_lesson_drafts';

export interface LessonPlanSubmission {
  id: string;
  teacherId: string;
  teacherName: string;
  title: string;
  grade: GradeLevel;
  lessonNumber: string;
  submittedAt: string;
  docUrl: string;
  status: 'CHO_DUYET' | 'DA_DUYET' | 'YEU_CAU_SUA';
  reviewerName?: string;
  feedback?: string;
  reviewedAt?: string;
}

export function CurriculumPage({ initialTab = 'khgd' }: { initialTab?: 'khgd' | 'giao-an' | 'thao-giang' | 'kho-ca-nhan' }) {
  const { canManage, canApprove, currentUser, showAlert } = useAppContext();
  const [activeTab, setActiveTab] = useState<'khgd' | 'giao-an' | 'thao-giang' | 'kho-ca-nhan'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const membersList: Member[] = (() => {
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

  // ---------------------------------------------------------------------------
  // 1. STATE: KẾ HOẠCH GIÁO DỤC (PPCT)
  // ---------------------------------------------------------------------------
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>('10');
  const [selectedSemester, setSelectedSemester] = useState<1 | 2>(1);

  const [ppctPlans, setPpctPlans] = useState<PPCTPlan[]>(() => {
    const defaultPlans: PPCTPlan[] = [
      { ...presetGrade10, id: 'plan-10', createdAt: Date.now(), updatedAt: Date.now() },
      { ...presetGrade11ICT, id: 'plan-11', createdAt: Date.now() + 1, updatedAt: Date.now() + 1 },
      { ...presetGrade12, id: 'plan-12', createdAt: Date.now() + 2, updatedAt: Date.now() + 2 },
    ];
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CURRICULUM_PPCT);
      if (saved) {
        const parsed: PPCTPlan[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const has11 = parsed.some((p) => p.grade === '11');
          return has11 ? parsed : [...parsed, defaultPlans[1]];
        }
      }
    } catch (e) {
      console.error(e);
    }
    return defaultPlans;
  });

  // ---------------------------------------------------------------------------
  // 2. STATE: KẾ HOẠCH BÀI DẠY (GIÁO ÁN 5512)
  // ---------------------------------------------------------------------------
  const [submissions, setSubmissions] = useState<LessonPlanSubmission[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LESSON_PLANS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'sub-1',
        teacherId: 'mem-1',
        teacherName: 'Bùi Thị Yến Nhi',
        title: 'Chủ đề 3: Cấu trúc rẽ nhánh (if-else) trong Python',
        grade: '10',
        lessonNumber: 'Tiết 11-12',
        submittedAt: '2026-09-12',
        docUrl: 'https://docs.google.com/document/d/example1',
        status: 'DA_DUYET',
        reviewerName: 'Bùi Thị Kiều Oanh',
        feedback: 'Kế hoạch bài dạy soạn theo 4 hoạt động 5512 rất chi tiết, có phiếu bài tập phân hóa.',
        reviewedAt: '2026-09-13',
      },
      {
        id: 'sub-2',
        teacherId: 'mem-3',
        teacherName: 'Đặng Thị Thúy Giang',
        title: 'Chủ đề 4: Mạng máy tính & Bảo mật thông tin',
        grade: '12',
        lessonNumber: 'Tiết 15-16',
        submittedAt: '2026-09-14',
        docUrl: 'https://docs.google.com/document/d/example2',
        status: 'CHO_DUYET',
      },
    ];
  });

  // ---------------------------------------------------------------------------
  // 3. STATE: THAO GIẢNG & ĐÁNH GIÁ TIẾT DẠY (5555)
  // ---------------------------------------------------------------------------
  const [evaluations, setEvaluations] = useState<LessonEvaluationRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_EVALUATIONS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'eval-1',
        recordType: 'EVALUATION',
        teacherName: 'Bùi Thị Kiều Oanh',
        observerName: 'Bùi Thị Yến Nhi',
        className: '11A1',
        lessonName: 'Bài 13: Cấu trúc lặp for trong Python',
        date: '2026-09-10',
        period: 2,
        scorePlanning: 4.5,
        scoreTeacherActivity: 4.5,
        scoreStudentActivity: 4.0,
        scoreEffectiveness: 4.0,
        totalScore: 17.0,
        rating: 'GIOI',
        strengths: 'Kế hoạch bài dạy chuẩn CV 5512, học sinh thực hành trên máy tích cực, báo cáo sản phẩm rõ ràng.',
        weaknesses: 'Cần bao quát thêm học sinh ở cuối phòng máy.',
        recommendations: 'Bổ sung thêm bài tập phân hóa cho học sinh khá giỏi.',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
  });

  // Save to LocalStorage only on user edits
  useSaveOnChange(STORAGE_KEY_CURRICULUM_PPCT, ppctPlans);
  useSaveOnChange(STORAGE_KEY_LESSON_PLANS, submissions);
  useSaveOnChange(STORAGE_KEY_EVALUATIONS, evaluations);

  // Modal State for PPCT Lesson Add/Edit
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonOrder, setLessonOrder] = useState(1);
  const [lessonWeek, setLessonWeek] = useState(1);
  const [lessonName, setLessonName] = useState('');
  const [lessonPeriods, setLessonPeriods] = useState(2);
  const [lessonType, setLessonType] = useState<PPCTLesson['type']>('LESSON');
  const [lessonTopic, setLessonTopic] = useState('');

  // Modal State for Submitting / Editing Lesson Plan
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [subFormTitle, setSubFormTitle] = useState('');
  const [subFormGrade, setSubFormGrade] = useState<GradeLevel>('10');
  const [subFormLessonNum, setSubFormLessonNum] = useState('');
  const [subFormDocUrl, setSubFormDocUrl] = useState('');

  // Modal State for Reviewing Lesson Plan
  const [reviewingSub, setReviewingSub] = useState<LessonPlanSubmission | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState('');

  // Modal State for Lesson Evaluation (5555)
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [editingEvalId, setEditingEvalId] = useState<string | null>(null);
  const [evalTeacherName, setEvalTeacherName] = useState(() => membersList[0]?.name || 'Bùi Thị Kiều Oanh');
  const [evalObserverName, setEvalObserverName] = useState(() => currentUser?.name || 'Bùi Thị Yến Nhi');
  const [evalClass, setEvalClass] = useState('11A1');
  const [evalLessonName, setEvalLessonName] = useState('');
  const [evalDate, setEvalDate] = useState(new Date().toISOString().split('T')[0]);
  const [evalPeriod, setEvalPeriod] = useState(2);
  const [evalScore1, setEvalScore1] = useState(4.5); // Kế hoạch & Tài liệu
  const [evalScore2, setEvalScore2] = useState(4.5); // Hoạt động giáo viên
  const [evalScore3, setEvalScore3] = useState(4.0); // Hoạt động học sinh
  const [evalScore4, setEvalScore4] = useState(4.0); // Hiệu quả bài dạy
  const [evalStrengths, setEvalStrengths] = useState('');
  const [evalWeaknesses, setEvalWeaknesses] = useState('');

  // AI Lesson Plan Modal State
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiModalGrade, setAiModalGrade] = useState<GradeLevel>('10');
  const [aiModalTitle, setAiModalTitle] = useState<string>('');
  const [aiModalDraft, setAiModalDraft] = useState<PersonalLessonDraft | null>(null);

  // Personal Drafts (Kho cá nhân theo Gmail)
  const [draftSearch, setDraftSearch] = useState('');
  const [draftGradeFilter, setDraftGradeFilter] = useState<'all' | GradeLevel>('all');
  const [personalDrafts, setPersonalDrafts] = useState<PersonalLessonDraft[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PERSONAL_DRAFTS);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const refreshDrafts = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_PERSONAL_DRAFTS);
        const parsed = raw ? JSON.parse(raw) : [];
        setPersonalDrafts(Array.isArray(parsed) ? parsed : []);
      } catch {
        setPersonalDrafts([]);
      }
    };
    refreshDrafts();
    window.addEventListener('thp_storage_changed', refreshDrafts);
    return () => window.removeEventListener('thp_storage_changed', refreshDrafts);
  }, [aiModalOpen]);

  const handleDeletePersonalDraft = (id: string) => {
    if (!window.confirm('Bạn có chắc muốn xoá giáo án này khỏi Kho cá nhân?')) return;
    const next = personalDrafts.filter((d) => d.id !== id);
    setPersonalDrafts(next);
    localStorage.setItem(STORAGE_KEY_PERSONAL_DRAFTS, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent('thp_storage_changed', { detail: { collection: 'personalDrafts' } }),
    );
  };

  const handleOpenDraftInGoogleDocs = (draft: PersonalLessonDraft) => {
    navigator.clipboard.writeText(draft.content);
    window.open('https://docs.new', '_blank', 'noopener,noreferrer');
    showAlert(
      'Đã sao chép giáo án',
      'Đã copy nội dung vào bộ nhớ tạm và mở Google Docs mới. Bạn chỉ cần nhấn Ctrl + V để lưu vào Google Drive cá nhân.',
    );
  };

  const handleSubmitFromDraft = (draft: PersonalLessonDraft) => {
    setEditingSubId(null);
    setSubFormTitle(draft.title);
    setSubFormGrade((['10', '11', '12'].includes(draft.grade) ? draft.grade : '10') as GradeLevel);
    setSubFormLessonNum(`${draft.periods} tiết`);
    setSubFormDocUrl('');
    setIsSubmitModalOpen(true);
  };

  // PPCT helpers
  const currentPlan =
    ppctPlans.find((p) => p.grade === selectedGrade) || ppctPlans[0] || presetGrade10;
  const filteredLessons = (currentPlan?.lessons || []).filter(
    (l) => l.semester === selectedSemester,
  );

  const openAddLessonModal = () => {
    const maxOrder = filteredLessons.reduce((m, l) => Math.max(m, l.order), 0);
    setEditingLessonId(null);
    setLessonOrder(maxOrder + 1);
    setLessonWeek(selectedSemester === 1 ? 1 : 19);
    setLessonName('');
    setLessonPeriods(2);
    setLessonType('LESSON');
    setLessonTopic('');
    setIsLessonModalOpen(true);
  };

  const openEditLessonModal = (lesson: PPCTLesson) => {
    setEditingLessonId(lesson.id);
    setLessonOrder(lesson.order);
    setLessonWeek(lesson.week);
    setLessonName(lesson.lessonName);
    setLessonPeriods(lesson.periods);
    setLessonType(lesson.type);
    setLessonTopic(lesson.topic || '');
    setIsLessonModalOpen(true);
  };

  const handleSaveLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonName.trim()) return;

    setPpctPlans((prev) =>
      prev.map((plan) => {
        if (plan.grade !== selectedGrade) return plan;
        const nextLessons: PPCTLesson[] = editingLessonId
          ? plan.lessons.map((l) =>
              l.id === editingLessonId
                ? {
                    ...l,
                    order: Number(lessonOrder),
                    week: Number(lessonWeek),
                    lessonName: lessonName.trim(),
                    periods: Number(lessonPeriods),
                    type: lessonType,
                    topic: lessonTopic.trim(),
                  }
                : l,
            )
          : [
              ...plan.lessons,
              {
                id: 'lesson-' + Date.now(),
                order: Number(lessonOrder),
                week: Number(lessonWeek),
                semester: selectedSemester,
                lessonName: lessonName.trim(),
                periods: Number(lessonPeriods),
                type: lessonType,
                topic: lessonTopic.trim(),
                competencies: ['NLa', 'NLc'],
                objectives: { know: [], understand: [], apply: [] },
                status: 'PENDING',
              },
            ];
        return {
          ...plan,
          lessons: nextLessons.sort((a, b) => a.order - b.order),
          updatedAt: Date.now(),
        };
      }),
    );
    setIsLessonModalOpen(false);
  };

  const handleDeleteLesson = (lessonId: string) => {
    if (!window.confirm('Bạn có chắc muốn xoá bài học này khỏi KHGD?')) return;
    setPpctPlans((prev) =>
      prev.map((plan) =>
        plan.grade === selectedGrade
          ? {
              ...plan,
              lessons: plan.lessons.filter((l) => l.id !== lessonId),
              updatedAt: Date.now(),
            }
          : plan,
      ),
    );
  };

  const openCreateSubModal = () => {
    setEditingSubId(null);
    setSubFormTitle('');
    setSubFormGrade('10');
    setSubFormLessonNum('');
    setSubFormDocUrl('');
    setIsSubmitModalOpen(true);
  };

  const openEditSubModal = (sub: LessonPlanSubmission) => {
    setEditingSubId(sub.id);
    setSubFormTitle(sub.title);
    setSubFormGrade(sub.grade);
    setSubFormLessonNum(sub.lessonNumber);
    setSubFormDocUrl(sub.docUrl);
    setIsSubmitModalOpen(true);
  };

  const handleAddSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subFormTitle.trim()) return;

    if (editingSubId) {
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === editingSubId
            ? {
                ...s,
                title: subFormTitle.trim(),
                grade: subFormGrade,
                lessonNumber: subFormLessonNum.trim() || 'Tiết 1',
                docUrl: subFormDocUrl.trim() || 'https://docs.google.com/',
                status: 'CHO_DUYET',
              }
            : s,
        ),
      );
    } else {
      const newSub: LessonPlanSubmission = {
        id: 'sub-' + Date.now(),
        teacherId: currentUser?.id || 'mem-1',
        teacherName: currentUser?.name || 'Giáo viên',
        title: subFormTitle.trim(),
        grade: subFormGrade,
        lessonNumber: subFormLessonNum.trim() || 'Tiết 1',
        submittedAt: new Date().toISOString().split('T')[0],
        docUrl: subFormDocUrl.trim() || 'https://docs.google.com/',
        status: 'CHO_DUYET',
      };
      setSubmissions((prev) => [newSub, ...prev]);
    }

    setIsSubmitModalOpen(false);
    setEditingSubId(null);
    setSubFormTitle('');
    setSubFormLessonNum('');
    setSubFormDocUrl('');
  };

  const handleDeleteSubmission = (id: string) => {
    if (!window.confirm('Bạn có chắc muốn xoá giáo án đã nộp này?')) return;
    setSubmissions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleReviewAction = (action: 'DA_DUYET' | 'YEU_CAU_SUA') => {
    if (!reviewingSub) return;
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === reviewingSub.id
          ? {
              ...s,
              status: action,
              reviewerName: currentUser?.name || 'Bùi Thị Yến Nhi',
              feedback: reviewFeedback.trim() || (action === 'DA_DUYET' ? 'Đã duyệt' : 'Yêu cầu bổ sung mục tiêu bài học'),
              reviewedAt: new Date().toISOString().split('T')[0],
            }
          : s,
      ),
    );
    setReviewingSub(null);
    setReviewFeedback('');
  };

  const openCreateEvalModal = () => {
    setEditingEvalId(null);
    setEvalTeacherName(membersList[0]?.name || 'Bùi Thị Kiều Oanh');
    setEvalObserverName(currentUser?.name || 'Bùi Thị Yến Nhi');
    setEvalClass('11A1');
    setEvalLessonName('');
    setEvalDate(new Date().toISOString().split('T')[0]);
    setEvalPeriod(2);
    setEvalScore1(4.5);
    setEvalScore2(4.5);
    setEvalScore3(4.0);
    setEvalScore4(4.0);
    setEvalStrengths('');
    setEvalWeaknesses('');
    setIsEvalModalOpen(true);
  };

  const openEditEvalModal = (item: LessonEvaluationRecord) => {
    setEditingEvalId(item.id);
    setEvalTeacherName(item.teacherName);
    setEvalObserverName(item.observerName);
    setEvalClass(item.className);
    setEvalLessonName(item.lessonName);
    setEvalDate(item.date);
    setEvalPeriod(item.period);
    setEvalScore1(item.scorePlanning);
    setEvalScore2(item.scoreTeacherActivity);
    setEvalScore3(item.scoreStudentActivity);
    setEvalScore4(item.scoreEffectiveness);
    setEvalStrengths(item.strengths);
    setEvalWeaknesses(item.weaknesses);
    setIsEvalModalOpen(true);
  };

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(evalScore1) + Number(evalScore2) + Number(evalScore3) + Number(evalScore4);
    let rating: 'GIOI' | 'KHA' | 'DAT' | 'CHUA_DAT' = 'DAT';
    if (total >= 16 && evalScore1 >= 3.5 && evalScore2 >= 3.5 && evalScore3 >= 3.5 && evalScore4 >= 3.5) {
      rating = 'GIOI';
    } else if (total >= 13) {
      rating = 'KHA';
    } else if (total >= 10) {
      rating = 'DAT';
    } else {
      rating = 'CHUA_DAT';
    }

    if (editingEvalId) {
      setEvaluations((prev) =>
        prev.map((ev) =>
          ev.id === editingEvalId
            ? {
                ...ev,
                teacherName: evalTeacherName,
                observerName: evalObserverName,
                className: evalClass,
                lessonName: evalLessonName || 'Tiết dạy chuyên đề',
                date: evalDate,
                period: Number(evalPeriod),
                scorePlanning: Number(evalScore1),
                scoreTeacherActivity: Number(evalScore2),
                scoreStudentActivity: Number(evalScore3),
                scoreEffectiveness: Number(evalScore4),
                totalScore: total,
                rating,
                strengths: evalStrengths,
                weaknesses: evalWeaknesses,
                updatedAt: Date.now(),
              }
            : ev,
        ),
      );
    } else {
      const newEval: LessonEvaluationRecord = {
        id: 'eval-' + Date.now(),
        recordType: 'EVALUATION',
        teacherName: evalTeacherName,
        observerName: evalObserverName,
        className: evalClass,
        lessonName: evalLessonName || 'Tiết dạy chuyên đề',
        date: evalDate,
        period: Number(evalPeriod),
        scorePlanning: Number(evalScore1),
        scoreTeacherActivity: Number(evalScore2),
        scoreStudentActivity: Number(evalScore3),
        scoreEffectiveness: Number(evalScore4),
        totalScore: total,
        rating,
        strengths: evalStrengths,
        weaknesses: evalWeaknesses,
        recommendations: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setEvaluations((prev) => [newEval, ...prev]);
    }

    setIsEvalModalOpen(false);
    setEditingEvalId(null);
    setEvalLessonName('');
    setEvalStrengths('');
    setEvalWeaknesses('');
  };

  const handleDeleteEvaluation = (id: string) => {
    if (!window.confirm('Bạn có chắc muốn xoá phiếu đánh giá này?')) return;
    setEvaluations((prev) => prev.filter((ev) => ev.id !== id));
  };

  return (
    <div className="space-y-5 font-sans pb-12">
      {/* Header with Title and Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Phân hệ Chuyên môn
        </h1>

        {/* Tab Navigation */}
        <div className="flex bg-slate-100 dark:bg-slate-800/70 p-1 rounded-xl gap-1">
          <button
            onClick={() => setActiveTab('khgd')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'khgd'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Kế hoạch GD (KHGD)
          </button>
          <button
            onClick={() => setActiveTab('giao-an')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'giao-an'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Giáo án 5512
          </button>
          <button
            onClick={() => setActiveTab('thao-giang')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'thao-giang'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Đánh giá tiết dạy (5555)
          </button>
          <button
            onClick={() => setActiveTab('kho-ca-nhan')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'kho-ca-nhan'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Kho cá nhân ({personalDrafts.length})
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* TAB 1: KẾ HOẠCH GIÁO DỤC (KHGD / PPCT) */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === 'khgd' && (
        <div className="space-y-4">
          {/* Sub-header Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Khối lớp:</span>
              {(['10', '11', '12'] as GradeLevel[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setSelectedGrade(g)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedGrade === g
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  Khối {g}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Học kỳ:</span>
              <button
                onClick={() => setSelectedSemester(1)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedSemester === 1
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Học kỳ 1 (Tuần 1-18)
              </button>
              <button
                onClick={() => setSelectedSemester(2)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedSemester === 2
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Học kỳ 2 (Tuần 19-35)
              </button>
              {canManage && (
                <button
                  onClick={openAddLessonModal}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1"
                >
                  <Plus size={14} />
                  <span>Thêm bài học</span>
                </button>
              )}
            </div>
          </div>

          {/* Table PPCT */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 text-center w-14">Tiết</th>
                    <th className="py-3 px-4 text-center w-16">Tuần</th>
                    <th className="py-3 px-4">Tên bài học / Chủ đề (GDPT 2018)</th>
                    <th className="py-3 px-4 text-center w-20">Số tiết</th>
                    <th className="py-3 px-4">Loại bài</th>
                    <th className="py-3 px-4">Yêu cầu cần đạt</th>
                    {canManage && <th className="py-3 px-4 text-center w-24">Thao tác</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLessons.map((lesson) => (
                    <tr key={lesson.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">
                        {lesson.order}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-500">
                        {lesson.week}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-100">
                        <div className="flex items-center justify-between gap-2">
                          <span>{lesson.lessonName}</span>
                          <button
                            onClick={() => {
                              setAiModalDraft(null);
                              setAiModalGrade(selectedGrade);
                              setAiModalTitle(lesson.lessonName);
                              setAiModalOpen(true);
                            }}
                            className="px-2 py-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg transition-colors flex items-center gap-1 text-[10px] font-bold border border-amber-200/70 dark:border-amber-700/50 flex-shrink-0"
                            title="Tạo khung giáo án 5512 bằng AI"
                          >
                            <Sparkles size={11} className="text-amber-500" />
                            <span>Soạn 5512</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-600">
                        {lesson.periods}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200/60">
                          {lesson.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {lesson.topic || 'Theo chuẩn kiến thức kỹ năng môn Tin học'}
                      </td>
                      {canManage && (
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => openEditLessonModal(lesson)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title="Sửa bài học"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteLesson(lesson.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title="Xoá bài học"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 2: KẾ HOẠCH BÀI DẠY (GIÁO ÁN 5512) */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === 'giao-an' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Quản lý nộp và phê duyệt Kế hoạch bài dạy theo Công văn 5512/BGDĐT.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setAiModalDraft(null);
                  setAiModalGrade('10');
                  setAiModalTitle('');
                  setAiModalOpen(true);
                }}
                className="px-3.5 py-2 bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-amber-500/15 hover:from-amber-500/25 hover:to-orange-500/25 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-600/50 rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
              >
                <Sparkles size={14} className="text-amber-500 animate-pulse" />
                <span>✨ Tạo khung giáo án bằng AI</span>
              </button>
              <button
                onClick={openCreateSubModal}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>Nộp Kế hoạch bài dạy</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-md text-[10px]">
                        Khối {sub.grade} • {sub.lessonNumber}
                      </span>
                      {sub.status === 'DA_DUYET' ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold rounded-full text-[10px] flex items-center gap-1">
                          <CheckCircle2 size={11} /> Đã duyệt
                        </span>
                      ) : sub.status === 'YEU_CAU_SUA' ? (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold rounded-full text-[10px] flex items-center gap-1">
                          <AlertCircle size={11} /> Yêu cầu sửa
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold rounded-full text-[10px] flex items-center gap-1">
                          <Clock size={11} /> Chờ duyệt
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      {sub.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Giáo viên nộp: <strong>{sub.teacherName}</strong> • Ngày nộp: {sub.submittedAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={sub.docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1"
                    >
                      <ExternalLink size={13} />
                      <span>Xem giáo án</span>
                    </a>
                    {sub.status === 'CHO_DUYET' && (
                      canApprove ? (
                        <button
                          onClick={() => {
                            setReviewingSub(sub);
                            setReviewFeedback('');
                          }}
                          className="px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg text-xs font-semibold"
                        >
                          Duyệt / Nhận xét
                        </button>
                      ) : (
                        <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium px-2.5 py-1 bg-amber-50 dark:bg-amber-950/40 rounded-lg border border-amber-200/50">
                          Chờ tổ trưởng duyệt
                        </span>
                      )
                    )}
                    {(canManage || sub.teacherId === currentUser?.id || sub.teacherName === currentUser?.name) && (
                      <>
                        <button
                          onClick={() => openEditSubModal(sub)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Sửa / Nộp lại giáo án"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteSubmission(sub.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Xoá giáo án"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {sub.feedback && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs space-y-1">
                    <p className="font-bold text-slate-700 dark:text-slate-300">
                      Nhận xét của {sub.reviewerName || 'Tổ trưởng'} ({sub.reviewedAt}):
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 italic">"{sub.feedback}"</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 3: THAO GIẢNG & ĐÁNH GIÁ TIẾT DẠY (5555) */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === 'thao-giang' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Phiếu đánh giá tiết dạy chuẩn 4 tiêu chí theo Công văn 5555/BGDĐT (Thang điểm 20).
            </p>
            {canApprove && (
              <button
                onClick={openCreateEvalModal}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>Tạo phiếu đánh giá mới</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3">
            {evaluations.map((evalItem) => (
              <div
                key={evalItem.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {evalItem.lessonName}
                      </span>
                      <span
                        className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                          evalItem.rating === 'GIOI'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        Xếp loại: {evalItem.rating === 'GIOI' ? 'GIỎI' : evalItem.rating} (
                        {evalItem.totalScore}/20 điểm)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 pt-1">
                      Giáo viên dạy: <strong>{evalItem.teacherName}</strong> • Người dự:{' '}
                      {evalItem.observerName} • Lớp {evalItem.className} • Ngày: {evalItem.date}
                    </p>
                  </div>
                  {canApprove && (
                    <div className="flex items-center gap-1 self-end sm:self-start">
                      <button
                        onClick={() => openEditEvalModal(evalItem)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        title="Sửa phiếu đánh giá"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteEvaluation(evalItem.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        title="Xoá phiếu đánh giá"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* 4 Criteria Scores */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-center">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                    <p className="text-[10px] text-slate-400">1. Kế hoạch bài dạy</p>
                    <p className="font-black text-slate-900 dark:text-white">{evalItem.scorePlanning}/5.0</p>
                  </div>
                  <div className="p-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                    <p className="text-[10px] text-slate-400">2. HĐ Giáo viên</p>
                    <p className="font-black text-slate-900 dark:text-white">
                      {evalItem.scoreTeacherActivity}/5.0
                    </p>
                  </div>
                  <div className="p-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                    <p className="text-[10px] text-slate-400">3. HĐ Học sinh</p>
                    <p className="font-black text-slate-900 dark:text-white">
                      {evalItem.scoreStudentActivity}/5.0
                    </p>
                  </div>
                  <div className="p-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                    <p className="text-[10px] text-slate-400">4. Hiệu quả tiết dạy</p>
                    <p className="font-black text-slate-900 dark:text-white">
                      {evalItem.scoreEffectiveness}/5.0
                    </p>
                  </div>
                </div>

                {evalItem.strengths && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <strong>Ưu điểm:</strong> {evalItem.strengths}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 4: KHO GIÁO ÁN CÁ NHÂN (ĐỒNG BỘ RIÊNG THEO GMAIL) */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === 'kho-ca-nhan' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={draftSearch}
                  onChange={(e) => setDraftSearch(e.target.value)}
                  placeholder="Tìm giáo án đã soạn..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <select
                value={draftGradeFilter}
                onChange={(e) => setDraftGradeFilter(e.target.value as 'all' | GradeLevel)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
              >
                <option value="all">Tất cả khối</option>
                <option value="10">Khối 10</option>
                <option value="11">Khối 11</option>
                <option value="12">Khối 12</option>
              </select>
            </div>

            <button
              onClick={() => {
                setAiModalDraft(null);
                setAiModalGrade('10');
                setAiModalTitle('');
                setAiModalOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Sparkles size={14} className="text-amber-300" />
              <span>Soạn giáo án AI mới</span>
            </button>
          </div>

          {(() => {
            const visibleDrafts = personalDrafts.filter((d) => {
              if (draftGradeFilter !== 'all' && d.grade !== draftGradeFilter) return false;
              if (draftSearch.trim() && !d.title.toLowerCase().includes(draftSearch.trim().toLowerCase())) {
                return false;
              }
              return true;
            });

            if (visibleDrafts.length === 0) {
              return (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2 shadow-sm">
                  <BookOpen size={32} className="mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Kho cá nhân chưa có giáo án nào.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Bấm "Soạn giáo án AI mới" rồi chọn "Lưu kho cá nhân" để lưu riêng theo Gmail của bạn.
                  </p>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 gap-3">
                {visibleDrafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-bold rounded-md text-[10px]">
                            Khối {draft.grade} • {draft.periods} tiết
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Cập nhật: {new Date(draft.updatedAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          {draft.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => {
                            setAiModalDraft(draft);
                            setAiModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                        >
                          <Edit2 size={13} />
                          <span>Mở / Sửa tiếp</span>
                        </button>
                        <button
                          onClick={() => handleOpenDraftInGoogleDocs(draft)}
                          className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-semibold flex items-center gap-1 border border-blue-200/60 dark:border-blue-800/50"
                          title="Copy & mở Google Docs mới"
                        >
                          <ExternalLink size={13} />
                          <span>Google Docs</span>
                        </button>
                        <button
                          onClick={() => exportLessonPlanToWord(draft.title, draft.grade, draft.content)}
                          className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1"
                          title="Tải file Word (.doc)"
                        >
                          <Download size={13} />
                          <span>Word</span>
                        </button>
                        <button
                          onClick={() => handleSubmitFromDraft(draft)}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                          title="Nộp giáo án này lên Tổ trưởng duyệt"
                        >
                          <Send size={13} />
                          <span>Nộp Tổ trưởng</span>
                        </button>
                        <button
                          onClick={() => handleDeletePersonalDraft(draft.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                          title="Xoá khỏi Kho cá nhân"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 whitespace-pre-line">
                      {draft.content}
                    </p>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* MODAL: NỘP GIÁO ÁN */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingSubId ? 'Chỉnh sửa Kế hoạch bài dạy' : 'Nộp Kế hoạch bài dạy (Giáo án 5512)'}
              </h3>
              <button onClick={() => setIsSubmitModalOpen(false)} className="p-1 text-slate-400 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSubmission} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1">Tên bài học / Chủ đề *</label>
                <input
                  type="text"
                  value={subFormTitle}
                  onChange={(e) => setSubFormTitle(e.target.value)}
                  placeholder="Chủ đề: Cấu trúc rẽ nhánh..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Khối lớp *</label>
                  <select
                    value={subFormGrade}
                    onChange={(e) => setSubFormGrade(e.target.value as GradeLevel)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  >
                    <option value="10">Khối 10</option>
                    <option value="11">Khối 11</option>
                    <option value="12">Khối 12</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tiết phân phối *</label>
                  <input
                    type="text"
                    value={subFormLessonNum}
                    onChange={(e) => setSubFormLessonNum(e.target.value)}
                    placeholder="Tiết 11-12"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Link Google Docs / Drive giáo án *</label>
                <input
                  type="url"
                  value={subFormDocUrl}
                  onChange={(e) => setSubFormDocUrl(e.target.value)}
                  placeholder="https://docs.google.com/document/..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-bold hover:bg-indigo-700 mt-2"
              >
                {editingSubId ? 'Lưu & Gửi duyệt lại' : 'Gửi nộp giáo án'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DUYỆT GIÁO ÁN */}
      {reviewingSub && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Duyệt Kế hoạch bài dạy</h3>
              <button onClick={() => setReviewingSub(null)} className="p-1 text-slate-400 rounded-full">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Bài học:</strong> {reviewingSub.title} ({reviewingSub.teacherName})
              </p>

              <div>
                <label className="block font-semibold mb-1">Nhận xét / Góp ý chuyên môn</label>
                <textarea
                  rows={3}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="Góp ý về tiến trình dạy học, câu hỏi định hướng..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleReviewAction('DA_DUYET')}
                  className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center justify-center gap-1"
                >
                  <CheckCircle2 size={14} /> Phê duyệt
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAction('YEU_CAU_SUA')}
                  className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold flex items-center justify-center gap-1"
                >
                  <AlertCircle size={14} /> Yêu cầu sửa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TẠO PHIẾU ĐÁNH GIÁ 5555 */}
      {isEvalModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingEvalId ? 'Sửa phiếu đánh giá (5555)' : 'Đánh giá tiết dạy (Công văn 5555/BGDĐT)'}
              </h3>
              <button onClick={() => setIsEvalModalOpen(false)} className="p-1 text-slate-400 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEvaluation} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Giáo viên dạy *</label>
                  <select
                    value={evalTeacherName}
                    onChange={(e) => setEvalTeacherName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  >
                    {membersList.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lớp *</label>
                  <input
                    type="text"
                    value={evalClass}
                    onChange={(e) => setEvalClass(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Tên bài học *</label>
                <input
                  type="text"
                  value={evalLessonName}
                  onChange={(e) => setEvalLessonName(e.target.value)}
                  placeholder="Bài 13: Cấu trúc lặp..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  required
                />
              </div>

              {/* 4 Criteria Scores */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-2">
                <p className="font-bold text-slate-900 dark:text-white">4 Tiêu chí chấm điểm (Tối đa 5.0đ mỗi tiêu chí):</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">1. Kế hoạch & Tài liệu (max 5)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="5"
                      value={evalScore1}
                      onChange={(e) => setEvalScore1(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-700 border rounded-lg px-2 py-1 text-center font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">2. Hoạt động GV (max 5)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="5"
                      value={evalScore2}
                      onChange={(e) => setEvalScore2(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-700 border rounded-lg px-2 py-1 text-center font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">3. Hoạt động HS (max 5)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="5"
                      value={evalScore3}
                      onChange={(e) => setEvalScore3(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-700 border rounded-lg px-2 py-1 text-center font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">4. Hiệu quả tiết dạy (max 5)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="5"
                      value={evalScore4}
                      onChange={(e) => setEvalScore4(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-700 border rounded-lg px-2 py-1 text-center font-bold"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-100">
                  <span>Tổng điểm:</span>
                  <span className="text-emerald-600 text-sm">
                    {Number(evalScore1) + Number(evalScore2) + Number(evalScore3) + Number(evalScore4)} / 20 điểm
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Ưu điểm nổi bật</label>
                <textarea
                  rows={2}
                  value={evalStrengths}
                  onChange={(e) => setEvalStrengths(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border rounded-xl px-3 py-2"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-bold hover:bg-indigo-700 mt-2"
              >
                Lưu phiếu đánh giá
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: THÊM / SỬA BÀI HỌC KHGD (PPCT) */}
      {isLessonModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingLessonId ? 'Chỉnh sửa bài học KHGD' : `Thêm bài học Khối ${selectedGrade} (HK${selectedSemester})`}
              </h3>
              <button onClick={() => setIsLessonModalOpen(false)} className="p-1 text-slate-400 rounded-full">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveLesson} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tiết *</label>
                  <input
                    type="number"
                    min={1}
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tuần *</label>
                  <input
                    type="number"
                    min={1}
                    max={35}
                    value={lessonWeek}
                    onChange={(e) => setLessonWeek(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số tiết *</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={lessonPeriods}
                    onChange={(e) => setLessonPeriods(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Tên bài học / Chủ đề *</label>
                <input
                  type="text"
                  value={lessonName}
                  onChange={(e) => setLessonName(e.target.value)}
                  placeholder="Bài 1: ..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Loại bài</label>
                <select
                  value={lessonType}
                  onChange={(e) => setLessonType(e.target.value as PPCTLesson['type'])}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                >
                  <option value="LESSON">Lý thuyết</option>
                  <option value="PRACTICE">Thực hành</option>
                  <option value="REVIEW">Ôn tập</option>
                  <option value="MIDTERM">Kiểm tra Giữa kỳ</option>
                  <option value="FINAL">Kiểm tra Cuối kỳ</option>
                  <option value="PROJECT">Dự án / Chuyên đề</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Yêu cầu cần đạt / Chủ đề</label>
                <input
                  type="text"
                  value={lessonTopic}
                  onChange={(e) => setLessonTopic(e.target.value)}
                  placeholder="Chủ đề / Ghi chú yêu cầu cần đạt..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold mt-2"
              >
                {editingLessonId ? 'Lưu thay đổi' : 'Thêm bài học'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* AI Lesson Plan Generator Modal */}
      <AILessonPlanModal
        isOpen={aiModalOpen}
        onClose={() => {
          setAiModalOpen(false);
          setAiModalDraft(null);
        }}
        defaultGrade={aiModalGrade}
        defaultTitle={aiModalTitle}
        initialDraft={aiModalDraft}
      />
    </div>
  );
}
