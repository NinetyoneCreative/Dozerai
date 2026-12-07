"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";

/**
 * Loads the Google tag (Google Ads, plus GA4 when configured) and Plausible
 * if configured, and tracks scroll depth at 25/50/75/100% on every route.
 *
 * The Google Ads tag is always on. Optional extras via env vars:
 *   NEXT_PUBLIC_GA4_ID=G-XXXXXXX        (shares the same gtag.js load)
 *   NEXT_PUBLIC_PLAUSIBLE_DOMAIN=dozer.ai
 */
const GOOGLE_ADS_ID = "AW-18533381103";
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;
/** Every Google tag id to configure; gtag.js loads once with the first. */
const GOOGLE_TAG_IDS = [GOOGLE_ADS_ID, GA4_ID].filter(Boolean) as string[];
const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
/** Meta Pixel ("Dozer AI Website" dataset in Events Manager). */
const META_PIXEL_ID = "1064260262740950";

export function Analytics() {
  const pathname = usePathname();
  const seen = useRef<Set<number>>(new Set());
  const firstPath = useRef(true);

  // Reset scroll-depth milestones on navigation.
  useEffect(() => {
    seen.current = new Set();
  }, [pathname]);

  // Meta Pixel PageView on client-side route changes. The base code already
  // sends the first PageView on load, so skip the initial render.
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    if (typeof window.fbq === "function") window.fbq("track", "PageView");
  }, [pathname]);

  useEffect(() => {
    const milestones = [25, 50, 75, 100];
    const onScroll = () => {
      const el = document.documentElement;
      const scrollable = el.scrollHeight - el.clientHeight;
      if (scrollable <= 0) return;
      const pct = Math.round((el.scrollTop / scrollable) * 100);
      for (const m of milestones) {
        if (pct >= m && !seen.current.has(m)) {
          seen.current.add(m);
          track("scroll_depth", { depth: m, path: pathname });
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_IDS[0]}`}
        strategy="afterInteractive"
      />
      <Script id="google-tag-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${GOOGLE_TAG_IDS.map((id) => `gtag('config','${id}');`).join("")}`}
      </Script>
      {/* Meta Pixel base code (from Events Manager). */}
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          alt=""
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
        />
      </noscript>
      {PLAUSIBLE_DOMAIN && (
        <Script
          defer
          data-domain={PLAUSIBLE_DOMAIN}
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      )}
    </>
  );
}
