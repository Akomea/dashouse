"use client";

import { useEffect, useState } from "react";
import Snowfall from "react-snowfall";

export function ChristmasSnow() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 767px)");
    const update = () => setCount(reduced.matches ? 0 : small.matches ? 50 : 120);
    update();
    reduced.addEventListener("change", update);
    small.addEventListener("change", update);
    return () => {
      reduced.removeEventListener("change", update);
      small.removeEventListener("change", update);
    };
  }, []);

  if (!count) return null;

  return (
    <Snowfall
      snowflakeCount={count}
      color="#dbe8f5"
      radius={[0.5, 3]}
      speed={[0.5, 2]}
      wind={[-0.5, 1.5]}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex: 9999 }}
    />
  );
}
