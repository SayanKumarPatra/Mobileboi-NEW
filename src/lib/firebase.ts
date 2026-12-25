import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';

// Public Firebase Web App config (provided by project owner for `mobileboi`).
// Environment variables override defaults cleanly when configured in CI/GitHub.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAHR3yfkuTUC0OW-Hm-pd5U6Iyeugcx9Bs',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'mobileboi.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'mobileboi',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'mobileboi.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '547778303963',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:547778303963:web:89deef8334ff81c2f239fe',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-Y4XMTP9QQM',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep signed-in readers persistently logged in across sessions
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence errors inside restricted browsing modes
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  // Fallback when Firestore was already initialized (e.g. module reload)
  dbInstance = getFirestore(app);
}
export const db = dbInstance;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) ?? [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));

  // Surface clear Bengali messages for common user-facing failures
  const msg = errInfo.error.toLowerCase();
  if (msg.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
    throw new Error('এই কাজটি করার অনুমতি নেই। দয়া করে Firestore Rules অথবা লগইন অবস্থা যাচাই করুন।');
  }
  if (msg.includes('quota-exceeded') || msg.includes('quota exceeded')) {
    throw new Error('দৈনিক বিনামূল্যের ডেটাবেস কোটা শেষ হয়েছে। আগামীকাল আবার চেষ্টা করুন।');
  }
  if (msg.includes('unavailable') || msg.includes('offline')) {
    throw new Error('ইন্টারনেট সংযোগ অথবা Firestore ডেটাবেসে পৌঁছানো যাচ্ছে না।');
  }
  throw new Error(errInfo.error || 'ডেটাবেস অনুরোধটি সম্পন্ন করা যায়নি।');
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code || '')
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'সঠিক ইমেইল ঠিকানা লিখুন।';
    case 'auth/user-disabled':
      return 'এই অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।';
    case 'auth/email-already-in-use':
      return 'এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
    case 'auth/too-many-requests':
      return 'অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে বন্ধ। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google সাইন-ইন বাতিল করা হয়েছে।';
    case 'auth/popup-blocked':
      return 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
    case 'auth/unauthorized-domain':
      return 'এই ডোমেইনটি Firebase Console → Authentication → Authorized domains-এ যুক্ত নেই।';
    case 'auth/operation-not-allowed':
      return 'Firebase Console → Authentication → Sign-in method-এ এই লগইন পদ্ধতিটি চালু করুন।';
    case 'auth/network-request-failed':
      return 'ইন্টারনেট সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'প্রবেশ সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।';
  }
}

export function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeLinkUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return '';
  } catch {
    return '';
  }
}
