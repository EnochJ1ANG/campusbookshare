"use client";

import { useEffect, useState } from "react";
import { FALLBACK_BOOK_IMAGE } from "@/lib/constraints";
import { useI18n } from "@/lib/i18n";

const FALLBACK_BOOK_IMAGE_ZH = "/images/book-placeholder-zh.svg";

export function BookCoverImage({
  src,
  alt,
  className = "",
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const { lang } = useI18n();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const localizedFallback =
    lang === "zh" ? FALLBACK_BOOK_IMAGE_ZH : FALLBACK_BOOK_IMAGE;
  const resolvedSrc =
    failed || !src || src === FALLBACK_BOOK_IMAGE || src === FALLBACK_BOOK_IMAGE_ZH
      ? localizedFallback
      : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
