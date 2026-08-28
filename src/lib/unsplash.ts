export type UnsplashImage = {
  id: string;
  thumbUrl: string;
  fullUrl: string;
  linkHtml: string;
  userName: string;
};

const DEFAULT_IMAGES: UnsplashImage[] = [
  { id: "1", thumbUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400", fullUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600", linkHtml: "https://unsplash.com", userName: "Unsplash" },
  { id: "2", thumbUrl: "https://images.unsplash.com/photo-1490735891913-40897cdaafd1?w=400", fullUrl: "https://images.unsplash.com/photo-1490735891913-40897cdaafd1?w=1600", linkHtml: "https://unsplash.com", userName: "Unsplash" },
  { id: "3", thumbUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=400", fullUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1600", linkHtml: "https://unsplash.com", userName: "Unsplash" },
  { id: "4", thumbUrl: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=400", fullUrl: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1600", linkHtml: "https://unsplash.com", userName: "Unsplash" },
  { id: "5", thumbUrl: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=400", fullUrl: "https://images.unsplash.com/photo-1501785888041-af3ef285b790?w=1600", linkHtml: "https://unsplash.com", userName: "Unsplash" },
  { id: "6", thumbUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400", fullUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1600", linkHtml: "https://unsplash.com", userName: "Unsplash" },
];

export async function fetchUnsplashImages(query = "nature"): Promise<UnsplashImage[]> {
  const key = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY || process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return DEFAULT_IMAGES;
  try {
    const res = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=9&orientation=landscape`, {
      headers: { Authorization: `Client-ID ${key}` },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return DEFAULT_IMAGES;
    const data = await res.json();
    return (data.results as any[]).map((r) => ({
      id: r.id,
      thumbUrl: r.urls.small,
      fullUrl: r.urls.regular,
      linkHtml: r.links.html,
      userName: r.user.name,
    }));
  } catch {
    return DEFAULT_IMAGES;
  }
}
