"use client";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { webmFor } from "@/lib/img";
import "./clip.css";

/** A photograph's slot, filled with a film: muted, looping, inline, playing on its own. The poster is a frame of the
 *  same clip, shown only while it loads. The first film on a page loads at once ("eager"), the rest only metadata. */
export default function Clip({ src, poster, label, eager = false, ...rest }: { src: string; poster?: string; label?: string; eager?: boolean } & ComponentProps<"video">) {
  const webm = webmFor(src);
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  // Poster and sources attach only within a screen of the viewport (as the photos' loading="lazy" did): autoplay
  // overrides preload, so with every film fetching at once the hero's own film started ~1.3 s later on a 4G phone.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "100% 0px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video ref={ref} autoPlay muted loop playsInline disablePictureInPicture preload={eager ? "auto" : "metadata"}
      poster={(near && poster) || undefined} aria-label={label || undefined}
      // late-attached sources do not always trip Chrome's autoplay (seen on the home story film at 1440 px)
      onCanPlay={(e) => { if (e.currentTarget.paused) e.currentTarget.play().catch(() => {}); }} {...rest}>
      {near && webm && <source src={webm} type="video/webm" />}
      {near && <source src={src} type="video/mp4" />}
    </video>
  );
}
