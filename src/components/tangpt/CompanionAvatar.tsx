import { useMediaUrls, usePublishedPersonas } from "@/lib/tangpt-personas";

/** Character portrait for chat lists; falls back to the first letter of the name. */
export function CompanionAvatar({ name, slug, size = "small" }: { name: string; slug: string | null | undefined; size?: "small" | "tiny" }) {
  const personas = usePublishedPersonas();
  const persona = slug ? (personas ?? []).find((p) => p.slug === slug) : undefined;
  const src = persona ? (persona.vidu_avatar_image_url ? [persona.vidu_avatar_image_url] : persona.gallery_urls.slice(0, 1)) : [];
  const [img] = useMediaUrls(src);
  return <div className={`avatar-orbit ${size} shrink-0`}>
    {img ? <img src={img} alt="" className="avatar-photo" /> : <span>{name[0]}</span>}
  </div>;
}
