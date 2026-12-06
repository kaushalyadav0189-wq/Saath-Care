import { auth } from './firebase';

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
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function parseFriendlyFirestoreError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  let extracted = raw;
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed.error) extracted = parsed.error;
  } catch {
    // Plain error message
  }

  const lower = extracted.toLowerCase();
  if (lower.includes('quota exceeded')) {
    return 'Daily database quota has been reached. Please try again tomorrow or review project limits.';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      return 'Please verify your email address before saving care profiles or requests.';
    }
    return 'You do not have permission to perform this action.';
  }
  if (lower.includes('unavailable') || lower.includes('network') || lower.includes('offline')) {
    return 'Unable to reach SaathCare servers right now. Check your internet connection and try again.';
  }
  if (lower.includes('not-found')) {
    return 'The requested record could not be found.';
  }
  return 'Something went wrong while saving your data. Please try again.';
}

export function getFriendlyAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and a number.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please wait a few minutes before trying again.';
    case 'auth/network-request-failed':
      return 'Network connectivity issue. Please verify your internet connection and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled before completion.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Allow popups for this site and retry.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not yet enabled in Firebase Console for this project. Enable Email/Password in Authentication → Sign-in method, or use Sign in with Google.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign in again to complete this sensitive change.';
    case 'auth/user-disabled':
      return 'This account has been deactivated. Contact SaathCare support for assistance.';
    case 'auth/expired-action-code':
      return 'This verification or reset link has expired. Please request a new one.';
    default:
      return 'Authentication could not be completed. Please try again.';
  }
}
