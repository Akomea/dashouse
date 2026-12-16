"use client";

import { useEffect, useRef, useState } from "react";

const PX_PER_SECOND = 15;
const WALK_PORTION = 0.7;

export function WalkingCat() {
  const trackRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!enabled || !containerRef.current) return;
    let anim: { destroy: () => void } | undefined;
    let cancelled = false;
    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (cancelled || !containerRef.current) return;
      anim = lottie.loadAnimation({
        container: containerRef.current,
        renderer: "svg",
        loop: true,
        autoplay: true,
        path: "/lottie/white-cat-walking.json",
      });
    });
    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, [enabled]);

  useEffect(() => {
    const track = trackRef.current;
    if (!enabled || !track) return;
    const update = () => {
      const distance = track.clientWidth + (track.firstElementChild as HTMLElement).offsetWidth;
      track.style.setProperty("--walking-cat-duration", `${distance / PX_PER_SECOND / WALK_PORTION}s`);
    };
    const observer = new ResizeObserver(update);
    observer.observe(track);
    return () => observer.disconnect();
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={trackRef} className="walking-cat-track" aria-hidden="true">
      <div className="walking-cat">
        <div ref={containerRef} className="walking-cat-lottie" />
      </div>
    </div>
  );
}
