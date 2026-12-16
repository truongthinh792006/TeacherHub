import {
  Announcement,
  BackupPayload,
  DepartmentRecord,
  DepartmentSettings,
  DepartmentTask,
  DocumentLink,
  JournalEntry,
  Member,
  PPCTPlan,
  Prompt,
  SafetySnapshot,
  SafetySnapshotInfo,
  Student,
  Task,
  TeachingAssignment,
  TimetableSlot,
} from '../types';

const SNAPSHOT_KEY = 'thp_safety_snapshot';

let isSilentRemoteWrite = false;
let watcherInstalled = false;

export const SHARED_COLLECTIONS = new Set([
  'docs',
  'ppct',
  'department',
  'tocm_members',
  'tocm_teaching_assignments',
  'tocm_department_tasks',
  'tocm_announcements',
  'tocm_timetable_slots',
  'tocm_department_settings',
  'tocm_curriculum_ppct',
  'tocm_lesson_plans_5512',
  'tocm_evaluations_5555',
  'tocm_kpi_records',
  'tocm_department_documents',
]);

export function isSharedCollection(collection?: string): boolean {
  if (!collection) return false;
  return SHARED_COLLECTIONS.has(collection);
}

export const StorageService = {
  installLocalStorageSyncWatcher: (): void => {
    if (watcherInstalled || typeof window === 'undefined') return;
    watcherInstalled = true;

    const originalSetItem = window.localStorage.setItem.bind(window.localStorage);
    window.localStorage.setItem = (key: string, value: string) => {
      const prevValue = window.localStorage.getItem(key);
      originalSetItem(key, value);
      if (isSilentRemoteWrite || prevValue === value) return;

      if (
        key.startsWith('tocm_') &&
        key !== 'tocm_current_user' &&
        key !== 'tocm_data_version'
      ) {
        window.dispatchEvent(
          new CustomEvent('thp_storage_changed', {
            detail: { collection: key, scope: 'shared' },
          }),
        );
      }
    };
  },
  getKey: (collection: string) => `thp_${collection}`,

  getAll: <T>(collection: string): T[] => {
    try {
      const raw = window.localStorage.getItem(StorageService.getKey(collection));
      const value: unknown = raw ? JSON.parse(raw) : null;
      return Array.isArray(value) ? (value as T[]) : [];
    } catch (error) {
      console.error(`[StorageService] Error reading collection "${collection}":`, error);
      return [];
    }
  },

  create: <T extends object>(
    collection: string,
    data: T,
  ): (T & { id: string; createdAt: number; updatedAt: number }) | null => {
    try {
      const now = Date.now();
      const existing = StorageService.getAll<T>(collection);
      const item = {
        ...data,
        id: (data as { id?: string }).id || crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
      window.localStorage.setItem(
        StorageService.getKey(collection),
        JSON.stringify([item, ...existing]),
      );
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('thp_storage_changed', { detail: { collection } }));
      }
      return item;
    } catch (error) {
      console.error(`[StorageService] Error creating item in "${collection}":`, error);
      return null;
    }
  },

  update: <T extends object>(collection: string, id: string, data: Partial<T>): boolean => {
    try {
      const existing = StorageService.getAll<T & { id: string }>(collection);
      const updated = existing.map((item) =>
        item.id === id ? { ...item, ...data, updatedAt: Date.now() } : item,
      );
      window.localStorage.setItem(
        StorageService.getKey(collection),
        JSON.stringify(updated),
      );
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('thp_storage_changed', { detail: { collection } }));
      }
      return true;
    } catch (error) {
      console.error(`[StorageService] Error updating item in "${collection}":`, error);
      return false;
    }
  },

  delete: <T extends { id: string }>(collection: string, id: string): boolean => {
    try {
      const existing = StorageService.getAll<T>(collection);
      const filtered = existing.filter((item) => item.id !== id);
      window.localStorage.setItem(
        StorageService.getKey(collection),
        JSON.stringify(filtered),
      );
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('thp_storage_changed', { detail: { collection } }));
      }
      return true;
    } catch (error) {
      console.error(`[StorageService] Error deleting item in "${collection}":`, error);
      return false;
    }
  },

  hardSet: <T>(collection: string, data: T[]): boolean => {
    try {
      const storageKey = StorageService.getKey(collection);
      const nextValue = JSON.stringify(data);
      const prevValue = window.localStorage.getItem(storageKey);
      window.localStorage.setItem(storageKey, nextValue);
      if (typeof window !== 'undefined' && prevValue !== nextValue) {
        window.dispatchEvent(new CustomEvent('thp_storage_changed', { detail: { collection } }));
      }
      return true;
    } catch (error) {
      console.error(`[StorageService] Error hardSet in "${collection}":`, error);
      return false;
    }
  },

  getCurrentBackupPayload: (): BackupPayload => {
    const tasks = StorageService.getAll<Task>('tasks');
    const prompts = StorageService.getAll<Prompt>('prompts');
    const docs = StorageService.getAll<DocumentLink>('docs');
    const journals = StorageService.getAll<JournalEntry>('journals');
    const students = StorageService.getAll<Student>('students');
    const ppct = StorageService.getAll<PPCTPlan>('ppct');
    const department = StorageService.getAll<DepartmentRecord>('department');

    // ToCM domain items
    const rawMembers = window.localStorage.getItem('tocm_members');
    const members: Member[] = rawMembers ? JSON.parse(rawMembers) : [];

    const rawAssignments = window.localStorage.getItem('tocm_teaching_assignments');
    const assignments: TeachingAssignment[] = rawAssignments ? JSON.parse(rawAssignments) : [];

    const rawTasks = window.localStorage.getItem('tocm_department_tasks');
    const departmentTasks: DepartmentTask[] = rawTasks ? JSON.parse(rawTasks) : [];

    const rawAnnouncements = window.localStorage.getItem('tocm_announcements');
    const announcements: Announcement[] = rawAnnouncements ? JSON.parse(rawAnnouncements) : [];

    const rawTimetable = window.localStorage.getItem('tocm_timetable_slots');
    const timetable: TimetableSlot[] = rawTimetable ? JSON.parse(rawTimetable) : [];

    const rawSettings = window.localStorage.getItem('tocm_department_settings');
    const departmentSettings: DepartmentSettings | undefined = rawSettings ? JSON.parse(rawSettings) : undefined;

    const rawCurriculum = window.localStorage.getItem('tocm_curriculum_ppct');
    const curriculumPpct = rawCurriculum ? JSON.parse(rawCurriculum) : undefined;

    const rawPlans = window.localStorage.getItem('tocm_lesson_plans_5512');
    const lessonPlans = rawPlans ? JSON.parse(rawPlans) : undefined;

    const rawEvals = window.localStorage.getItem('tocm_evaluations_5555');
    const evaluations = rawEvals ? JSON.parse(rawEvals) : undefined;

    const rawKpi = window.localStorage.getItem('tocm_kpi_records');
    const kpiRecords = rawKpi ? JSON.parse(rawKpi) : undefined;

    const rawDocs = window.localStorage.getItem('tocm_department_documents');
    const departmentDocuments = rawDocs ? JSON.parse(rawDocs) : undefined;

    const rawDrafts = window.localStorage.getItem('thp_personal_lesson_drafts');
    const personalDrafts = rawDrafts ? JSON.parse(rawDrafts) : undefined;

    const darkModeRaw = window.localStorage.getItem('thp_darkMode');
    const darkMode = darkModeRaw === 'true';

    return {
      tasks,
      prompts,
      docs,
      journals,
      students,
      ppct,
      department,
      members,
      assignments,
      departmentTasks,
      announcements,
      timetable,
      departmentSettings,
      curriculumPpct,
      lessonPlans,
      evaluations,
      kpiRecords,
      departmentDocuments,
      personalDrafts,
      darkMode,
    };
  },

  createSafetySnapshot: (note?: string): boolean => {
    try {
      const currentData = StorageService.getCurrentBackupPayload();
      const snapshot: SafetySnapshot = {
        timestamp: Date.now(),
        createdAt: new Date().toISOString(),
        note: note || 'Bản sao lưu an toàn tự động',
        data: currentData,
      };
      window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
      return true;
    } catch (error) {
      console.error('[StorageService] Error creating safety snapshot:', error);
      return false;
    }
  },

  hasSafetySnapshot: (): boolean => {
    try {
      const raw = window.localStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.timestamp && parsed.data);
    } catch {
      return false;
    }
  },

  getSafetySnapshotInfo: (): SafetySnapshotInfo | null => {
    try {
      const raw = window.localStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SafetySnapshot;
      if (!parsed || !parsed.data) return null;

      return {
        timestamp: parsed.timestamp,
        createdAt: parsed.createdAt,
        note: parsed.note,
        counts: {
          tasks: Array.isArray(parsed.data.tasks) ? parsed.data.tasks.length : 0,
          prompts: Array.isArray(parsed.data.prompts) ? parsed.data.prompts.length : 0,
          docs: Array.isArray(parsed.data.docs) ? parsed.data.docs.length : 0,
          journals: Array.isArray(parsed.data.journals) ? parsed.data.journals.length : 0,
          students: Array.isArray(parsed.data.students) ? parsed.data.students.length : 0,
          ppct: Array.isArray(parsed.data.ppct) ? parsed.data.ppct.length : 0,
          department: Array.isArray(parsed.data.department) ? parsed.data.department.length : 0,
          members: Array.isArray(parsed.data.members) ? parsed.data.members.length : 0,
          assignments: Array.isArray(parsed.data.assignments) ? parsed.data.assignments.length : 0,
          departmentTasks: Array.isArray(parsed.data.departmentTasks) ? parsed.data.departmentTasks.length : 0,
          announcements: Array.isArray(parsed.data.announcements) ? parsed.data.announcements.length : 0,
          timetable: Array.isArray(parsed.data.timetable) ? parsed.data.timetable.length : 0,
        },
      };
    } catch (error) {
      console.error('[StorageService] Error getting safety snapshot info:', error);
      return null;
    }
  },

  restoreSafetySnapshot: (): BackupPayload | null => {
    try {
      const raw = window.localStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SafetySnapshot;
      if (!parsed || !parsed.data) return null;

      const success = StorageService.atomicSetAll(parsed.data);
      return success ? parsed.data : null;
    } catch (error) {
      console.error('[StorageService] Error restoring safety snapshot:', error);
      return null;
    }
  },

  atomicSetAll: (payload: BackupPayload): boolean => {
    const previousState = StorageService.getCurrentBackupPayload();

    try {
      if (payload.tasks !== undefined) {
        window.localStorage.setItem(StorageService.getKey('tasks'), JSON.stringify(payload.tasks));
      }
      if (payload.prompts !== undefined) {
        window.localStorage.setItem(StorageService.getKey('prompts'), JSON.stringify(payload.prompts));
      }
      if (payload.docs !== undefined) {
        window.localStorage.setItem(StorageService.getKey('docs'), JSON.stringify(payload.docs));
      }
      if (payload.journals !== undefined) {
        window.localStorage.setItem(StorageService.getKey('journals'), JSON.stringify(payload.journals));
      }
      if (payload.students !== undefined) {
        window.localStorage.setItem(StorageService.getKey('students'), JSON.stringify(payload.students));
      }
      if (payload.ppct !== undefined) {
        window.localStorage.setItem(StorageService.getKey('ppct'), JSON.stringify(payload.ppct));
      }
      if (payload.department !== undefined) {
        window.localStorage.setItem(StorageService.getKey('department'), JSON.stringify(payload.department));
      }
      if (payload.members !== undefined) {
        window.localStorage.setItem('tocm_members', JSON.stringify(payload.members));
      }
      if (payload.assignments !== undefined) {
        window.localStorage.setItem('tocm_teaching_assignments', JSON.stringify(payload.assignments));
      }
      if (payload.departmentTasks !== undefined) {
        window.localStorage.setItem('tocm_department_tasks', JSON.stringify(payload.departmentTasks));
      }
      if (payload.announcements !== undefined) {
        window.localStorage.setItem('tocm_announcements', JSON.stringify(payload.announcements));
      }
      if (payload.timetable !== undefined) {
        window.localStorage.setItem('tocm_timetable_slots', JSON.stringify(payload.timetable));
      }
      if (payload.departmentSettings !== undefined) {
        window.localStorage.setItem('tocm_department_settings', JSON.stringify(payload.departmentSettings));
      }
      if (payload.curriculumPpct !== undefined) {
        window.localStorage.setItem('tocm_curriculum_ppct', JSON.stringify(payload.curriculumPpct));
      }
      if (payload.lessonPlans !== undefined) {
        window.localStorage.setItem('tocm_lesson_plans_5512', JSON.stringify(payload.lessonPlans));
      }
      if (payload.evaluations !== undefined) {
        window.localStorage.setItem('tocm_evaluations_5555', JSON.stringify(payload.evaluations));
      }
      if (payload.kpiRecords !== undefined) {
        window.localStorage.setItem('tocm_kpi_records', JSON.stringify(payload.kpiRecords));
      }
      if (payload.departmentDocuments !== undefined) {
        window.localStorage.setItem('tocm_department_documents', JSON.stringify(payload.departmentDocuments));
      }
      if (payload.personalDrafts !== undefined) {
        window.localStorage.setItem('thp_personal_lesson_drafts', JSON.stringify(payload.personalDrafts));
      }
      if (payload.darkMode !== undefined) {
        window.localStorage.setItem('thp_darkMode', String(payload.darkMode));
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('thp_storage_changed', { detail: { collection: 'all' } }));
        window.dispatchEvent(new CustomEvent('tocm_storage_changed', { detail: { collection: 'all' } }));
      }
      return true;
    } catch (error) {
      console.error('[StorageService] atomicSetAll failed, rolling back to previous state:', error);
      try {
        window.localStorage.setItem(StorageService.getKey('tasks'), JSON.stringify(previousState.tasks));
        window.localStorage.setItem(StorageService.getKey('prompts'), JSON.stringify(previousState.prompts));
        window.localStorage.setItem(StorageService.getKey('docs'), JSON.stringify(previousState.docs));
        window.localStorage.setItem(StorageService.getKey('journals'), JSON.stringify(previousState.journals));
        window.localStorage.setItem(StorageService.getKey('students'), JSON.stringify(previousState.students));
        if (previousState.ppct !== undefined) {
          window.localStorage.setItem(StorageService.getKey('ppct'), JSON.stringify(previousState.ppct));
        }
        if (previousState.department !== undefined) {
          window.localStorage.setItem(StorageService.getKey('department'), JSON.stringify(previousState.department));
        }
        if (previousState.members !== undefined) {
          window.localStorage.setItem('tocm_members', JSON.stringify(previousState.members));
        }
        if (previousState.assignments !== undefined) {
          window.localStorage.setItem('tocm_teaching_assignments', JSON.stringify(previousState.assignments));
        }
        if (previousState.departmentTasks !== undefined) {
          window.localStorage.setItem('tocm_department_tasks', JSON.stringify(previousState.departmentTasks));
        }
        if (previousState.announcements !== undefined) {
          window.localStorage.setItem('tocm_announcements', JSON.stringify(previousState.announcements));
        }
        if (previousState.timetable !== undefined) {
          window.localStorage.setItem('tocm_timetable_slots', JSON.stringify(previousState.timetable));
        }
        if (previousState.departmentSettings !== undefined) {
          window.localStorage.setItem('tocm_department_settings', JSON.stringify(previousState.departmentSettings));
        }
        if (previousState.curriculumPpct !== undefined) {
          window.localStorage.setItem('tocm_curriculum_ppct', JSON.stringify(previousState.curriculumPpct));
        }
        if (previousState.lessonPlans !== undefined) {
          window.localStorage.setItem('tocm_lesson_plans_5512', JSON.stringify(previousState.lessonPlans));
        }
        if (previousState.evaluations !== undefined) {
          window.localStorage.setItem('tocm_evaluations_5555', JSON.stringify(previousState.evaluations));
        }
        if (previousState.kpiRecords !== undefined) {
          window.localStorage.setItem('tocm_kpi_records', JSON.stringify(previousState.kpiRecords));
        }
        if (previousState.departmentDocuments !== undefined) {
          window.localStorage.setItem('tocm_department_documents', JSON.stringify(previousState.departmentDocuments));
        }
        if (previousState.darkMode !== undefined) {
          window.localStorage.setItem('thp_darkMode', String(previousState.darkMode));
        }
      } catch (rollbackError) {
        console.error('[StorageService] Rollback also failed:', rollbackError);
      }
      return false;
    }
  },

  getSharedPayload: (): Partial<BackupPayload> => {
    const full = StorageService.getCurrentBackupPayload();
    return {
      docs: full.docs,
      ppct: full.ppct,
      department: full.department,
      members: full.members,
      assignments: full.assignments,
      departmentTasks: full.departmentTasks,
      announcements: full.announcements,
      timetable: full.timetable,
      departmentSettings: full.departmentSettings,
      curriculumPpct: full.curriculumPpct,
      lessonPlans: full.lessonPlans,
      evaluations: full.evaluations,
      kpiRecords: full.kpiRecords,
      departmentDocuments: full.departmentDocuments,
    };
  },

  getPersonalPayload: (): Partial<BackupPayload> => {
    const full = StorageService.getCurrentBackupPayload();
    return {
      tasks: full.tasks,
      prompts: full.prompts,
      journals: full.journals,
      students: full.students,
      personalDrafts: full.personalDrafts,
      darkMode: full.darkMode,
    };
  },

  applyRemotePayload: (payload: Partial<BackupPayload>): boolean => {
    isSilentRemoteWrite = true;
    try {
      if (payload.tasks !== undefined) {
        window.localStorage.setItem(StorageService.getKey('tasks'), JSON.stringify(payload.tasks));
      }
      if (payload.prompts !== undefined) {
        window.localStorage.setItem(StorageService.getKey('prompts'), JSON.stringify(payload.prompts));
      }
      if (payload.docs !== undefined) {
        window.localStorage.setItem(StorageService.getKey('docs'), JSON.stringify(payload.docs));
      }
      if (payload.journals !== undefined) {
        window.localStorage.setItem(StorageService.getKey('journals'), JSON.stringify(payload.journals));
      }
      if (payload.students !== undefined) {
        window.localStorage.setItem(StorageService.getKey('students'), JSON.stringify(payload.students));
      }
      if (payload.ppct !== undefined) {
        window.localStorage.setItem(StorageService.getKey('ppct'), JSON.stringify(payload.ppct));
      }
      if (payload.department !== undefined) {
        window.localStorage.setItem(StorageService.getKey('department'), JSON.stringify(payload.department));
      }
      if (payload.members !== undefined) {
        window.localStorage.setItem('tocm_members', JSON.stringify(payload.members));
      }
      if (payload.assignments !== undefined) {
        window.localStorage.setItem('tocm_teaching_assignments', JSON.stringify(payload.assignments));
      }
      if (payload.departmentTasks !== undefined) {
        window.localStorage.setItem('tocm_department_tasks', JSON.stringify(payload.departmentTasks));
      }
      if (payload.announcements !== undefined) {
        window.localStorage.setItem('tocm_announcements', JSON.stringify(payload.announcements));
      }
      if (payload.timetable !== undefined) {
        window.localStorage.setItem('tocm_timetable_slots', JSON.stringify(payload.timetable));
      }
      if (payload.departmentSettings !== undefined) {
        window.localStorage.setItem('tocm_department_settings', JSON.stringify(payload.departmentSettings));
      }
      if (payload.curriculumPpct !== undefined) {
        window.localStorage.setItem('tocm_curriculum_ppct', JSON.stringify(payload.curriculumPpct));
      }
      if (payload.lessonPlans !== undefined) {
        window.localStorage.setItem('tocm_lesson_plans_5512', JSON.stringify(payload.lessonPlans));
      }
      if (payload.evaluations !== undefined) {
        window.localStorage.setItem('tocm_evaluations_5555', JSON.stringify(payload.evaluations));
      }
      if (payload.kpiRecords !== undefined) {
        window.localStorage.setItem('tocm_kpi_records', JSON.stringify(payload.kpiRecords));
      }
      if (payload.departmentDocuments !== undefined) {
        window.localStorage.setItem('tocm_department_documents', JSON.stringify(payload.departmentDocuments));
      }
      if (payload.personalDrafts !== undefined) {
        window.localStorage.setItem('thp_personal_lesson_drafts', JSON.stringify(payload.personalDrafts));
      }
      if (payload.darkMode !== undefined) {
        window.localStorage.setItem('thp_darkMode', String(payload.darkMode));
      }
      return true;
    } catch (error) {
      console.error('[StorageService] applyRemotePayload failed:', error);
      return false;
    } finally {
      isSilentRemoteWrite = false;
    }
  },
};
