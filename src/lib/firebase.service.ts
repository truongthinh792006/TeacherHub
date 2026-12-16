import {
  auth,
  db,
  googleProvider,
  DEFAULT_LEADER_EMAILS,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  collection,
  serverTimestamp,
  User,
} from './firebase';
import { AllowedUserRecord, UserRole } from '../types';
import { StorageService } from './storage.service';

const CLOUD_SYNC_TIME_KEY = 'thp_firebase_last_synced';
const SHARED_SYNC_TIME_KEY = 'thp_firebase_shared_last_synced';

const SHARED_STORAGE_KEYS: Record<string, string> = {
  docs: 'thp_docs',
  ppct: 'thp_ppct',
  department: 'thp_department',
  members: 'tocm_members',
  assignments: 'tocm_teaching_assignments',
  departmentTasks: 'tocm_department_tasks',
  announcements: 'tocm_announcements',
  timetable: 'tocm_timetable_slots',
  departmentSettings: 'tocm_department_settings',
  curriculumPpct: 'tocm_curriculum_ppct',
  lessonPlans: 'tocm_lesson_plans_5512',
  evaluations: 'tocm_evaluations_5555',
  kpiRecords: 'tocm_kpi_records',
  departmentDocuments: 'tocm_department_documents',
};

const PERSONAL_STORAGE_KEYS: Record<string, string> = {
  tasks: 'thp_tasks',
  prompts: 'thp_prompts',
  journals: 'thp_journals',
  students: 'thp_students',
  personalDrafts: 'thp_personal_lesson_drafts',
  darkMode: 'thp_darkMode',
};

function pickChangedFields(
  payload: Record<string, unknown>,
  keyMap: Record<string, string>,
  changedCollections?: string[],
): Record<string, unknown> {
  if (!changedCollections || changedCollections.length === 0) {
    return payload;
  }
  const changedSet = new Set(changedCollections);
  const partial: Record<string, unknown> = {};
  for (const [field, storageKey] of Object.entries(keyMap)) {
    if ((changedSet.has(field) || changedSet.has(storageKey)) && payload[field] !== undefined) {
      partial[field] = payload[field];
    }
  }
  return Object.keys(partial).length > 0 ? partial : payload;
}

function hasSharedSliceChanged(sharedSlice: Record<string, unknown>): boolean {
  for (const [field, storageKey] of Object.entries(SHARED_STORAGE_KEYS)) {
    if (sharedSlice[field] === undefined) continue;
    const localRaw = window.localStorage.getItem(storageKey);
    if (localRaw !== JSON.stringify(sharedSlice[field])) {
      return true;
    }
  }
  return false;
}

/** Loại bỏ toàn bộ field có giá trị undefined để tránh lỗi invalid-argument của Firestore setDoc. */
function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// Unique session ID per browser tab session
const SESSION_ID: string = (() => {
  try {
    const existing = window.sessionStorage.getItem('thp_session_id');
    if (existing) return existing;
    const newId = 'sess_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
    window.sessionStorage.setItem('thp_session_id', newId);
    return newId;
  } catch {
    return 'sess_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
  }
})();

