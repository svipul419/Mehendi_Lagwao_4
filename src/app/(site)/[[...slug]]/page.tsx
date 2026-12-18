import type { Metadata } from "next";
import { ViewTransition } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import Sections from "@/components/site/Sections";
import { getPublished, getSettings } from "@/lib/cms";
import { findRedirect } from "@/lib/redirects";

// shortcut: rendered per request straight from SQLite (microseconds); add revalidatePath-on-publish caching when traffic needs it.
export const dynamic = "force-dynamic";

const toPath = (slug?: string[]) => "/" + (slug ?? []).map(decodeURIComponent).join("/");
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 120);

export async function generateMetadata({ params }: PageProps<"/[[...slug]]">): Promise<Metadata> {
  const page = getPublished(toPath((await params).slug));
  if (!page) return {};
  const { seo } = page.content;
  return {
    title: seo.title || page.title,
    description: seo.description || undefined,
    alternates: { canonical: page.path },
    robots: seo.noindex ? { index: false, follow: true } : undefined,
    openGraph: { title: seo.title || page.title, description: seo.description || undefined, url: page.path, siteName: "Mehendi Lagwao", type: "website" },
  };
}

export default async function Page({ params, searchParams }: PageProps<"/[[...slug]]">) {
  const path = toPath((await params).slug);
  const page = getPublished(path);
  if (!page) {
    const to = findRedirect(path);
    if (to) permanentRedirect(to);
    notFound();
  }
  const q = await searchParams;
  const settings = getSettings();
  const jsonLd = path === "/" && {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.businessName,
    description: settings.tagline,
    telephone: settings.phone,
    email: settings.email,
    address: { "@type": "PostalAddress", addressLocality: "Delhi", addressCountry: "IN" },
    openingHours: "Mo-Su 09:00-20:00",
    sameAs: [settings.instagram, settings.facebook, settings.youtube].filter(Boolean),
  };
  return (
    <>
      {jsonLd && (
        // JSON-LD; "<" escaped so content can never close the script tag.
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      )}
      {/* All public pages share this route, so keying by path makes React crossfade old → new content on navigation. */}
      <ViewTransition key={path} name="page-content" share="auto" enter="auto" default="none">
        <div>
          <Sections sections={page.content.sections} settings={settings} path={path} query={{ service: first(q.service), design: first(q.design) }} />
        </div>
      </ViewTransition>
    </>
  );
}
