"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SECTION_TYPES, emptyData, newSectionId, type Data, type Field, type PageContent, type Section, type SectionType } from "@/lib/sections";
import { cancelScheduleAction, discardAction, publishAction, restoreAction, saveDraftAction, scheduleAction, shareLinkAction, submitAction, type Result } from "../../../actions";

type Img = { url: string; label: string };
type Media = { images: Img[]; videos: Img[] };
type Rev = { id: number; number: number; at: string; by: string; live: boolean };
type Props = {
  page: { id: number; path: string; title: string; isProtected: boolean };
  initial: PageContent;
  version: number;
  status: "draft" | "in_review";
  unpublished: boolean;
  everPublished: boolean;
  lastEdit: string;
  canEdit: boolean;
  canPublish: boolean;
  canRestore: boolean;
  images: Img[];
  videos: Img[];
  live: PageContent | null;
  schedule: { runAt: number; version: number } | null;
  revisions: Rev[];
};

const TYPES = Object.keys(SECTION_TYPES) as SectionType[];
const titleOf = (s: Section) => (s.data.heading as string) || (s.data.eyebrow as string) || SECTION_TYPES[s.type].label;
type Msg = { kind: "ok" | "err"; text: string; conflict?: boolean };

/** Human-readable summary of what publishing this draft would change on the live page. */
function changesVsLive(live: PageContent | null, draft: PageContent): string[] {
  if (!live) return ["New page — publishing makes it public for the first time."];
  const out: string[] = [];
  const liveById = new Map(live.sections.map((s) => [s.id, s]));
  const draftIds = new Set(draft.sections.map((s) => s.id));
  for (const s of draft.sections) {
    const l = liveById.get(s.id);
    const t = `“${titleOf(s)}”`;
    if (!l) {
      out.push(`Added ${t}`);
      continue;
    }
    if (l.hidden !== s.hidden) out.push(`${s.hidden ? "Hidden" : "Shown again"}: ${t}`);
    const changed = SECTION_TYPES[s.type].fields.filter((fl) => JSON.stringify(l.data[fl.key] ?? "") !== JSON.stringify(s.data[fl.key] ?? ""));
    if (changed.length) out.push(`Edited ${t}: ${changed.map((fl) => fl.label.split(" (")[0].toLowerCase()).join(", ")}`);
  }
  for (const l of live.sections) if (!draftIds.has(l.id)) out.push(`Removed “${titleOf(l)}”`);
  const common = (arr: Section[]) => arr.map((s) => s.id).filter((id) => liveById.has(id) && draftIds.has(id)).join();
  if (common(live.sections) !== common(draft.sections)) out.push("Sections reordered");
  if (JSON.stringify(live.seo) !== JSON.stringify(draft.seo)) out.push("Search & sharing settings changed");
  return out;
}

const toLocalInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const thumb = (url: string) => (url.startsWith("/media/") ? url.replace(/\.webp$/, "-640.webp") : url);
// The editor remounts with fresh server data after publish/submit/restore; carry the result message across that remount.
let flash: Msg | null = null;

