import {
  auth,
  db,
  googleProvider,
  DEFAULT_LEADER_EMAILS,
  signInWithPopup,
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
import { AllowedUserRecord, BackupData, UserRole } from '../types';
import { StorageService } from './storage.service';
import { validateBackupData } from './backup.validator';

const CLOUD_SYNC_TIME_KEY = 'thp_firebase_last_synced';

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
  loginWithGoogle: async (): Promise<User> => {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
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
  },

  // Sync Timestamp Helpers
  getLastSyncedAt: (): string | null => {
    return window.localStorage.getItem(CLOUD_SYNC_TIME_KEY);
  },

  setLastSyncedAt: (iso: string): void => {
    window.localStorage.setItem(CLOUD_SYNC_TIME_KEY, iso);
  },

  // Firestore Sync Operations
  uploadToCloud: async (user: User): Promise<void> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const localPayload = StorageService.getCurrentBackupPayload();
    const backupData: BackupData = {
      app: 'TeacherHubPro',
      schemaVersion: 1,
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      data: localPayload,
    };

    const docRef = doc(db, 'users', user.uid, 'data', 'main');
    const nowTime = Date.now();
    await setDoc(docRef, {
      ...backupData,
      updatedAtClient: nowTime,
      updatedAtServer: serverTimestamp(),
      userEmail: user.email,
      userName: user.displayName,
      lastUpdatedBySession: SESSION_ID,
    });

    const nowIso = new Date(nowTime).toISOString();
    FirebaseService.setLastSyncedAt(nowIso);
  },

  downloadFromCloud: async (
    user: User,
    options: { createSnapshot?: boolean; snapshotReason?: string } = {},
  ): Promise<boolean> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const docRef = doc(db, 'users', user.uid, 'data', 'main');
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      throw new Error('Chưa có bản lưu nào trên Cloud Firestore của tài khoản này.');
    }

    const cloudData = snap.data();
    const validation = validateBackupData(cloudData);

    if (!validation.isValid || !validation.data) {
      throw new Error(
        `Dữ liệu trên Cloud Firestore không hợp lệ:\n• ${validation.errors.join('\n• ')}`,
      );
    }

    // 1. Create safety snapshot before overwriting (if requested or by default)
    if (options.createSnapshot !== false) {
      const reason =
        options.snapshotReason ||
        `Snapshot tự động trước khi nạp dữ liệu Firebase Cloud lúc ${new Date().toLocaleString('vi-VN')}`;
      StorageService.createSafetySnapshot(reason);
    }

    // 2. Overwrite atomically
    const success = StorageService.atomicSetAll(validation.data.data);
    if (!success) {
      throw new Error('Ghi dữ liệu vào LocalStorage thất bại (dung lượng trình duyệt có thể bị đầy).');
    }

    const nowIso = new Date().toISOString();
    FirebaseService.setLastSyncedAt(nowIso);
    return true;
  },

  smartSync: async (
    user: User,
  ): Promise<{ action: 'UPLOADED' | 'DOWNLOADED' | 'EQUAL'; message: string }> => {
    if (!user) throw new Error('Người dùng chưa đăng nhập.');

    const docRef = doc(db, 'users', user.uid, 'data', 'main');
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      // First time user: upload local database to cloud
      await FirebaseService.uploadToCloud(user);
      return {
        action: 'UPLOADED',
        message: 'Đã khởi tạo và tải toàn bộ dữ liệu máy bạn lên Cloud Firestore!',
      };
    }

    const cloudData = snap.data();
    const cloudModified = cloudData.updatedAtClient || 0;
    const lastSyncIso = FirebaseService.getLastSyncedAt();
    const localSyncTime = lastSyncIso ? new Date(lastSyncIso).getTime() : 0;

    // Check if cloud data is noticeably newer (more than 3 seconds diff)
    if (cloudModified > localSyncTime + 3000) {
      await FirebaseService.downloadFromCloud(user);
      return {
        action: 'DOWNLOADED',
        message: 'Đã tải dữ liệu mới nhất từ Cloud Firestore về máy của bạn!',
      };
    } else {
      // Local is equal or newer -> upload to Cloud
      await FirebaseService.uploadToCloud(user);
      return {
        action: 'UPLOADED',
        message: 'Đã sao lưu toàn bộ dữ liệu mới nhất lên Cloud Firestore!',
      };
    }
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
