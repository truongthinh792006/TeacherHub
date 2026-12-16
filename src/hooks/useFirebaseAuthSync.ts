import { useState, useEffect, useCallback, useRef } from 'react';
import {
  auth,
  db,
  doc,
  getRedirectResult,
  onAuthStateChanged,
  onSnapshot,
  User,
} from '../lib/firebase';
import {
  FirebaseAuthSyncState,
  FirebaseUserProfile,
  SyncNotification,
  UserRole,
} from '../types';
import { FirebaseService } from '../lib/firebase.service';
import { StorageService, isSharedCollection } from '../lib/storage.service';
import { formatFirebaseError } from '../lib/firebaseErrors';

interface UseFirebaseAuthSyncProps {
  onDataRestored?: () => void;
  showAlert?: (title: string, message: string) => void;
}

export function useFirebaseAuthSync({
  onDataRestored,
  showAlert,
}: UseFirebaseAuthSyncProps = {}): FirebaseAuthSyncState {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<FirebaseUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [hasPendingOfflineSync, setHasPendingOfflineSync] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    FirebaseService.getLastSyncedAt(),
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [accessDeniedEmail, setAccessDeniedEmail] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<SyncNotification[]>([]);

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const lastSyncedAtRef = useRef<string | null>(lastSyncedAt);
  useEffect(() => {
    lastSyncedAtRef.current = lastSyncedAt;
  }, [lastSyncedAt]);

  const isInitialPersonalSnapshotRef = useRef(true);
  const isInitialSharedSnapshotRef = useRef(true);
  const lastAppliedPersonalTsRef = useRef<number>(0);
  const lastAppliedSharedTsRef = useRef<number>(0);
  const isDownloadingSharedRef = useRef<boolean>(false);
  const pendingPersonalCollectionsRef = useRef<Set<string>>(new Set());
  const pendingSharedCollectionsRef = useRef<Set<string>>(new Set());

  const onDataRestoredRef = useRef(onDataRestored);
  useEffect(() => {
    onDataRestoredRef.current = onDataRestored;
  }, [onDataRestored]);

  const showAlertRef = useRef(showAlert);
  useEffect(() => {
    showAlertRef.current = showAlert;
  }, [showAlert]);

  useEffect(() => {
    StorageService.installLocalStorageSyncWatcher();
  }, []);

  const clearAccessDenied = useCallback(() => {
    setAccessDeniedEmail(null);
  }, []);

  // Map Firebase User to Serialized Profile
  const mapUserProfile = (
    u: User | null,
    userRole?: UserRole | null,
  ): FirebaseUserProfile | null => {
    if (!u) return null;
    return {
      uid: u.uid,
      email: u.email,
      displayName: u.displayName || u.email?.split('@')[0] || 'Giáo viên',
      photoURL: u.photoURL,
      ...(userRole ? { role: userRole } : {}),
    };
  };

  // Auth State Listener with Whitelist Enforcement
  useEffect(() => {
    let active = true;
    getRedirectResult(auth).catch((err) => {
      if (!active) return;
      const msg = formatFirebaseError(err);
      setSyncError(msg);
      if (showAlertRef.current) {
        showAlertRef.current('Lỗi đăng nhập Google', msg);
      }
    });
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        setCurrentUser(null);
        setUserProfile(null);
        setRole(null);
        setIsLoading(false);
        return;
      }

      try {
        const access = await FirebaseService.checkUserAccess(user);
        if (!active) return;

        if (!access.allowed || !access.role) {
          const denied = user.email || 'Tài khoản này';
          await FirebaseService.logout();
          if (!active) return;
          setCurrentUser(null);
          setUserProfile(null);
          setRole(null);
          setAccessDeniedEmail(denied);
          setIsLoading(false);
          return;
        }

        setAccessDeniedEmail(null);
        setRole(access.role);
        setCurrentUser(user);
        setUserProfile(mapUserProfile(user, access.role));
        setIsLoading(false);
      } catch (err) {
        console.error('[Access Check Error]', err);
        if (!active) return;
        setCurrentUser(null);
        setUserProfile(null);
        setRole(null);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Realtime Firestore Listeners (Personal + Shared Department) when logged in
  useEffect(() => {
    if (!currentUser) return;

    isInitialPersonalSnapshotRef.current = true;
    isInitialSharedSnapshotRef.current = true;
    const mySessionId = FirebaseService.getSessionId();

    const personalRef = doc(db, 'users', currentUser.uid, 'data', 'main');
    const unsubPersonal = onSnapshot(
      personalRef,
      (docSnap) => {
        if (docSnap.metadata.hasPendingWrites) return;
        isInitialPersonalSnapshotRef.current = false;
        if (!docSnap.exists()) return;

        const data = docSnap.data();
        if (data.lastUpdatedBySession && data.lastUpdatedBySession === mySessionId) {
          return;
        }

        const remoteTime = data.updatedAtClient || 0;
        if (remoteTime <= lastAppliedPersonalTsRef.current) return;

        const localSyncTime = lastSyncedAtRef.current
          ? new Date(lastSyncedAtRef.current).getTime()
          : 0;

        if (remoteTime > localSyncTime + 1000) {
          lastAppliedPersonalTsRef.current = remoteTime;
          FirebaseService.downloadPersonalFromCloud(currentUser, {
            createSnapshot: true,
            snapshotReason: `Snapshot tự động trước khi đồng bộ cá nhân từ thiết bị khác lúc ${new Date().toLocaleString('vi-VN')}`,
          })
            .then((ok) => {
              if (!ok) return;
              setLastSyncedAt(new Date(Math.max(Date.now(), remoteTime)).toISOString());
              if (onDataRestoredRef.current) onDataRestoredRef.current();
            })
            .catch((err) => console.error('[Personal Realtime Sync Error]', err));
        }
      },
      (error) => {
        console.warn('[Firestore personal onSnapshot error]', error);
      },
    );

    const sharedRef = doc(db, 'departments', 'main', 'data', 'shared');
    const unsubShared = onSnapshot(
      sharedRef,
      (docSnap) => {
        if (docSnap.metadata.hasPendingWrites) return;
        const isInitial = isInitialSharedSnapshotRef.current;
        isInitialSharedSnapshotRef.current = false;
        if (!docSnap.exists()) return;

        const data = docSnap.data();
        if (!isInitial && data.lastUpdatedBySession && data.lastUpdatedBySession === mySessionId) {
          return;
        }

        const remoteTime = data.updatedAtClient || 0;
        if (remoteTime <= lastAppliedSharedTsRef.current || isDownloadingSharedRef.current) {
          return;
        }

        const sharedIso = FirebaseService.getSharedLastSyncedAt();
        const localSharedTime = sharedIso ? new Date(sharedIso).getTime() : 0;

        if (remoteTime > localSharedTime + 1000) {
          isDownloadingSharedRef.current = true;
          lastAppliedSharedTsRef.current = remoteTime;
          const updater = data.userName || data.userEmail || 'thành viên khác';
          FirebaseService.downloadSharedFromCloud(currentUser, {
            createSnapshot: !isInitial,
            skipIfUnchanged: true,
            snapshotReason: `Snapshot tự động trước khi nhận cập nhật Tổ chuyên môn từ ${updater}`,
          })
            .then((ok) => {
              if (!ok) return;
              setLastSyncedAt(new Date(Math.max(Date.now(), remoteTime)).toISOString());
              if (onDataRestoredRef.current) onDataRestoredRef.current();
              if (!isInitial) {
                setNotifications((prev) => [
                  {
                    id: `sync-${remoteTime}-${Math.random().toString(36).slice(2, 6)}`,
                    title: 'Cập nhật Tổ chuyên môn',
                    message: `${updater} vừa cập nhật dữ liệu chung của Tổ.`,
                    updater,
                    timestamp: Date.now(),
                    read: false,
                  },
                  ...prev.slice(0, 19),
                ]);
              }
            })
            .catch((err) => console.error('[Shared Realtime Sync Error]', err))
            .finally(() => {
              isDownloadingSharedRef.current = false;
            });
        }
      },
      (error) => {
        console.warn('[Firestore shared onSnapshot error]', error);
      },
    );

    return () => {
      unsubPersonal();
      unsubShared();
    };
  }, [currentUser]);

  // Realtime Cloud Auto-upload on local mutations (debounced 2.5s, scoped to personal vs shared)
  useEffect(() => {
    if (!currentUser) return;

    let personalTimer: ReturnType<typeof setTimeout>;
    let sharedTimer: ReturnType<typeof setTimeout>;

    const flushPendingSync = async () => {
      const pendingShared = Array.from(pendingSharedCollectionsRef.current);
      const pendingPersonal = Array.from(pendingPersonalCollectionsRef.current);
      if (pendingShared.length === 0 && pendingPersonal.length === 0) return;

      setIsSyncing(true);
      try {
        if (pendingShared.length > 0) {
          pendingSharedCollectionsRef.current.clear();
          try {
            await FirebaseService.uploadSharedToCloud(currentUser, pendingShared);
          } catch (err) {
            pendingShared.forEach((c) => pendingSharedCollectionsRef.current.add(c));
            throw err;
          }
        }
        if (pendingPersonal.length > 0) {
          pendingPersonalCollectionsRef.current.clear();
          try {
            await FirebaseService.uploadPersonalToCloud(currentUser, pendingPersonal);
          } catch (err) {
            pendingPersonal.forEach((c) => pendingPersonalCollectionsRef.current.add(c));
            throw err;
          }
        }
        setLastSyncedAt(new Date().toISOString());
        setHasPendingOfflineSync(false);
      } catch (err) {
        setHasPendingOfflineSync(true);
        console.warn('[Offline Queue Flush Warning]', err);
      } finally {
        setIsSyncing(false);
      }
    };

    const handleOnline = () => {
      setIsOnline(true);
      void flushPendingSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleStorageChanged = (event: Event) => {
      const customEvent = event as CustomEvent<{ collection?: string; scope?: string }>;
      const collectionName = customEvent.detail?.collection;

      if (collectionName === 'all') {
        clearTimeout(personalTimer);
        clearTimeout(sharedTimer);
        pendingPersonalCollectionsRef.current.clear();
        pendingSharedCollectionsRef.current.clear();
        if (!navigator.onLine) {
          setIsOnline(false);
          setHasPendingOfflineSync(true);
          return;
        }
        sharedTimer = setTimeout(async () => {
          try {
            await FirebaseService.uploadToCloud(currentUser);
            setLastSyncedAt(new Date().toISOString());
            setHasPendingOfflineSync(false);
          } catch (err) {
            setHasPendingOfflineSync(true);
            console.warn('[Auto Cloud Sync Warning]', err);
          }
        }, 2500);
        return;
      }

      if (customEvent.detail?.scope === 'shared' || isSharedCollection(collectionName)) {
        if (collectionName) pendingSharedCollectionsRef.current.add(collectionName);
        if (!navigator.onLine) {
          setIsOnline(false);
          setHasPendingOfflineSync(true);
          return;
        }
        clearTimeout(sharedTimer);
        sharedTimer = setTimeout(async () => {
          const changed = Array.from(pendingSharedCollectionsRef.current);
          pendingSharedCollectionsRef.current.clear();
          try {
            await FirebaseService.uploadSharedToCloud(currentUser, changed);
            setLastSyncedAt(new Date().toISOString());
            setHasPendingOfflineSync(
              pendingSharedCollectionsRef.current.size > 0 ||
                pendingPersonalCollectionsRef.current.size > 0,
            );
          } catch (err) {
            changed.forEach((c) => pendingSharedCollectionsRef.current.add(c));
            setHasPendingOfflineSync(true);
            console.warn('[Auto Shared Sync Warning]', err);
          }
        }, 2500);
      } else {
        if (collectionName) pendingPersonalCollectionsRef.current.add(collectionName);
        if (!navigator.onLine) {
          setIsOnline(false);
          setHasPendingOfflineSync(true);
          return;
        }
        clearTimeout(personalTimer);
        personalTimer = setTimeout(async () => {
          const changed = Array.from(pendingPersonalCollectionsRef.current);
          pendingPersonalCollectionsRef.current.clear();
          try {
            await FirebaseService.uploadPersonalToCloud(currentUser, changed);
            setLastSyncedAt(new Date().toISOString());
            setHasPendingOfflineSync(
              pendingSharedCollectionsRef.current.size > 0 ||
                pendingPersonalCollectionsRef.current.size > 0,
            );
          } catch (err) {
            changed.forEach((c) => pendingPersonalCollectionsRef.current.add(c));
            setHasPendingOfflineSync(true);
            console.warn('[Auto Personal Sync Warning]', err);
          }
        }, 2500);
      }
    };

    window.addEventListener('thp_storage_changed', handleStorageChanged);
    return () => {
      clearTimeout(personalTimer);
      clearTimeout(sharedTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('thp_storage_changed', handleStorageChanged);
    };
  }, [currentUser]);

  const loginWithGoogle = useCallback(async () => {
    try {
      setIsSyncing(true);
      setSyncError(null);
      setAccessDeniedEmail(null);
      const user = await FirebaseService.loginWithGoogle();
      if (!user) return;
      const access = await FirebaseService.checkUserAccess(user);

      if (!access.allowed || !access.role) {
        const denied = user.email || 'Email này';
        await FirebaseService.logout();
        setCurrentUser(null);
        setUserProfile(null);
        setRole(null);
        setAccessDeniedEmail(denied);
        return;
      }

      setRole(access.role);
      setCurrentUser(user);
      setUserProfile(mapUserProfile(user, access.role));

      // Auto Smart Sync on login
      try {
        const result = await FirebaseService.smartSync(user);
        const nowIso = new Date().toISOString();
        setLastSyncedAt(nowIso);
        if (result.action === 'DOWNLOADED' && onDataRestored) {
          onDataRestored();
        }
        if (showAlert) {
          showAlert('Đăng nhập thành công', `Chào mừng ${user.displayName || user.email}! ${result.message}`);
        }
      } catch (syncErr: unknown) {
        const syncMsg = formatFirebaseError(syncErr);
        console.warn('[SmartSync on Login Warning]', syncErr);
        if (showAlert) {
          showAlert(
            'Đăng nhập Google thành công',
            `Chào mừng ${user.displayName || user.email}!\n\nLưu ý: Quá trình đồng bộ Firestore Database gặp cảnh báo (${syncMsg}).\nBạn đã đăng nhập thành công và có thể thử đồng bộ lại bất cứ lúc nào.`,
          );
        }
      }
    } catch (err: unknown) {
      const msg = formatFirebaseError(err, 'google');
      setSyncError(msg);
      if (showAlert) showAlert('Lỗi đăng nhập Google', msg);
      throw new Error(msg);
    } finally {
      setIsSyncing(false);
    }
  }, [onDataRestored, showAlert]);

  const loginWithEmail = useCallback(
    async (email: string, pass: string) => {
      try {
        setIsSyncing(true);
        setSyncError(null);
        setAccessDeniedEmail(null);
        const user = await FirebaseService.loginWithEmail(email, pass);
        const access = await FirebaseService.checkUserAccess(user);

        if (!access.allowed || !access.role) {
          const denied = user.email || email;
          await FirebaseService.logout();
          setCurrentUser(null);
          setUserProfile(null);
          setRole(null);
          setAccessDeniedEmail(denied);
          return;
        }

        setRole(access.role);
        setCurrentUser(user);
        setUserProfile(mapUserProfile(user, access.role));

        try {
          const result = await FirebaseService.smartSync(user);
          const nowIso = new Date().toISOString();
          setLastSyncedAt(nowIso);
          if (result.action === 'DOWNLOADED' && onDataRestored) {
            onDataRestored();
          }
          if (showAlert) {
            showAlert('Đăng nhập thành công', `Xin chào ${user.displayName || user.email}! ${result.message}`);
          }
        } catch (syncErr: unknown) {
          const syncMsg = formatFirebaseError(syncErr);
          console.warn('[SmartSync on Login Warning]', syncErr);
          if (showAlert) {
            showAlert(
              'Đăng nhập thành công',
              `Xin chào ${user.displayName || user.email}!\n\nLưu ý: Quá trình đồng bộ Firestore Database gặp cảnh báo (${syncMsg}). Bạn đã đăng nhập thành công và có thể thử đồng bộ lại.`,
            );
          }
        }
      } catch (err: unknown) {
        const msg = formatFirebaseError(err, 'email');
        setSyncError(msg);
        if (showAlert) showAlert('Lỗi đăng nhập', msg);
        throw new Error(msg);
      } finally {
        setIsSyncing(false);
      }
    },
    [onDataRestored, showAlert],
  );

  const registerWithEmail = useCallback(
    async (email: string, pass: string, name?: string) => {
      try {
        setIsSyncing(true);
        setSyncError(null);
        setAccessDeniedEmail(null);
        const user = await FirebaseService.registerWithEmail(email, pass, name);
        const access = await FirebaseService.checkUserAccess(user);

        if (!access.allowed || !access.role) {
          const denied = user.email || email;
          await FirebaseService.logout();
          setCurrentUser(null);
          setUserProfile(null);
          setRole(null);
          setAccessDeniedEmail(denied);
          return;
        }

        setRole(access.role);
        setCurrentUser(user);
        setUserProfile(mapUserProfile(user, access.role));

        // Initial upload of existing local data to new account
        try {
          await FirebaseService.uploadToCloud(user);
          const nowIso = new Date().toISOString();
          setLastSyncedAt(nowIso);

          if (showAlert) {
            showAlert(
              'Tạo tài khoản thành công',
              `Chào mừng ${name || user.email}! Toàn bộ dữ liệu của bạn đã được sao lưu an toàn lên Cloud Firestore.`,
            );
          }
        } catch (uploadErr: unknown) {
          const uploadMsg = formatFirebaseError(uploadErr);
          if (showAlert) {
            showAlert(
              'Tạo tài khoản thành công',
              `Chào mừng ${name || user.email}!\n\nLưu ý: Sao lưu Firestore ban đầu gặp cảnh báo (${uploadMsg}). Tài khoản Cloud của bạn đã được tạo thành công.`,
            );
          }
        }
      } catch (err: unknown) {
        const msg = formatFirebaseError(err, 'register');
        setSyncError(msg);
        if (showAlert) showAlert('Lỗi đăng ký', msg);
        throw new Error(msg);
      } finally {
        setIsSyncing(false);
      }
    },
    [showAlert],
  );

  const resetPassword = useCallback(
    async (email: string) => {
      try {
        await FirebaseService.sendPasswordReset(email);
        if (showAlert) {
          showAlert(
            'Đã gửi email khôi phục',
            `Vui lòng kiểm tra hòm thư ${email} để đặt lại mật khẩu của bạn.`,
          );
        }
      } catch (err: unknown) {
        const msg = formatFirebaseError(err);
        if (showAlert) showAlert('Lỗi khôi phục mật khẩu', msg);
        throw new Error(msg);
      }
    },
    [showAlert],
  );

  const logout = useCallback(async () => {
    try {
      await FirebaseService.logout();
      setCurrentUser(null);
      setUserProfile(null);
      setSyncError(null);
      if (showAlert) {
        showAlert('Đã đăng xuất', 'Đã đăng xuất tài khoản Firebase khỏi thiết bị này.');
      }
    } catch (err: unknown) {
      console.error('Logout error:', err);
    }
  }, [showAlert]);

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!currentUser) {
      if (showAlert) showAlert('Thông báo', 'Vui lòng đăng nhập Firebase để đồng bộ.');
      return false;
    }

    try {
      setIsSyncing(true);
      setSyncError(null);
      const result = await FirebaseService.smartSync(currentUser);
      const nowIso = new Date().toISOString();
      setLastSyncedAt(nowIso);

      if (result.action === 'DOWNLOADED' && onDataRestored) {
        onDataRestored();
      }

      if (showAlert) {
        showAlert('Đồng bộ thành công', result.message);
      }
      return true;
    } catch (err: unknown) {
      const msg = formatFirebaseError(err);
      setSyncError(msg);
      if (showAlert) showAlert('Lỗi đồng bộ Cloud', msg);
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [currentUser, onDataRestored, showAlert]);

  const forceUpload = useCallback(async (): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      setIsSyncing(true);
      setSyncError(null);
      await FirebaseService.uploadToCloud(currentUser);
      const nowIso = new Date().toISOString();
      setLastSyncedAt(nowIso);
      if (showAlert) showAlert('Tải lên thành công', 'Đã đẩy toàn bộ dữ liệu máy lên Cloud Firestore!');
      return true;
    } catch (err: unknown) {
      const msg = formatFirebaseError(err);
      setSyncError(msg);
      if (showAlert) showAlert('Lỗi tải lên', msg);
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [currentUser, showAlert]);

  const forceDownload = useCallback(async (): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      setIsSyncing(true);
      setSyncError(null);
      const success = await FirebaseService.downloadFromCloud(currentUser);
      const nowIso = new Date().toISOString();
      setLastSyncedAt(nowIso);
      if (onDataRestored) onDataRestored();
      if (showAlert) showAlert('Tải về thành công', 'Đã cập nhật toàn bộ dữ liệu từ Cloud Firestore về máy!');
      return success;
    } catch (err: unknown) {
      const msg = formatFirebaseError(err);
      setSyncError(msg);
      if (showAlert) showAlert('Lỗi tải về', msg);
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [currentUser, onDataRestored, showAlert]);

  return {
    user: userProfile,
    isAuthenticated: Boolean(currentUser),
    isLoading,
    isSyncing,
    isOnline,
    hasPendingOfflineSync,
    lastSyncedAt,
    syncError,
    role,
    isLeader: role === 'leader',
    accessDeniedEmail,
    clearAccessDenied,
    notifications,
    markNotificationsRead,
    clearNotifications,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
    logout,
    syncNow,
    forceUpload,
    forceDownload,
  };
}
