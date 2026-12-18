import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Sections from "@/components/site/Sections";
import { getPage, getSettings } from "@/lib/cms";
import { getUser } from "@/lib/auth";
import { verifyPreviewToken } from "@/lib/preview";
import { cleanContent } from "@/lib/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Draft preview", robots: { index: false, follow: false } };

/** Saved draft of a page: visible to signed-in staff, or to anyone holding an unexpired signed review link (?t=). */
export default async function Preview({ params, searchParams }: PageProps<"/preview/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const t = (await searchParams).t;
  const staff = await getUser();
  if (!staff && !verifyPreviewToken(id, typeof t === "string" ? t : undefined)) {
    if (t) return <p className="notfound">This review link has expired. Ask the team for a new one.</p>;
    redirect("/admin/login");
  }
  let page;
  try {
    page = getPage(id);
  } catch {
    notFound();
  }
  const content = cleanContent(JSON.parse(page.draft_json));
  return (
    <>
      <div className="preview-bar" role="status">
        <span>Draft preview of <strong>{page.path}</strong> (v{page.draft_version}) — not visible to the public until published.</span>
        {staff && <Link href={`/admin/pages/${page.id}`}>Back to editor</Link>}
      </div>
      <Sections sections={content.sections} settings={getSettings()} path={page.path} query={{}} />
    </>
  );
}
