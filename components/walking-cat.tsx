"use client";

import { useEffect, useRef, useState } from "react";

const PX_PER_SECOND = 20.00;
const PAUSE_MS = 0;
// Fraction of the cat already in frame when each pass starts (its head)
const HEAD_START_RATIO = 0.55;

export function WalkingCat() {
  const trackRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLDivElement>(null);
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
    const cat = catRef.current;
    if (!enabled || !track || !cat) return;
    let anim: Animation | undefined;
    let timer = 0;
    const run = () => {
      const distance = track.clientWidth + cat.offsetWidth;
      anim?.cancel();
      anim = cat.animate(
        [{ transform: `translateX(${-cat.offsetWidth}px)` }, { transform: `translateX(${track.clientWidth}px)` }],
        { duration: (distance / PX_PER_SECOND) * 1000, fill: "forwards" }
      );
      anim.currentTime = ((cat.offsetWidth * HEAD_START_RATIO) / PX_PER_SECOND) * 1000;
      anim.onfinish = () => {
        timer = window.setTimeout(run, PAUSE_MS);
      };
    };
    const observer = new ResizeObserver(run);
    observer.observe(track);
    run();
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      anim?.cancel();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={trackRef} className="walking-cat-track" aria-hidden="true">
      <div ref={catRef} className="walking-cat">
        <div ref={containerRef} className="walking-cat-lottie" />
      </div>
    </div>
  );
}
