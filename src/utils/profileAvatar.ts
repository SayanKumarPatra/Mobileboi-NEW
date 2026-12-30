import type { CSSProperties } from 'react';
import type { ReaderUser } from '../types/index.ts';

/** Guest mode default profile avatar (minimal rounded bearded silhouette on soft blue circle). */
export const GUEST_PROFILE_AVATAR =
  '/assets/aistudio/file_00000000991c9211b720dcada943feba_bf39c80f.png';
export const GUEST_PROFILE_AVATAR_WEBP = '';

/** Centers the attached Guest avatar circle edge-to-edge inside circular avatar frames without white margin. */
export const GUEST_PROFILE_AVATAR_FIT_STYLE: CSSProperties = {
  transform: 'scale(1.15) translate(-0.89%, -4.41%)',
  transformOrigin: '50% 50%',
};

/** Registered/logged-in user default profile avatar (illustrated bearded portrait on soft blue circle). */
export const REGISTERED_PROFILE_AVATAR =
  '/assets/aistudio/file_00000000297892118eb05b047c5a9089_976fd302.png';
export const REGISTERED_PROFILE_AVATAR_WEBP = '';

/** Centers the attached registered avatar circle edge-to-edge inside circular avatar frames without white margin. */
export const REGISTERED_PROFILE_AVATAR_FIT_STYLE: CSSProperties = {
  transform: 'scale(1.1523) translate(0.16%, -4.70%)',
  transformOrigin: '50% 50%',
};

type UserWithOptionalPhoto = ReaderUser & {
  photoUrl?: string | null;
  avatarUrl?: string | null;
};

function isSafeAvatarUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getDefaultProfileAvatar(user: ReaderUser | null | undefined): string {
  return user ? REGISTERED_PROFILE_AVATAR : GUEST_PROFILE_AVATAR;
}

export function getDefaultProfileAvatarWebp(user: ReaderUser | null | undefined): string {
  return user ? REGISTERED_PROFILE_AVATAR_WEBP : GUEST_PROFILE_AVATAR_WEBP;
}

export function getProfileAvatarSrc(user: ReaderUser | null | undefined): string {
  if (!user) return GUEST_PROFILE_AVATAR;
  const candidate = (user as UserWithOptionalPhoto).photoUrl ?? (user as UserWithOptionalPhoto).avatarUrl;
  if (typeof candidate === 'string' && isSafeAvatarUrl(candidate)) {
    return candidate.trim();
  }
  return REGISTERED_PROFILE_AVATAR;
}

/** Returns companion WebP source only when rendering a built-in avatar that has a WebP asset. */
export function getProfileAvatarWebpSrc(user: ReaderUser | null | undefined): string | null {
  if (!user) return GUEST_PROFILE_AVATAR_WEBP || null;
  const candidate = (user as UserWithOptionalPhoto).photoUrl ?? (user as UserWithOptionalPhoto).avatarUrl;
  if (typeof candidate === 'string' && isSafeAvatarUrl(candidate)) {
    return null;
  }
  return REGISTERED_PROFILE_AVATAR_WEBP || null;
}

/** Returns fit transform style for built-in circular avatars with white outer padding. */
export function getProfileAvatarFitStyle(user: ReaderUser | null | undefined): CSSProperties | undefined {
  if (!user) return GUEST_PROFILE_AVATAR_FIT_STYLE;
  const candidate = (user as UserWithOptionalPhoto).photoUrl ?? (user as UserWithOptionalPhoto).avatarUrl;
  if (typeof candidate === 'string' && isSafeAvatarUrl(candidate)) {
    return undefined;
  }
  return REGISTERED_PROFILE_AVATAR_FIT_STYLE;
}
