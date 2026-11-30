"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";

interface AdSenseScriptProps {
  publisherId: string;
}

export function AdSenseScript({ publisherId }: AdSenseScriptProps) {
  return (
    <Script
      id="formfit-adsense-script"
      async
      strategy="afterInteractive"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(publisherId)}`}
      crossOrigin="anonymous"
      onError={() => {
        // Ad blockers or network failures must never interfere with FormFit tools.
      }}
    />
  );
}

interface AdSenseSlotProps {
  publisherId: string | null;
  slotId: string | null;
  adsEnabled: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Renders an optional AdSense display unit strictly outside tool controls.
 * Renders nothing unless both adsEnabled=true and valid publisherId + slotId are configured.
 */
export function AdSenseSlot({
  publisherId,
  slotId,
  adsEnabled,
}: AdSenseSlotProps) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!adsEnabled || !publisherId || !slotId || pushedRef.current) return;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // Ignore blocked or unavailable adsbygoogle runtime
    }
  }, [adsEnabled, publisherId, slotId]);

  if (!adsEnabled || !publisherId || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label="Sponsored"
      className="my-8 rounded-xl border border-slate-200 bg-white p-4 text-center"
    >
      <p className="mb-2 text-[11px] uppercase tracking-wider text-slate-400">
        Advertisement
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={publisherId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
