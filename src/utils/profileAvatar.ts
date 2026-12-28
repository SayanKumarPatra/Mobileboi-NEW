import type { ReaderUser } from '../types/index.ts';

/** Guest mode default profile avatar (emoji wearing glasses holding a teal book). */
export const GUEST_PROFILE_AVATAR =
  '/assets/aistudio/046177e5-969a-4358-a80a-cdd4d5b5c7ed_3187ea9b.png';
export const GUEST_PROFILE_AVATAR_WEBP = '/assets/aistudio/guest-avatar.webp';

/** Registered/logged-in user default profile avatar (waving character in dark green sweater). */
export const REGISTERED_PROFILE_AVATAR =
  '/assets/aistudio/4b559af0-54a0-4469-9f18-7121b48d0f83_24fbf6ff.png';
export const REGISTERED_PROFILE_AVATAR_WEBP = '/assets/aistudio/registered-avatar.webp';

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

/** Returns companion WebP source only when rendering a default built-in avatar. */
export function getProfileAvatarWebpSrc(user: ReaderUser | null | undefined): string | null {
  if (!user) return GUEST_PROFILE_AVATAR_WEBP;
  const candidate = (user as UserWithOptionalPhoto).photoUrl ?? (user as UserWithOptionalPhoto).avatarUrl;
  if (typeof candidate === 'string' && isSafeAvatarUrl(candidate)) {
    return null;
  }
  return REGISTERED_PROFILE_AVATAR_WEBP;
}
