import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// Public Firebase Web App config (provided by project owner for `mobileboi`).
// Environment variables override defaults cleanly when configured in CI/GitHub.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAHR3yfkuTUC0OW-Hm-pd5U6Iyeugcx9Bs',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'mobileboi.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://mobileboi-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'mobileboi',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'mobileboi.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '547778303963',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:547778303963:web:89deef8334ff81c2f239fe',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-Y4XMTP9QQM',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const rtdb = getDatabase(app);

// Keep signed-in readers persistently logged in across sessions
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence errors inside restricted browsing modes
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface DatabaseErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  };
}

export function handleDatabaseError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: DatabaseErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
    },
  };
  console.error('Realtime DB Error:', JSON.stringify(errInfo));

  const msg = errInfo.error.toLowerCase();
  if (msg.includes('permission_denied') || msg.includes('permission-denied') || msg.includes('permission denied')) {
    if (path && (path.startsWith('bookFiles/') || path.startsWith('books/') || path.startsWith('banners'))) {
      throw new Error(
        `এই কাজটি করার অনুমতি নেই (${path})। Firebase Console → Realtime Database → Rules-এ সর্বশেষ database.rules.json পেস্ট করে Publish করুন এবং অ্যাডমিন হিসেবে লগইন আছেন কি না যাচাই করুন।`
      );
    }
    throw new Error('এই কাজটি করার অনুমতি নেই। দয়া করে Realtime Database Rules অথবা লগইন অবস্থা যাচাই করুন।');
  }
  if (msg.includes('contains undefined')) {
    throw new Error('অসম্পূর্ণ বা ভুল ডেটার কারণে সংরক্ষণ করা যায়নি। অনুগ্রহ করে সব প্রয়োজনীয় তথ্য আবার যাচাই করুন।');
  }
  if (msg.includes('index not defined') || msg.includes('unspecified index')) {
    throw new Error(
      'ডেটাবেস Index যুক্ত নেই। Firebase Console → Realtime Database → Rules-এ database.rules.json পেস্ট করে Publish করুন।'
    );
  }
  if (msg.includes('payload') || msg.includes('too large') || msg.includes('data exceeded')) {
    throw new Error('ছবি বা ফাইলের সাইজ ডেটাবেস সীমার চেয়ে বড়। অপেক্ষাকৃত ছোট ছবি বা HTTPS লিংক ব্যবহার করুন।');
  }
  if (msg.includes('quota') || msg.includes('limit')) {
    throw new Error('Firebase ফ্রি প্ল্যানের ডেটা সীমা সাময়িকভাবে পূর্ণ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।');
  }
  if (msg.includes('disconnected') || msg.includes('network') || msg.includes('offline')) {
    throw new Error('ইন্টারনেট সংযোগ অথবা Firebase Realtime Database-এ পৌঁছানো যাচ্ছে না।');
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
