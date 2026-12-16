export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface BaseRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
}

// ---------------------------------------------------------------------------
// TỔ CHUYÊN MÔN 360 - CORE DOMAIN MODELS
// ---------------------------------------------------------------------------

export type Role = 'to_truong' | 'to_pho' | 'giao_vien';

export interface Member extends BaseRecord {
  name: string;
  email: string;
  role: Role;
  subject: string;
  phone: string;
  username?: string; // Tên đăng nhập vào tổ
  password?: string; // Mật khẩu đăng nhập
  campus?: string; // Điểm trường công tác
  canApproveDocuments: boolean; // Quyền duyệt tài liệu/hồ sơ nộp
  isActive: boolean; // Trạng thái hoạt động (false: đã chuyển trường / nghỉ)
  joinedDate: string; // Ngày vào tổ (YYYY-MM-DD)
  avatar?: string;
}

export interface TeachingAssignment extends BaseRecord {
  teacherId: string;
  teacherName: string;
  subject: string;
  classes: string; // Khối / lớp phụ trách (e.g. "10A1, 10A2, 11A1")
  periodsPerWeek: number; // Tiết/tuần (TKB)
  reducedPeriods: number; // Tiết giảm/tuần (chủ nhiệm, kiêm nhiệm...)
  substitutePeriods: number; // Dạy thay/bù
  concurrentDuties: string; // Kiêm nhiệm (Tổ trưởng, Chủ nhiệm, Phụ trách phòng máy...)
  totalConvertedPeriods: number; // Tiết quy đổi tổng
  notes?: string;
}

export type TimetableSession = 'morning' | 'afternoon';
export type DayOfWeek = 2 | 3 | 4 | 5 | 6 | 7;
export type PeriodIndex = 1 | 2 | 3 | 4 | 5;

export interface TimetableSlot extends BaseRecord {
  dayOfWeek: DayOfWeek; // 2..7 (Thứ 2 đến Thứ 7)
  session: TimetableSession; // 'morning' | 'afternoon'
  period: PeriodIndex; // 1..5
  teacherId: string;
  teacherName: string;
  subject: string;
  className: string;
  room?: string; // Phòng học / Phòng máy (PM1, PM2...)
  note?: string;
}

export type TaskPriority = 'Thấp' | 'Trung bình' | 'Cao' | 'Khẩn cấp';
export type TaskStatus = 'Chưa bắt đầu' | 'Đang thực hiện' | 'Chờ duyệt sản phẩm' | 'Hoàn thành';

export interface DepartmentTask extends BaseRecord {
  title: string; // Nội dung công việc
  leaderId: string; // ID Người chủ trì
  leaderName: string; // Tên Người chủ trì
  coordinators: string; // Người phối hợp (e.g. "Cả tổ / Thầy Nam, Cô Lan")
  assignedDate: string; // Ngày giao (YYYY-MM-DD)
  dueDate: string; // Hạn hoàn thành (YYYY-MM-DD)
  priority: TaskPriority; // 'Thấp' | 'Trung bình' | 'Cao' | 'Khẩn cấp'
  submissionRequirements: string; // Sản phẩm cần nộp
  attachments: string[]; // Danh sách tên file đính kèm
  status: TaskStatus; // 'Chưa bắt đầu' | 'Đang thực hiện' | 'Chờ duyệt sản phẩm' | 'Hoàn thành'
  submittedProductUrl?: string; // Link/File nộp sản phẩm
  submittedAt?: string;
  reviewNotes?: string;
}

export type AnnouncementType = 'Chuyên môn' | 'Họp tổ' | 'Khẩn cấp' | 'Hoạt động trường';

export interface Announcement extends BaseRecord {
  title: string;
  content: string;
  type: AnnouncementType;
  authorName: string;
  authorRole?: string;
  isPinned: boolean;
  readBy: string[]; // Danh sách ID hoặc tên giáo viên đã đọc
  attachments?: string[];
}

export interface DepartmentSettings {
  departmentName: string; // e.g. "Tổ Tin học"
  departmentCode: string; // e.g. "TIN"
  standardPeriodsPerWeek: number; // Tiết chuẩn/tuần (e.g. 19 tiết)
  currentSchoolYear: string; // e.g. "2026-2027"
  campuses: string[]; // e.g. ["Điểm trường chính", "Điểm trường A"]
  headTeacherId?: string;
  headTeacherName?: string;
}

