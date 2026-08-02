import { useState, useEffect } from 'react';
import { Image as ImageIcon, Loader2 } from 'lucide-react';

// In-memory cache across component mounts so we don't re-fetch the same location
const locationCache = {};

/**
 * Fetch 3-4 real photos from Wikimedia Commons & Wikipedia for a specific place.
 */
async function fetchPlacePhotos(placeName) {
  if (!placeName) return [];
  const key = placeName.toLowerCase().trim();
  if (locationCache[key]) return locationCache[key];

  const photos = [];

  try {
    // Strategy 1: Wikimedia Commons search for the specific place name
    const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(placeName)}&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=600&format=json&origin=*`;
    const res = await fetch(commonsUrl);
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});

    for (const p of pages) {
      const imgInfo = p.imageinfo?.[0];
      if (imgInfo) {
        const url = imgInfo.thumburl || imgInfo.url;
        // Filter out logos, maps, icons, flags, svgs
        if (
          url &&
          /\.(jpg|jpeg|png)$/i.test(url) &&
          !/(flag|logo|icon|map|coat|emblem|svg|symbol)/i.test(url)
        ) {
          photos.push(url);
        }
      }
      if (photos.length >= 4) break;
    }
  } catch (e) {
    console.warn('Commons fetch error for:', placeName, e);
  }

  // Strategy 2: If < 3 photos found, fallback to Unsplash Source per-place search
  if (photos.length < 3) {
    const q = encodeURIComponent(placeName.replace(/[^a-zA-Z0-9\s]/g, ''));
    const unsplashPhotos = [
      `https://source.unsplash.com/600x400/?${q},landmark`,
      `https://source.unsplash.com/600x400/?${q},tourism`,
      `https://source.unsplash.com/600x400/?${q},place`,
      `https://source.unsplash.com/600x400/?${q}`,
    ];
    for (const u of unsplashPhotos) {
      if (!photos.includes(u)) photos.push(u);
      if (photos.length >= 4) break;
    }
  }

  const result = photos.slice(0, 4);
  locationCache[key] = result;
  return result;
}

export default function LocationImageGallery({ placeName, title = 'Real Location Photos' }) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!placeName) return;
    let isMounted = true;
    setLoading(true);

    fetchPlacePhotos(placeName).then(urls => {
      if (isMounted) {
        setPhotos(urls);
        setLoading(false);
      }
    });

    return () => { isMounted = false; };
  }, [placeName]);

  if (!placeName) return null;

  return (
    <div className="mt-2.5 pt-2 border-t border-white/5 space-y-1.5">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
        <ImageIcon className="w-3 h-3 text-cyan-400" />
        {title} — {placeName}
      </p>

      {loading ? (
        <div className="flex items-center gap-2 text-[11px] text-slate-400 py-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
          Fetching live web photos for {placeName}...
        </div>
      ) : photos.length === 0 ? null : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {photos.map((imgUrl, i) => (
            <div
              key={i}
              className="h-16 rounded-lg overflow-hidden border border-white/10 bg-slate-950 group relative"
            >
              <img
                src={imgUrl}
                alt={`${placeName} photo ${i + 1}`}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                onError={(e) => {
                  // Fallback if image fails to load
                  e.target.src = `https://source.unsplash.com/600x400/?${encodeURIComponent(placeName)},place&sig=${i}`;
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
