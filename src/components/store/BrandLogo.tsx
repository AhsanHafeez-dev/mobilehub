"use client";

import { useState } from "react";
import Image from "next/image";
import { brandImage } from "@/lib/image";
import { STORE_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  className?: string;
  priority?: boolean;
}

export default function BrandLogo({ className, priority = true }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const src = brandImage(process.env.NEXT_PUBLIC_LOGO_URL, "/images/logo.png");

  if (failed) {
    return (
      <span
        className={cn("inline-flex items-center gap-2", className)}
        aria-label={STORE_NAME}
      >
        <span
          aria-hidden="true"
          className="grid h-9 w-9 place-items-center rounded-lg bg-accent font-display text-lg font-black text-navy-950 sm:h-10 sm:w-10"
        >
          {STORE_NAME.charAt(0).toUpperCase()}
        </span>
        <span className="font-display text-base font-extrabold uppercase tracking-tight text-white sm:text-lg">
          {STORE_NAME}
        </span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center", className)}>
      <Image
        src={src}
        alt={`${STORE_NAME} logo`}
        width={160}
        height={44}
        sizes="(max-width: 640px) 120px, 160px"
        priority={priority}
        className="h-9 w-auto max-w-[130px] object-contain sm:h-10 sm:max-w-[160px]"
        onError={() => setFailed(true)}
      />
    </span>
  );
}
