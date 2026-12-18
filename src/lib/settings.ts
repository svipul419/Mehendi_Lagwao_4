// Global site settings (header/footer/contact). Facts below come from the live mehandilagwao.com site.
export type NavLink = { label: string; href: string };
export type Settings = {
  businessName: string;
  tagline: string;
  phone: string;
  email: string;
  whatsapp: string;
  location: string;
  hours: string;
  instagram: string;
  facebook: string;
  youtube: string;
  footerText: string;
  nav: NavLink[];
  navCta: NavLink;
};

export const DEFAULT_SETTINGS: Settings = {
  businessName: "Mehendi Lagwao",
  tagline: "Contemporary Henna Artistry",
  phone: "+91 98185 00471",
  email: "info@mehandilagwao.com",
  whatsapp: "",
  location: "Delhi, India",
  hours: "9 AM – 8 PM, daily",
  instagram: "https://www.instagram.com/mehandi_lagwao",
  facebook: "https://www.facebook.com/mehandilagwaostudio",
  youtube: "https://www.youtube.com/@AmanGuptaArtistVlogger",
  footerText:
    "Rooted in tradition and elevated through artistry, we craft Mehandi experiences that become timeless memories of your most cherished celebrations.",
  nav: [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Portfolio", href: "/portfolio" },
    { label: "Pricing & Booking", href: "/pricing-and-booking" },
    { label: "FAQ", href: "/faq" },
  ],
  navCta: { label: "Enquire now", href: "/contact" },
};

/** Legal links are fixed in code so no editor can remove them from the footer. */
export const LEGAL_LINKS: NavLink[] = [
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Data Protection", href: "/data-protection" },
];
