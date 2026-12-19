import type { ComponentProps } from "react";
import { webmFor } from "@/lib/img";
import "./clip.css";

/** A photograph's slot, filled with a film: muted, looping, inline, playing on its own. The poster is a frame of the
 *  same clip, shown only while it loads. The first film on a page loads at once ("eager"), the rest only metadata. */
export default function Clip({ src, poster, label, eager = false, ...rest }: { src: string; poster?: string; label?: string; eager?: boolean } & ComponentProps<"video">) {
  const webm = webmFor(src);
  return (
    <video autoPlay muted loop playsInline disablePictureInPicture preload={eager ? "auto" : "metadata"}
      poster={poster || undefined} aria-label={label || undefined} {...rest}>
      {webm && <source src={webm} type="video/webm" />}
      <source src={src} type="video/mp4" />
    </video>
  );
}
