let badgePhotoImg: HTMLImageElement | null = null;
let badgePhotoLoad: Promise<HTMLImageElement | null> | null = null;

export function getBadgePhotoImg(): HTMLImageElement | null {
  return badgePhotoImg;
}

export function loadBadgePhoto(): Promise<HTMLImageElement | null> {
  if (badgePhotoLoad) return badgePhotoLoad;
  badgePhotoLoad = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      badgePhotoImg = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = '/badge-photo.jpg';
  });
  return badgePhotoLoad;
}
