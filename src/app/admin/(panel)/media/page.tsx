import { requireUser } from "@/lib/auth";
import { listMedia } from "@/lib/media";
import { fmt } from "@/lib/format";
import { uploadMediaAction } from "../../actions";
import { ActionForm } from "../../ui";

export default async function Media() {
  await requireUser();
  const media = listMedia();
  return (
    <>
      <h1>Media library</h1>
      <section className="panel">
        <h2>Upload</h2>
        <ActionForm action={uploadMediaAction} className="row-form" encType="multipart/form-data">
          <div className="fld">
            <label htmlFor="m-file">Image (JPEG, PNG, WebP, AVIF or iPhone HEIC, max 15 MB) or MP4 video (max 60 MB)</label>
            <input id="m-file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,.heic,video/mp4" required />
          </div>
          <div className="fld"><label htmlFor="m-alt">Describe it (alt text)</label><input id="m-alt" name="alt" required maxLength={200} placeholder="Bride's hands with detailed floral mehendi" /></div>
          <button className="abtn primary" type="submit">Upload</button>
        </ActionForm>
        <p className="muted">Images are automatically resized and converted to WebP. Pick them in any section&apos;s image or video field; publishing makes them public.</p>
      </section>
      <p className="muted">{media.filter((m) => m.kind === "image").length} images · {media.filter((m) => m.kind === "video").length} videos</p>
      {media.length === 0 ? <p className="muted">No uploads yet.</p> : (
        <ul className="media-grid">
          {media.map((m) => (
            <li key={m.id}>
              {m.kind === "video"
                ? <video src={`/media/${m.file}`} poster={m.poster ? `/media/${m.poster.replace(".webp", "-640.webp")}` : undefined} controls preload="none" muted playsInline />
                : <img src={`/media/${m.file.replace(".webp", "-640.webp")}`} alt={m.alt} loading="lazy" />}
              <p>
                <strong>{m.alt}</strong>{m.kind === "video" && <span className="badge info">Video</span>}<br />
                <span className="muted">{m.original_name} · {(m.size / 1024 / 1024).toFixed(1)} MB{m.width ? ` · ${m.width}×${m.height}` : ""} · {fmt(m.created_at)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
