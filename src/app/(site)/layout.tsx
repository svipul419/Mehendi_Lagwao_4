import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import ScrollFX from "@/components/site/ScrollFX";
import { getSettings } from "@/lib/static-site";

export const dynamic = "force-dynamic";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  const s = getSettings();
  return (
    <>
      {/* before first paint: "motion" lets CSS hold reveal targets in their start state (never without script or for
          reduced motion); the 4s fallback reveals content if scripts never start */}
      <script dangerouslySetInnerHTML={{ __html: "var d=document.documentElement;if(!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('motion');setTimeout(function(){if(!d.classList.contains('fx'))d.classList.remove('motion')},4000)" }} />
      <a href="#main" className="skip">Skip to content</a>
      <Header name={s.businessName} nav={s.nav} cta={s.navCta} phone={s.phone} />
      <main id="main">{children}</main>
      <Footer s={s} />
      <ScrollFX />
    </>
  );
}
