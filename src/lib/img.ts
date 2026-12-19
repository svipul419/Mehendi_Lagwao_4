/** Responsive attributes for a media-library image: the 640px derivative serves phones and grid tiles. Safe in client code. */
export function srcSet(src: string | undefined, sizes = "(max-width: 700px) 100vw, 40vw") {
  const m = /^\/media\/([0-9a-f-]{36})\.webp$/.exec(src ?? "");
  return m ? { srcSet: `/media/${m[1]}-640.webp 640w, ${src} 1600w`, sizes } : {};
}

/** Poster still for a video stored as /media/<id>.mp4 (the import writes /media/<id>.webp next to it). */
export const posterFor = (video: string) => video.replace(/\.mp4$/, ".webp");

/** WebM twin of a clip: the client clips (/media/new/) and the photo-slot films (/video/) ship one; library uploads do not. */
export const webmFor = (video: string) => (/^\/(media\/new|video)\//.test(video) ? video.replace(/\.mp4$/, ".webm") : undefined);
