import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';

/**
 * Danh sách Gmail Tổ trưởng mặc định (Super Admin).
 * Những email này luôn có quyền 'leader' và có thể thêm/xóa tổ viên ngay trong app.
 * Lưu ý: Cập nhật đúng Gmail tổ trưởng của bạn tại đây (viết thường).
 */
export const DEFAULT_LEADER_EMAILS: string[] = [
  'truongthinh792026@gmail.com',
  'buithiyennhi9481@gmail.com',
];

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAo96avAlCIfyYrti_pieUGMCeHZfBNhTs",
  authDomain: "teacherhub-cloud.firebaseapp.com",
  projectId: "teacherhub-cloud",
  storageBucket: "teacherhub-cloud.firebasestorage.app",
  messagingSenderId: "487700983191",
  appId: "1:487700983191:web:038ea3d4c2969b49fa68d2",
  measurementId: "G-2RYN2W3BYD"
};

const FIREBASE_CONFIG_KEY = 'tocm_custom_firebase_config';

export function getStoredFirebaseConfig() {
  try {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(FIREBASE_CONFIG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.apiKey && (parsed.projectId || parsed.authDomain)) {
          return { ...DEFAULT_FIREBASE_CONFIG, ...parsed };
        }
      }
    }
  } catch (e) {
    console.error('Error reading custom firebase config:', e);
  }
  return DEFAULT_FIREBASE_CONFIG;
}

export function saveStoredFirebaseConfig(config: Partial<typeof DEFAULT_FIREBASE_CONFIG>) {
  try {
    localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
    window.location.reload();
  } catch (e) {
    console.error('Error saving custom firebase config:', e);
  }
}

export function resetStoredFirebaseConfig() {
  try {
    localStorage.removeItem(FIREBASE_CONFIG_KEY);
    window.location.reload();
  } catch (e) {
    console.error('Error resetting firebase config:', e);
  }
}

export const firebaseConfig = getStoredFirebaseConfig();

// Initialize Firebase App
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
};

export type { User };