export default function Editor(p: Props) {
  const router = useRouter();
  const [content, setContent] = useState(p.initial);
  const [version, setVersion] = useState(p.version);
  const [status, setStatus] = useState(p.status);
  const [unpublished, setUnpublished] = useState(p.unpublished);
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg | null>(() => {
    const f = flash;
    flash = null;
    return f;
  });
  const [announce, setAnnounce] = useState("");
  const [addType, setAddType] = useState<SectionType>("TextImage");
  const [pending, start] = useTransition();
  const focusAfter = useRef<string | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Keep keyboard focus on the moved section's arrow button after reordering.
  useEffect(() => {
    const id = focusAfter.current;
    if (!id) return;
    focusAfter.current = null;
    const el = document.getElementById(id) as HTMLButtonElement | null;
    const other = document.getElementById(id.startsWith("up-") ? `dn-${id.slice(3)}` : `up-${id.slice(3)}`);
    (el && !el.disabled ? el : other)?.focus();
  }, [content]);

  const edit = (fn: (c: PageContent) => PageContent) => {
    setContent(fn);
    setDirty(true);
    setMsg(null);
  };
  const setSections = (fn: (s: Section[]) => Section[]) => edit((c) => ({ ...c, sections: fn(c.sections) }));
  const patch = (i: number, data: Data) => setSections((s) => s.map((x, j) => (j === i ? { ...x, data } : x)));

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= content.sections.length) return;
    const s = content.sections[i];
    focusAfter.current = `${d < 0 ? "up" : "dn"}-${s.id}`;
    setAnnounce(`${titleOf(s)} moved to position ${j + 1} of ${content.sections.length}`);
    setSections((arr) => {
      const n = [...arr];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  };
  const toggle = (i: number) => setSections((s) => s.map((x, j) => (j === i ? { ...x, hidden: !x.hidden } : x)));
  const duplicate = (i: number) =>
    setSections((s) => [...s.slice(0, i + 1), { ...structuredClone(s[i]), id: newSectionId() }, ...s.slice(i + 1)]);
  const remove = (i: number) => {
    if (confirm(`Delete the "${titleOf(content.sections[i])}" section from this draft?`)) setSections((s) => s.filter((_, j) => j !== i));
  };
  const add = () => {
    const s: Section = { id: newSectionId(), type: addType, hidden: false, data: emptyData(SECTION_TYPES[addType].fields) };
    setSections((arr) => [...arr, s]);
    setOpen(s.id);
  };

  const report = (r: Result<unknown>, ok: string) => {
    if (r.ok) setMsg({ kind: "ok", text: ok });
    else setMsg({ kind: "err", text: r.error, conflict: r.conflict });
    return r.ok;
  };
  const save = () =>
    start(async () => {
      const r = await saveDraftAction(p.page.id, version, content);
      if (report(r, "Draft saved. The live site has not changed.") && r.ok) {
        setVersion(r.data);
        setDirty(false);
        setStatus("draft");
        setUnpublished(true);
      }
    });
  const act = (fn: () => Promise<Result<unknown>>, ok: string, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    start(async () => {
      if (report(await fn(), ok)) {
        flash = { kind: "ok", text: ok };
        router.refresh();
      }
    });
  };

  const [when, setWhen] = useState(() => toLocalInput(Date.now() + 3_600_000));
  const share = () =>
    start(async () => {
      const r = await shareLinkAction(p.page.id);
      if (!r.ok) {
        report(r, "");
        return;
      }
      const url = location.origin + r.data;
      await navigator.clipboard?.writeText(url).catch(() => {});
      setMsg({ kind: "ok", text: `Review link copied (valid 48 hours, shows the latest saved draft): ${url}` });
    });
  const changes = changesVsLive(p.live, content);

  const locked = !p.canEdit;
  const stateLabel = dirty ? "Unsaved changes" : status === "in_review" ? "Waiting for review" : unpublished ? "Draft has unpublished changes" : "Draft matches live page";

  return (
    <div className="editor">
      <header className="ed-head">
        <div>
          <p className="adm-kicker">Editing page</p>
          <h1>{p.page.title} <code>{p.page.path}</code></h1>
          <p className="muted">
            <span className={`badge ${dirty ? "warn" : unpublished ? "info" : "ok"}`}>{stateLabel}</span> Draft v{version} · last saved {p.lastEdit}
            {p.page.isProtected && <> · <span className="badge">Protected legal page</span></>}
          </p>
        </div>
        <div className="ed-actions">
          {p.canEdit && <button className="abtn primary" onClick={save} disabled={!dirty || pending}>Save draft</button>}
          <a className="abtn" href={`/preview/${p.page.id}`} target="_blank" rel="noopener" title="Shows the last saved draft">Preview draft ↗</a>
          <button className="abtn ghost" onClick={share} disabled={pending} title="Link for reviewers without an account">Share review link</button>
          {p.canEdit && !p.canPublish && (
            <button className="abtn" disabled={dirty || !unpublished || status === "in_review" || pending}
              onClick={() => act(() => submitAction(p.page.id, version), "Sent for review. A publisher will approve and publish it.")}>
              Submit for review
            </button>
          )}
          {p.canPublish && (
            <button className="abtn go" disabled={dirty || !unpublished || pending}
              onClick={() => act(() => publishAction(p.page.id, version), "Published. The live page now shows this version.", `Publish this draft to ${p.page.path}? It will be visible to everyone.`)}>
              Publish
            </button>
          )}
          {p.canEdit && p.everPublished && (unpublished || dirty) && (
            <button className="abtn ghost" disabled={pending}
              onClick={() => act(() => discardAction(p.page.id), "Draft reset to the live version.", "Discard all draft changes and go back to the live version?")}>
              Discard draft
            </button>
          )}
        </div>
      </header>

      {msg && (
        <p role={msg.kind === "err" ? "alert" : "status"} className={`adm-alert ${msg.kind}`}>
          {msg.text}{" "}
          {msg.conflict && <button className="abtn sm" onClick={() => router.refresh()}>Reload latest (your unsaved edits will be lost)</button>}
        </p>
      )}
      {locked && <p className="adm-alert info">You can view this page but not change it. {p.page.isProtected && "Legal pages can only be edited by publishers."}</p>}
      <p className="sr-only" aria-live="polite">{announce}</p>

      <div className="ed-grid">
        <section aria-labelledby="sec-h">
          <h2 id="sec-h">Sections <span className="muted">(top to bottom, as on the page)</span></h2>
          <ol className="outline">
            {content.sections.map((s, i) => {
              const title = titleOf(s);
              const isOpen = open === s.id;
              return (
                <li key={s.id} className={`blk${s.hidden ? " is-hidden" : ""}`}>
                  <div className="blk-bar">
                    <button type="button" className="blk-title" aria-expanded={isOpen} aria-controls={`ed-${s.id}`} onClick={() => setOpen(isOpen ? null : s.id)}>
                      <span className="blk-type">{SECTION_TYPES[s.type].label}</span>
                      <strong>{title}</strong>
                      {s.hidden && <span className="badge warn">Hidden</span>}
                    </button>
                    {!locked && (
                      <div className="blk-tools">
                        <button id={`up-${s.id}`} className="abtn sm ghost" aria-label={`Move "${title}" up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                        <button id={`dn-${s.id}`} className="abtn sm ghost" aria-label={`Move "${title}" down`} disabled={i === content.sections.length - 1} onClick={() => move(i, 1)}>↓</button>
                        <button className="abtn sm ghost" aria-pressed={s.hidden} onClick={() => toggle(i)}>{s.hidden ? "Show" : "Hide"}</button>
                        <button className="abtn sm ghost" onClick={() => duplicate(i)}>Duplicate</button>
                        <button className="abtn sm ghost danger" onClick={() => remove(i)}>Delete</button>
                      </div>
                    )}
                  </div>
                  {isOpen && (
                    <div id={`ed-${s.id}`} className="blk-body">
                      <fieldset disabled={locked} className="adm-fs">
                        <Fields fields={SECTION_TYPES[s.type].fields} data={s.data} onChange={(d) => patch(i, d)} media={{ images: p.images, videos: p.videos }} idp={s.id} />
                      </fieldset>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {!locked && (
            <div className="add-row">
              <label htmlFor="add-type">Add a section</label>
              <select id="add-type" value={addType} onChange={(e) => setAddType(e.target.value as SectionType)}>
                {TYPES.map((t) => <option key={t} value={t}>{SECTION_TYPES[t].label}</option>)}
              </select>
              <button className="abtn" onClick={add}>+ Add</button>
            </div>
          )}
        </section>

        <aside>
          <section className="panel" aria-labelledby="diff-h">
            <h2 id="diff-h">Changes vs live page</h2>
            {changes.length === 0 ? <p className="muted">No differences — the draft matches what visitors see.</p> : (
              <ul className="diff">{changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
            )}
            {dirty && <p className="muted">Includes unsaved edits.</p>}
          </section>
          {p.canPublish && (
            <section className="panel" aria-labelledby="sch-h">
              <h2 id="sch-h">Schedule publishing</h2>
              {p.schedule ? (
                <>
                  <p><span className="badge info">Scheduled</span> v{p.schedule.version} goes live {new Date(p.schedule.runAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.</p>
                  <p className="muted">Editing the draft after scheduling stops this publish safely — schedule again after review.</p>
                  <button className="abtn sm ghost danger" disabled={pending} onClick={() => act(() => cancelScheduleAction(p.page.id), "Schedule cancelled.")}>Cancel schedule</button>
                </>
              ) : (
                <div className="sched">
                  <div className="fld">
                    <label htmlFor="sch-at">Publish the saved draft at</label>
                    <input id="sch-at" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
                  </div>
                  <button className="abtn" disabled={dirty || !unpublished || pending || !when}
                    onClick={() => act(() => scheduleAction(p.page.id, version, new Date(when).getTime()), "Scheduled. It will publish automatically at that time.")}>
                    Schedule
                  </button>
                </div>
              )}
            </section>
          )}
          <section className="panel" aria-labelledby="seo-h">
            <h2 id="seo-h">Search & sharing</h2>
            <fieldset disabled={locked} className="adm-fs">
              <div className="fld">
                <label htmlFor="seo-title">Page title <small>({content.seo.title.length}/90)</small></label>
                <input id="seo-title" maxLength={90} value={content.seo.title} onChange={(e) => edit((c) => ({ ...c, seo: { ...c.seo, title: e.target.value } }))} />
              </div>
              <div className="fld">
                <label htmlFor="seo-desc">Description <small>({content.seo.description.length}/320)</small></label>
                <textarea id="seo-desc" rows={3} maxLength={320} value={content.seo.description} onChange={(e) => edit((c) => ({ ...c, seo: { ...c.seo, description: e.target.value } }))} />
              </div>
              <label className="check">
                <input type="checkbox" checked={content.seo.noindex} onChange={(e) => edit((c) => ({ ...c, seo: { ...c.seo, noindex: e.target.checked } }))} />
                Hide from search engines (noindex)
              </label>
            </fieldset>
          </section>
          <section className="panel" aria-labelledby="hist-h">
            <h2 id="hist-h">Published versions</h2>
            {p.revisions.length === 0 && <p className="muted">Not published yet.</p>}
            <ol className="revs">
              {p.revisions.map((r) => (
                <li key={r.id}>
                  <div>
                    <strong>Revision {r.number}</strong> {r.live && <span className="badge ok">Live</span>}
                    <br /><span className="muted">{r.at}{r.by && ` · ${r.by}`}</span>
                  </div>
                  {p.canRestore && !r.live && (
                    <button className="abtn sm ghost" disabled={pending}
                      onClick={() => act(() => restoreAction(p.page.id, r.id), `Revision ${r.number} copied into the draft. Review it, then publish to make it live.`,
                        `${dirty ? "You have unsaved changes that will be lost. " : ""}Copy revision ${r.number} into the draft? The live page will not change until you publish.`)}>
                      Restore to draft
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Fields({ fields, data, onChange, media, idp }: { fields: Field[]; data: Data; onChange: (d: Data) => void; media: Media; idp: string }) {
  return (
    <div className="flds">
      {fields.map((f) => (
        <FieldInput key={f.key} f={f} value={data[f.key]} media={media} id={`${idp}-${f.key}`} onChange={(v) => onChange({ ...data, [f.key]: v })} />
      ))}
    </div>
  );
}

function FieldInput({ f, value, onChange, media, id }: { f: Field; value: unknown; onChange: (v: unknown) => void; media: Media; id: string }) {
  if (f.kind === "list") return <ListInput f={f} items={(value as Data[]) ?? []} onChange={onChange} media={media} id={id} />;
  const v = (value as string) ?? "";
  let input: React.ReactNode;
  if (f.kind === "textarea") {
    input = <textarea id={id} value={v} rows={(f.max ?? 0) > 5000 ? 14 : 4} maxLength={f.max} onChange={(e) => onChange(e.target.value)} />;
  } else if (f.kind === "select") {
    input = (
      <select id={id} value={v} onChange={(e) => onChange(e.target.value)}>
        {f.options.map((o) => <option key={o} value={o}>{o || "— none —"}</option>)}
      </select>
    );
  } else if (f.kind === "image" || f.kind === "video") {
    const pool = f.kind === "image" ? media.images : media.videos;
    const opts = !v || pool.some((i) => i.url === v) ? pool : [{ url: v, label: v }, ...pool];
    input = (
      <div className="img-pick">
        <select id={id} value={v} onChange={(e) => onChange(e.target.value)}>
          <option value="">{f.kind === "image" ? "— no image —" : "— no video —"}</option>
          {opts.map((i) => <option key={i.url} value={i.url}>{i.label}</option>)}
        </select>
        {v && f.kind === "image" && <img src={thumb(v)} alt="" />}
      </div>
    );
  } else {
    input = <input id={id} type="text" value={v} maxLength={f.max} placeholder={f.kind === "link" ? "/contact or https://…" : undefined} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <div className="fld">
      <label htmlFor={id}>{f.label}</label>
      {input}
    </div>
  );
}

function ListInput({ f, items, onChange, media, id }: { f: Extract<Field, { kind: "list" }>; items: Data[]; onChange: (v: Data[]) => void; media: Media; id: string }) {
  const set = (i: number, d: Data) => onChange(items.map((x, j) => (j === i ? d : x)));
  const mv = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  const max = f.max ?? 24;
  return (
    <fieldset className="lst">
      <legend>{f.label} ({items.length}/{max})</legend>
      {items.map((it, i) => {
        const name = String(it.title || it.q || it.value || it.author || "");
        return (
          <div key={i} className="lst-item">
            <div className="lst-bar">
              <span>#{i + 1} {name}</span>
              <span>
                <button type="button" className="abtn sm ghost" aria-label={`Move item ${i + 1} up`} disabled={i === 0} onClick={() => mv(i, -1)}>↑</button>
                <button type="button" className="abtn sm ghost" aria-label={`Move item ${i + 1} down`} disabled={i === items.length - 1} onClick={() => mv(i, 1)}>↓</button>
                <button type="button" className="abtn sm ghost danger" onClick={() => onChange(items.filter((_, j) => j !== i))}>Remove</button>
              </span>
            </div>
            <Fields fields={f.item} data={it} onChange={(d) => set(i, d)} media={media} idp={`${id}-${i}`} />
          </div>
        );
      })}
      {items.length < max && <button type="button" className="abtn sm" onClick={() => onChange([...items, emptyData(f.item)])}>+ Add item</button>}
    </fieldset>
  );
}
