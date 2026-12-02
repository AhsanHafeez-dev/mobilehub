"use client";

import { useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Truck } from "lucide-react";
import { brandImage } from "@/lib/image";

const FALLBACK_SRC = "/images/banner.png";

export default function HeroBanner() {
  const pathname = usePathname();
  const router = useRouter();
  const [src, setSrc] = useState(() =>
    brandImage(process.env.NEXT_PUBLIC_BANNER_URL, FALLBACK_SRC),
  );
  const [failed, setFailed] = useState(false);

  function shopNow() {
    if (pathname === "/") {
      document
        .getElementById("catalog")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push("/#catalog");
    }
  }

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden rounded-2xl border border-hairline bg-navy-800"
    >
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
        <Image
          src={src}
          alt="Featured mobile accessories deal"
          fill
          priority
          sizes="(max-width: 1280px) 100vw, 1280px"
          className="object-cover"
          onError={() => {
            if (!failed) {
              setSrc("/images/placeholder.svg");
              setFailed(true);
            }
          }}
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/75 to-navy-950/20 sm:bg-gradient-to-r sm:from-navy-950 sm:via-navy-950/70 sm:to-navy-950/10"
        />

        <div className="absolute inset-0 flex flex-col justify-end gap-3 p-5 sm:max-w-2xl sm:justify-center sm:p-10 lg:p-14">
          <span className="inline-flex w-fit -rotate-2 items-center gap-2 rounded-md bg-accent px-2.5 py-1 font-marker text-base leading-none text-navy-950 sm:text-lg">
            HOT DEAL
          </span>

          <h1
            id="hero-title"
            className="font-display text-3xl font-black uppercase leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Power Up Your
            <br />
            Everyday Tech
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-muted sm:text-base">
            Genuine smartphones, audio and accessories — delivered across Pakistan with cash
            on delivery, EasyPaisa and bank transfer.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="button" onClick={shopNow} className="btn-primary px-6 text-base">
              Shop Now
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
              <Truck className="h-4 w-4 text-accent" aria-hidden="true" />
              Nationwide delivery
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
