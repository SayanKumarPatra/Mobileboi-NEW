import { useEffect, useState } from 'react';
import { DEFAULT_AUTHOR_AVATAR_SRC, isValidAuthorImageUrl } from '../../utils/authors.ts';

interface AuthorAvatarProps {
  name: string;
  imageUrl?: string;
  sizeClass?: string;
  pxSize?: number;
  decorative?: boolean;
}

export function AuthorAvatar({
  name,
  imageUrl,
  sizeClass = 'h-10 w-10',
  pxSize = 40,
  decorative = false,
}: AuthorAvatarProps) {
  const [failed, setFailed] = useState(false);
  const safeCustomUrl = isValidAuthorImageUrl(imageUrl);

  useEffect(() => {
    setFailed(false);
  }, [safeCustomUrl]);

  if (safeCustomUrl && !failed) {
    return (
      <img
        src={safeCustomUrl}
        alt={decorative ? '' : name}
        aria-hidden={decorative || undefined}
        width={pxSize}
        height={pxSize}
        loading="lazy"
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full bg-[#E8EEF5] object-cover object-top dark:bg-[#1E3352]`}
      />
    );
  }

  return (
    <img
      src={DEFAULT_AUTHOR_AVATAR_SRC}
      alt={decorative ? '' : name}
      aria-hidden={decorative || undefined}
      width={pxSize}
      height={pxSize}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`${sizeClass} shrink-0 rounded-full object-contain`}
    />
  );
}