export const FirebaseService = {
  // Session Identification
  getSessionId: (): string => {
    return SESSION_ID;
  },

  // Authentication
  loginWithGoogle: async (): Promise<User | null> => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      return res.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
    }
  },

  loginWithEmail: async (email: string, pass: string): Promise<User> => {
    const res = await signInWithEmailAndPassword(auth, email.trim(), pass);
    return res.user;
  },

  registerWithEmail: async (
    email: string,
    pass: string,
    displayName?: string,
  ): Promise<User> => {
    const res = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    if (displayName && displayName.trim()) {
      await updateProfile(res.user, { displayName: displayName.trim() });
    }
    return res.user;
  },

  sendPasswordReset: async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email.trim());
  },

  logout: async (): Promise<void> => {
    await signOut(auth);
    window.localStorage.removeItem(CLOUD_SYNC_TIME_KEY);
    window.localStorage.removeItem(SHARED_SYNC_TIME_KEY);
  },

  // Sync Timestamp Helpers
  getLastSyncedAt: (): string | null => {
    return window.localStorage.getItem(CLOUD_SYNC_TIME_KEY);
  },

  setLastSyncedAt: (iso: string): void => {
    window.localStorage.setItem(CLOUD_SYNC_TIME_KEY, iso);
  },

  getSharedLastSyncedAt: (): string | null => {
    return window.localStorage.getItem(SHARED_SYNC_TIME_KEY);
  },

  setSharedLastSyncedAt: (iso: string): void => {
    window.localStorage.setItem(SHARED_SYNC_TIME_KEY, iso);
  },

  // Personal Firestore Sync (tasks, prompts, journals, students, personalDrafts, darkMode)
  uploadPersonalToCloud: async (user: User, changedCollections?: string[]): Promise<void> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const fullPersonal = stripUndefined(StorageService.getPersonalPayload()) as Record<string, unknown>;
    const personalPayload = pickChangedFields(fullPersonal, PERSONAL_STORAGE_KEYS, changedCollections);
    const docRef = doc(db, 'users', user.uid, 'data', 'main');
    const nowTime = Date.now();
    await setDoc(
      docRef,
      {
        app: 'TeacherHubPro',
        schemaVersion: 1,
        version: '1.2.0',
        scope: 'personal',
        exportedAt: new Date(nowTime).toISOString(),
        data: personalPayload,
        updatedAtClient: nowTime,
        updatedAtServer: serverTimestamp(),
        userEmail: user.email,
        userName: user.displayName,
        lastUpdatedBySession: SESSION_ID,
      },
      { merge: true },
    );

    FirebaseService.setLastSyncedAt(new Date(nowTime).toISOString());
  },

  downloadPersonalFromCloud: async (
    user: User,
    options: { createSnapshot?: boolean; snapshotReason?: string } = {},
  ): Promise<boolean> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const docRef = doc(db, 'users', user.uid, 'data', 'main');
    const snap = await getDoc(docRef);
    if (!snap.exists()) return false;

    const cloudData = snap.data();
    const raw = cloudData?.data;
    if (!raw || typeof raw !== 'object') return false;

    if (options.createSnapshot !== false) {
      const reason =
        options.snapshotReason ||
        `Snapshot tự động trước khi nạp dữ liệu cá nhân lúc ${new Date().toLocaleString('vi-VN')}`;
      StorageService.createSafetySnapshot(reason);
    }

    const personalSlice = {
      ...(Array.isArray(raw.tasks) ? { tasks: raw.tasks } : {}),
      ...(Array.isArray(raw.prompts) ? { prompts: raw.prompts } : {}),
      ...(Array.isArray(raw.journals) ? { journals: raw.journals } : {}),
      ...(Array.isArray(raw.students) ? { students: raw.students } : {}),
      ...(Array.isArray(raw.personalDrafts) ? { personalDrafts: raw.personalDrafts } : {}),
      ...(typeof raw.darkMode === 'boolean' ? { darkMode: raw.darkMode } : {}),
    };

    const success = StorageService.applyRemotePayload(personalSlice);
    if (!success) {
      throw new Error('Ghi dữ liệu cá nhân vào LocalStorage thất bại.');
    }

    const remoteTs = typeof cloudData?.updatedAtClient === 'number' ? cloudData.updatedAtClient : 0;
    const syncedTs = Math.max(Date.now(), remoteTs);
    FirebaseService.setLastSyncedAt(new Date(syncedTs).toISOString());
    return true;
  },

  // Shared Department Firestore Sync (department, ppct, docs, tocm_*)
  uploadSharedToCloud: async (user: User, changedCollections?: string[]): Promise<void> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const fullShared = stripUndefined(StorageService.getSharedPayload()) as Record<string, unknown>;
    const sharedPayload = pickChangedFields(fullShared, SHARED_STORAGE_KEYS, changedCollections);
    const docRef = doc(db, 'departments', 'main', 'data', 'shared');
    const nowTime = Date.now();
    await setDoc(
      docRef,
      {
        app: 'TeacherHubPro',
        schemaVersion: 1,
        version: '1.2.0',
        scope: 'shared',
        exportedAt: new Date(nowTime).toISOString(),
        data: sharedPayload,
        updatedAtClient: nowTime,
        updatedAtServer: serverTimestamp(),
        userEmail: user.email,
        userName: user.displayName,
        lastUpdatedBySession: SESSION_ID,
      },
      { merge: true },
    );

    const nowIso = new Date(nowTime).toISOString();
    FirebaseService.setSharedLastSyncedAt(nowIso);
    FirebaseService.setLastSyncedAt(nowIso);
  },

  downloadSharedFromCloud: async (
    user: User,
    options: { createSnapshot?: boolean; snapshotReason?: string; skipIfUnchanged?: boolean } = {},
  ): Promise<boolean> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const docRef = doc(db, 'departments', 'main', 'data', 'shared');
    const snap = await getDoc(docRef);
    if (!snap.exists()) return false;

    const cloudData = snap.data();
    const raw = cloudData?.data;
    if (!raw || typeof raw !== 'object') return false;

    const sharedSlice = {
      ...(Array.isArray(raw.docs) ? { docs: raw.docs } : {}),
      ...(Array.isArray(raw.ppct) ? { ppct: raw.ppct } : {}),
      ...(Array.isArray(raw.department) ? { department: raw.department } : {}),
      ...(Array.isArray(raw.members) ? { members: raw.members } : {}),
      ...(Array.isArray(raw.assignments) ? { assignments: raw.assignments } : {}),
      ...(Array.isArray(raw.departmentTasks) ? { departmentTasks: raw.departmentTasks } : {}),
      ...(Array.isArray(raw.announcements) ? { announcements: raw.announcements } : {}),
      ...(Array.isArray(raw.timetable) ? { timetable: raw.timetable } : {}),
      ...(raw.departmentSettings && typeof raw.departmentSettings === 'object'
        ? { departmentSettings: raw.departmentSettings }
        : {}),
      ...(Array.isArray(raw.curriculumPpct) ? { curriculumPpct: raw.curriculumPpct } : {}),
      ...(Array.isArray(raw.lessonPlans) ? { lessonPlans: raw.lessonPlans } : {}),
      ...(Array.isArray(raw.evaluations) ? { evaluations: raw.evaluations } : {}),
      ...(Array.isArray(raw.kpiRecords) ? { kpiRecords: raw.kpiRecords } : {}),
      ...(Array.isArray(raw.departmentDocuments) ? { departmentDocuments: raw.departmentDocuments } : {}),
    };

    const remoteTs = typeof cloudData?.updatedAtClient === 'number' ? cloudData.updatedAtClient : 0;
    const syncedTs = Math.max(Date.now(), remoteTs);
    const nowIso = new Date(syncedTs).toISOString();

    if (options.skipIfUnchanged && !hasSharedSliceChanged(sharedSlice)) {
      FirebaseService.setSharedLastSyncedAt(nowIso);
      FirebaseService.setLastSyncedAt(nowIso);
      return false;
    }

    if (options.createSnapshot !== false) {
      const reason =
        options.snapshotReason ||
        `Snapshot tự động trước khi cập nhật dữ liệu Tổ chuyên môn lúc ${new Date().toLocaleString('vi-VN')}`;
      StorageService.createSafetySnapshot(reason);
    }

    const success = StorageService.applyRemotePayload(sharedSlice);
    if (!success) {
      throw new Error('Ghi dữ liệu Tổ chuyên môn vào LocalStorage thất bại.');
    }

    FirebaseService.setSharedLastSyncedAt(nowIso);
    FirebaseService.setLastSyncedAt(nowIso);
    return true;
  },

  // Combined Full Upload / Download (Manual override buttons)
  uploadToCloud: async (user: User): Promise<void> => {
    await Promise.all([
      FirebaseService.uploadPersonalToCloud(user),
      FirebaseService.uploadSharedToCloud(user),
    ]);
  },

  downloadFromCloud: async (
    user: User,
    options: { createSnapshot?: boolean; snapshotReason?: string } = {},
  ): Promise<boolean> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const [personalOk, sharedOk] = await Promise.all([
      FirebaseService.downloadPersonalFromCloud(user, options),
      FirebaseService.downloadSharedFromCloud(user, { ...options, createSnapshot: false }),
    ]);

    if (!personalOk && !sharedOk) {
      throw new Error('Chưa có bản lưu nào trên Cloud Firestore.');
    }
    return true;
  },

  smartSync: async (
    user: User,
  ): Promise<{ action: 'UPLOADED' | 'DOWNLOADED' | 'EQUAL'; message: string }> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    let downloadedSomething = false;

    // 1. Sync Personal Workspace (users/{uid}/data/main)
    const personalRef = doc(db, 'users', user.uid, 'data', 'main');
    const personalSnap = await getDoc(personalRef);
    if (!personalSnap.exists()) {
      await FirebaseService.uploadPersonalToCloud(user);
    } else {
      const personalModified = personalSnap.data().updatedAtClient || 0;
      const lastPersonalIso = FirebaseService.getLastSyncedAt();
      const localPersonalTime = lastPersonalIso ? new Date(lastPersonalIso).getTime() : 0;
      if (personalModified > localPersonalTime + 3000) {
        await FirebaseService.downloadPersonalFromCloud(user);
        downloadedSomething = true;
      } else {
        await FirebaseService.uploadPersonalToCloud(user);
      }
    }

    // 2. Sync Shared Department Workspace (departments/main/data/shared)
    const sharedRef = doc(db, 'departments', 'main', 'data', 'shared');
    const sharedSnap = await getDoc(sharedRef);
    if (!sharedSnap.exists()) {
      await FirebaseService.uploadSharedToCloud(user);
    } else {
      const sharedModified = sharedSnap.data().updatedAtClient || 0;
      const lastSharedIso = FirebaseService.getSharedLastSyncedAt();
      const localSharedTime = lastSharedIso ? new Date(lastSharedIso).getTime() : 0;
      if (sharedModified > localSharedTime + 1000) {
        await FirebaseService.downloadSharedFromCloud(user, { createSnapshot: !downloadedSomething });
        downloadedSomething = true;
      }
    }

    if (downloadedSomething) {
      return {
        action: 'DOWNLOADED',
        message: 'Đã đồng bộ dữ liệu cá nhân và dữ liệu chung Tổ chuyên môn mới nhất!',
      };
    }

    return {
      action: 'UPLOADED',
      message: 'Đã sao lưu dữ liệu mới nhất lên Cloud Firestore!',
    };
  },

  // Whitelist & Role Access Control
  isDefaultLeader: (email?: string | null): boolean => {
    if (!email) return false;
    const normalized = email.trim().toLowerCase();
    return DEFAULT_LEADER_EMAILS.some((e) => e.trim().toLowerCase() === normalized);
  },

  checkUserAccess: async (
    user: User,
  ): Promise<{ allowed: boolean; role: UserRole | null }> => {
    if (!user.email) return { allowed: false, role: null };
    const email = user.email.trim().toLowerCase();

    if (FirebaseService.isDefaultLeader(email)) {
      // Best-effort sync default leader record to allowed_users so it appears in member list
      try {
        const ref = doc(db, 'allowed_users', email);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          const now = Date.now();
          await setDoc(ref, {
            email,
            role: 'leader',
            active: true,
            displayName: user.displayName || 'Tổ trưởng',
            addedBy: 'system',
            createdAt: now,
            updatedAt: now,
          });
        }
      } catch {
        // Ignore if Firestore rules block or offline; default leader always retains access
      }
      return { allowed: true, role: 'leader' };
    }

    const ref = doc(db, 'allowed_users', email);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { allowed: false, role: null };
    }

    const data = snap.data();
    if (data.active === false) {
      return { allowed: false, role: null };
    }

    return {
      allowed: true,
      role: data.role === 'leader' ? 'leader' : 'member',
    };
  },

  listAllowedUsers: async (): Promise<AllowedUserRecord[]> => {
    const snap = await getDocs(collection(db, 'allowed_users'));
    const list: AllowedUserRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const email = (typeof d.email === 'string' ? d.email : docSnap.id).trim().toLowerCase();
      list.push({
        email,
        role: d.role === 'leader' ? 'leader' : 'member',
        active: d.active !== false,
        displayName: typeof d.displayName === 'string' ? d.displayName : undefined,
        addedBy: typeof d.addedBy === 'string' ? d.addedBy : undefined,
        createdAt: typeof d.createdAt === 'number' ? d.createdAt : 0,
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
      });
    });
    return list.sort((a, b) => {
      if (a.role !== b.role) return a.role === 'leader' ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  },

  upsertAllowedUser: async (params: {
    email: string;
    role: UserRole;
    active: boolean;
    displayName?: string;
    addedBy?: string;
  }): Promise<void> => {
    const email = params.email.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new Error('Địa chỉ email không hợp lệ.');
    }

    const now = Date.now();
    const ref = doc(db, 'allowed_users', email);
    const existing = await getDoc(ref);

    await setDoc(
      ref,
      {
        email,
        role: FirebaseService.isDefaultLeader(email) ? 'leader' : params.role,
        active: FirebaseService.isDefaultLeader(email) ? true : params.active,
        ...(params.displayName !== undefined ? { displayName: params.displayName } : {}),
        ...(params.addedBy ? { addedBy: params.addedBy } : {}),
        createdAt: existing.exists() && typeof existing.data().createdAt === 'number'
          ? existing.data().createdAt
          : now,
        updatedAt: now,
      },
      { merge: true },
    );
  },

  removeAllowedUser: async (email: string): Promise<void> => {
    const normalized = email.trim().toLowerCase();
    if (FirebaseService.isDefaultLeader(normalized)) {
      throw new Error('Không thể xóa Gmail Tổ trưởng mặc định.');
    }
    await deleteDoc(doc(db, 'allowed_users', normalized));
  },
};
