// Finds your photo. Drop a file named photo.jpg (or .jpeg / .png / .webp) into assets/
// and it appears in the 3D frame and the About panel. Without one, a monogram placeholder
// is shown. assets/photo.* is git-ignored, so the file stays on your machine.
const CANDIDATES = ["assets/photo.jpg", "assets/photo.jpeg", "assets/photo.png", "assets/photo.webp"];

const probe = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img.naturalWidth > 0);
  img.onerror = () => resolve(false);
  img.src = src;
});

/** Resolves to the first photo that loads, or null. `preferred` (profile.photo) is tried first. */
export async function findPhoto(preferred) {
  for (const src of [preferred, ...CANDIDATES].filter(Boolean)) {
    if (await probe(src)) return src;
  }
  return null;
}
