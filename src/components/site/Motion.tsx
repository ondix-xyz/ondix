"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/*
 * Site-wide scroll motion (referensi/recon-ui/MOTION.txt). Loops (caret, glow breathing, dot drift, block flicker, square jumps,
 * floating icons) are CSS keyframes in globals.css; this adds the layer that needs scroll position:
 *   [data-reveal]  fades up once in view (.in); --delay staggers siblings
 *   [data-pixels]  pixel blobs: .in while in view (edge cells assemble), removed when out of view (they dissolve)
 *   [data-count]   counts from 0 to its number (data-count = value, data-dec = decimals) the first time it is in view
 *   .hero-blocks   parallax at 0.25x of the scroll
 *   header line    --p on .hd-progress = scroll progress
 * Everything is visible by default: hidden start states apply only under html.motion, which MOTION_BOOT sets before paint
 * (and removes again if this script never starts). With prefers-reduced-motion nothing moves.
 */

const AUTO = ["main .panel", "main .note", "main .ev-card", "main .tbl"].join(",");

function countUp(el: HTMLElement) {
  const to = Number(el.dataset.count);
  const dec = Number(el.dataset.dec ?? 0);
  if (!Number.isFinite(to)) return;
  const t0 = performance.now();
  const dur = 1300;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = (to * e).toFixed(dec);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function Motion() {
  const path = usePathname();

  useEffect(() => {
    (window as unknown as { __odMotion?: boolean }).__odMotion = true;
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bar = document.querySelector<HTMLElement>(".hd-progress");
    const blocks = document.querySelector<HTMLElement>(".hero-blocks");
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.setProperty("--p", String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
      if (blocks && !reduced) blocks.style.transform = `translate3d(0, ${Math.round(window.scrollY * -0.25)}px, 0)`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (reduced) {
      root.classList.remove("motion");
      document.querySelectorAll<HTMLElement>("[data-pixels]").forEach((el) => el.classList.add("in"));
      return () => window.removeEventListener("scroll", onScroll);
    }
    root.classList.add("motion");

    const vh = () => window.innerHeight || 800;
    document.querySelectorAll<HTMLElement>(AUTO).forEach((el) => {
      if (el.hasAttribute("data-reveal") || el.closest("[data-reveal]")) return;
      if (el.getBoundingClientRect().top < vh()) return;
      el.setAttribute("data-reveal", "auto");
    });

    const io = new IntersectionObserver(
      (entries) => {
        let k = 0;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          if (el.dataset.reveal === "auto") el.style.setProperty("--delay", `${Math.min(k++, 5) * 80}ms`);
          el.classList.add("in");
          if (el.dataset.count !== undefined) countUp(el);
          el.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );
    // Pixel blobs assemble on entry and dissolve on exit, every time.
    const px = new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.target as HTMLElement).classList.toggle("in", e.isIntersecting);
      },
      { rootMargin: "-8% 0px -8% 0px", threshold: 0.12 },
    );
    const SEL = "[data-reveal],[data-count],.brk-draw";
    const watched = new WeakSet<Element>();
    const observe = (scope: ParentNode) => {
      scope.querySelectorAll<HTMLElement>(SEL).forEach((el) => {
        if (watched.has(el) || (el.dataset.count !== undefined && el.closest("[data-reveal]"))) return;
        watched.add(el);
        io.observe(el);
      });
      scope.querySelectorAll<HTMLElement>("[data-pixels]").forEach((el) => {
        if (watched.has(el)) return;
        watched.add(el);
        px.observe(el);
      });
    };
    observe(document);
    const mo = new MutationObserver((list) => {
      for (const m of list)
        m.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement) {
            if (n.parentElement) observe(n.parentElement);
          }
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    // A hidden tab may never deliver intersection callbacks: show everything when the page is hidden.
    const onHide = () => {
      if (document.visibilityState === "hidden") document.querySelectorAll<HTMLElement>(`${SEL},[data-pixels]`).forEach((el) => el.classList.add("in"));
    };
    document.addEventListener("visibilitychange", onHide);
    onHide();
    return () => {
      io.disconnect();
      px.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [path]);

  return null;
}