// ---------------------------------------------------------------------------
// BASE & EXTENDED DATA TYPES FOR STORAGE & SYNC
// ---------------------------------------------------------------------------

export interface Task extends BaseRecord {
  title: string;
  dueDate: string;
  priority: Priority;
  completed: boolean;
}

export interface Prompt extends BaseRecord {
  title: string;
  content: string;
  description: string;
  category: string;
  tags: string;
  favorite: boolean;
}

export interface Student extends BaseRecord {
  name: string;
  className: string;
  gender: string;
  level: string;
  status: string;
  notes: string;
}

export interface JournalEntry extends BaseRecord {
  date: string;
  title: string;
  category: string;
  content: string;
  conclusion: string;
  notes: string;
}

export interface DocumentLink extends BaseRecord {
  title: string;
  url: string;
  category: string;
  description: string;
}

// PPCT (Phân phối chương trình) Types
export type GradeLevel = '10' | '11' | '12';
export type TrackType = 'GENERAL' | 'ICT' | 'CS';
export type LessonStatus = 'PENDING' | 'COMPLETED' | 'DELAYED' | 'MAKEUP';
export type LessonType = 'LESSON' | 'PRACTICE' | 'MIDTERM' | 'FINAL' | 'REVIEW' | 'PROJECT';

export interface LessonObjectives {
  know?: string[];
  understand?: string[];
  apply?: string[];
}

export interface PPCTLesson {
  id: string;
  order: number;
  week: number;
  semester: 1 | 2;
  topic: string;
  lessonName: string;
  periods: number;
  type: LessonType;
  status: LessonStatus;
  scheduledDate?: string;
  completedDate?: string;
  notes?: string;
  competencies?: string[];
  objectives?: LessonObjectives;
}

export interface PPCTPlan extends BaseRecord {
  title: string;
  grade: GradeLevel;
  track: TrackType;
  academicYear: string;
  assignedClasses: string;
  totalPeriods: number;
  totalWeeks: number;
  isDefault?: boolean;
  lessons: PPCTLesson[];
}

// Department Evaluation & Meeting Record Types
export type EvaluationRating = 'GIOI' | 'KHA' | 'DAT' | 'CHUA_DAT';
export type MeetingTopic = 'LESSON_STUDY' | 'EXAM_MATRIX' | 'SPECIALIZED_TOPIC' | 'GENERAL';

export interface LessonEvaluationRecord extends BaseRecord {
  recordType: 'EVALUATION';
  teacherName: string;
  observerName: string;
  className: string;
  lessonName: string;
  date: string;
  period: number;
  scorePlanning: number;
  scoreTeacherActivity: number;
  scoreStudentActivity: number;
  scoreEffectiveness: number;
  totalScore: number;
  rating: EvaluationRating;
  strengths: string;
  weaknesses: string;
  recommendations: string;
}

export interface DepartmentMeetingRecord extends BaseRecord {
  recordType: 'MEETING';
  title: string;
  date: string;
  time?: string;
  location?: string;
  chair: string;
  secretary: string;
  attendees: string;
  absent?: string;
  topic: MeetingTopic;
  content: string;
  resolutions: string;
  assignments?: string;
  nextMeetingDate?: string;
}

export interface TeacherAssignmentRecord extends BaseRecord {
  recordType: 'ASSIGNMENT';
  teacherName: string;
  email?: string;
  phone?: string;
  assignedClasses: string;
  periodsPerWeek: number;
  labSchedule: string;
  notes?: string;
}

export interface DepartmentEquipmentRecord extends BaseRecord {
  recordType: 'EQUIPMENT';
  name: string;
  quantity: string;
  condition: string;
  assignedGrades: string;
  notes?: string;
}

export type DepartmentRecord =
  | LessonEvaluationRecord
  | DepartmentMeetingRecord
  | TeacherAssignmentRecord
  | DepartmentEquipmentRecord;

// Firebase Auth & Cloud Firestore Sync Types
export type UserRole = 'leader' | 'member';

export interface AllowedUserRecord {
  email: string;
  role: UserRole;
  active: boolean;
  displayName?: string;
  addedBy?: string;
  createdAt: number;
  updatedAt: number;
}

export interface FirebaseUserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  role?: UserRole;
}

export interface SyncNotification {
  id: string;
  title: string;
  message: string;
  updater?: string;
  timestamp: number;
  read: boolean;
}

