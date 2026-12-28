import type { ReaderUser } from '../types/index.ts';

/** Guest mode default profile avatar (emoji wearing glasses holding a teal book). */
export const GUEST_PROFILE_AVATAR =
  '/assets/aistudio/046177e5-969a-4358-a80a-cdd4d5b5c7ed_3187ea9b.png';

/** Registered/logged-in user default profile avatar (waving character in dark green sweater). */
export const REGISTERED_PROFILE_AVATAR =
  '/assets/aistudio/4b559af0-54a0-4469-9f18-7121b48d0f83_24fbf6ff.png';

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

export function getProfileAvatarSrc(user: ReaderUser | null | undefined): string {
  if (!user) return GUEST_PROFILE_AVATAR;
  const candidate = (user as UserWithOptionalPhoto).photoUrl ?? (user as UserWithOptionalPhoto).avatarUrl;
  if (typeof candidate === 'string' && isSafeAvatarUrl(candidate)) {
    return candidate.trim();
  }
  return REGISTERED_PROFILE_AVATAR;
}
