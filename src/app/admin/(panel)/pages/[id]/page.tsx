import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPage, getPublished, listRevisions } from "@/lib/cms";
import { listMedia } from "@/lib/media";
import { pendingJob } from "@/lib/schedule";
import { can } from "@/lib/perms";
import { fmt } from "@/lib/format";
import type { PageContent } from "@/lib/sections";
import Editor from "./Editor";

export default async function EditPage({ params }: PageProps<"/admin/pages/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  let page;
  try {
    page = getPage(id);
  } catch {
    notFound();
  }
  const art = fs.readdirSync(path.join(process.cwd(), "public", "art")).filter((f) => f.endsWith(".svg"))
    .map((f) => ({ url: `/art/${f}`, label: `Placeholder art · ${f}` }));
  const all = listMedia();
  const media = all.filter((m) => m.kind === "image").map((m) => ({ url: `/media/${m.file}`, label: `${m.alt} (${m.original_name})` }));
  const videos = all.filter((m) => m.kind === "video").map((m) => ({ url: `/media/${m.file}`, label: `${m.alt} (${m.original_name})` }));
  const job = pendingJob(id);
  const canEdit = can(user, "page.edit") && (!page.protected || can(user, "page.protected"));
  return (
    <Editor
      key={`${page.draft_version}:${page.draft_status}:${page.published_from_version}:${page.published_revision_id}`}
      page={{ id: page.id, path: page.path, title: page.title, isProtected: !!page.protected }}
      initial={JSON.parse(page.draft_json) as PageContent}
      version={page.draft_version}
      status={page.draft_status}
      unpublished={page.published_from_version !== page.draft_version}
      everPublished={!!page.published_revision_id}
      lastEdit={fmt(page.updated_at) + (page.updated_by_name ? ` by ${page.updated_by_name}` : "")}
      canEdit={canEdit}
      canPublish={can(user, "page.publish")}
      canRestore={can(user, "page.restore")}
      images={[...media, ...art]}
      videos={videos}
      live={page.published_revision_id ? getPublished(page.path)?.content ?? null : null}
      schedule={job ? { runAt: job.run_at, version: job.draft_version } : null}
      revisions={listRevisions(id).map((r) => ({
        id: r.id, number: r.number, at: fmt(r.published_at), by: r.by ?? r.note ?? "", live: r.id === page.published_revision_id,
      }))}
    />
  );
}