export interface FirebaseAuthSyncState {
  user: FirebaseUserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSyncing: boolean;
  isOnline: boolean;
  hasPendingOfflineSync: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  role: UserRole | null;
  isLeader: boolean;
  accessDeniedEmail: string | null;
  clearAccessDenied: () => void;
  notifications: SyncNotification[];
  markNotificationsRead: () => void;
  clearNotifications: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, name?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  syncNow: () => Promise<boolean>;
  forceUpload: () => Promise<boolean>;
  forceDownload: () => Promise<boolean>;
}

export interface PersonalLessonDraft {
  id: string;
  title: string;
  grade: string;
  periods: number;
  content: string;
  updatedAt: number;
}

export interface BackupPayload {
  tasks: Task[];
  prompts: Prompt[];
  docs: DocumentLink[];
  journals: JournalEntry[];
  students: Student[];
  ppct?: PPCTPlan[];
  department?: DepartmentRecord[];
  personalDrafts?: PersonalLessonDraft[];
  members?: Member[];
  assignments?: TeachingAssignment[];
  timetable?: TimetableSlot[];
  departmentTasks?: DepartmentTask[];
  announcements?: Announcement[];
  departmentSettings?: DepartmentSettings;
  curriculumPpct?: any[];
  lessonPlans?: any[];
  evaluations?: any[];
  kpiRecords?: any[];
  departmentDocuments?: any[];
  darkMode?: boolean;
}

export interface BackupData {
  app: 'TeacherHubPro' | 'ToChuyenMon360' | string;
  schemaVersion: number;
  exportedAt: string;
  version: string;
  data: BackupPayload;
}

export interface SafetySnapshot {
  timestamp: number;
  createdAt: string;
  note?: string;
  data: BackupPayload;
}

export interface SafetySnapshotInfo {
  timestamp: number;
  createdAt: string;
  note?: string;
  counts: {
    tasks: number;
    prompts: number;
    docs: number;
    journals: number;
    students: number;
    ppct?: number;
    department?: number;
    members?: number;
    assignments?: number;
    timetable?: number;
    departmentTasks?: number;
    announcements?: number;
  };
}

export interface BackupValidationResult {
  isValid: boolean;
  data?: BackupData;
  errors: string[];
  summary: {
    tasks: number;
    prompts: number;
    docs: number;
    journals: number;
    students: number;
    ppct: number;
    department: number;
    members?: number;
    assignments?: number;
    timetable?: number;
    departmentTasks?: number;
    announcements?: number;
  };
}

export interface StorageController<T extends BaseRecord> {
  data: T[];
  addItem: (item: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<BaseRecord>) => void;
  updateItem: (id: string, item: Partial<T>) => void;
  deleteItem: (id: string) => void;
  hardSetData: (items: T[]) => void;
  refresh: () => void;
}

export interface ModalConfig {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'alert' | 'confirm';
  onConfirm?: (() => void) | null;
}

export interface GlobalFocus {
  id: string;
  action?: 'view' | 'edit';
}

export interface AppContextType {
  currentUser: Member | null;
  isLeader: boolean;
  isDeputy: boolean;
  canManage: boolean;
  canApprove: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  globalFocus: GlobalFocus | null;
  setGlobalFocus: (focus: GlobalFocus | null) => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  membersCtrl?: StorageController<Member>;
  assignmentsCtrl?: StorageController<TeachingAssignment>;
  timetableCtrl?: StorageController<TimetableSlot>;
  departmentTasksCtrl?: StorageController<DepartmentTask>;
  announcementsCtrl?: StorageController<Announcement>;
  settings?: DepartmentSettings;
  updateSettings?: (settings: Partial<DepartmentSettings>) => void;
  tasksCtrl: StorageController<Task>;
  promptsCtrl: StorageController<Prompt>;
  docsCtrl: StorageController<DocumentLink>;
  journalCtrl: StorageController<JournalEntry>;
  studentsCtrl: StorageController<Student>;
  ppctCtrl: StorageController<PPCTPlan>;
  departmentCtrl: StorageController<DepartmentRecord>;
  firebaseAuth: FirebaseAuthSyncState;
  openAuthModal: () => void;
  showAlert: (title: string, message: string) => void;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  closeModal: () => void;
  glassClass: string;
  inputClass: string;
  btnPrimary: string;
  btnSecondary: string;
}
