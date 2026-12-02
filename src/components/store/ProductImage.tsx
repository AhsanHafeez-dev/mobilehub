"use client";

import { useState } from "react";
import Image from "next/image";
import { optimizedImageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";

const FALLBACK_SRC = "/images/placeholder.svg";

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  /** Responsive sizes hint for next/image. */
  sizes?: string;
  priority?: boolean;
  /** Classes applied to the rendered <Image>. */
  className?: string;
  /** Classes applied to the aspect-ratio / sizing wrapper. */
  containerClassName?: string;
  fill?: boolean;
  width?: number;
  height?: number;
}

export default function ProductImage({
  src,
  alt,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  priority = false,
  className,
  containerClassName,
  fill = true,
  width = 800,
  height = 800,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const resolvedSrc = failed ? FALLBACK_SRC : optimizedImageUrl(src, { width });

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-navy-700/60",
        !fill && "inline-block",
        containerClassName,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br from-navy-600/70 via-navy-700/60 to-navy-800 transition-opacity duration-300",
          loaded || failed ? "opacity-0" : "animate-pulse opacity-100",
        )}
      />

      {fill ? (
        <Image
          src={resolvedSrc}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          className={cn("object-cover", className)}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setFailed(true);
            setLoaded(true);
          }}
        />
      ) : (
        <Image
          src={resolvedSrc}
          alt={alt}
          width={width}
          height={height}
          priority={priority}
          sizes={sizes}
          className={cn("h-auto w-auto object-cover", className)}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setFailed(true);
            setLoaded(true);
          }}
        />
      )}
    </div>
  );
}
