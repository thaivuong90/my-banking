"use client";

import { useState } from "react";
import { knownBankLogo } from "@/lib/bankLogos";

// Wide boxes: most bank logos are wordmarks (e.g. "VIETABANK").
const SIZES = { sm: "h-6 w-14 text-[10px]", md: "h-9 w-20 text-xs", lg: "h-16 w-32 text-lg" };

/**
 * The bank's own logo; otherwise the built-in logo for a well-known Vietnamese
 * bank with that name; otherwise its initials.
 */
export function BankLogo({
  name,
  logoUrl,
  size = "md",
  className = "",
}: {
  name: string;
  logoUrl?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const src = logoUrl || knownBankLogo(name);
  const box = `${SIZES[size]} shrink-0 rounded-md border border-slate-200 ${className}`;

  if (src && failedUrl !== src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- data URLs / any https host
      <img
        src={src}
        alt={`${name} logo`}
        className={`${box} bg-white object-contain p-0.5`}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(src)}
      />
    );
  }

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span aria-hidden="true"
      className={`${box} flex items-center justify-center bg-slate-100 font-semibold text-slate-500`}>
      {initials || "?"}
    </span>
  );
}
