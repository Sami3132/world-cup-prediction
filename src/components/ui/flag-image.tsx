"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface FlagImageProps {
  src: string;
  code: string; // 3-letter code, shown as fallback + alt
  name?: string;
  size?: number;
  className?: string;
}

/**
 * Team flag image. Uses a plain <img> (flag URLs come from API-Football; avoids
 * Next/Image domain whitelisting per spec §14). Falls back to a code chip on error.
 */
export function FlagImage({
  src,
  code,
  name,
  size = 32,
  className,
}: FlagImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <span
        className={cn(
          "grid place-items-center rounded-md bg-s3 font-condensed font-bold text-t2",
          className,
        )}
        style={{ width: size, height: size, fontSize: size * 0.34 }}
        aria-label={name ?? code}
      >
        {code}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name ?? code}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("rounded-xl object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
