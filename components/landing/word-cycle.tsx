"use client";

import { useEffect, useState } from "react";

const WORDS = ["book.", "reschedule.", "cancel."] as const;

export function WordCycle() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % WORDS.length);
    }, 2400);

    const stop = () => {
      if (!media.matches) return;
      window.clearInterval(id);
      setIndex(0);
    };

    media.addEventListener("change", stop);
    return () => {
      window.clearInterval(id);
      media.removeEventListener("change", stop);
    };
  }, []);

  return <span className="text-primary">{WORDS[index]}</span>;
}
