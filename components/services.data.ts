/*
  The Skills Deck's six cards, in one place.

  The deck shows twelve cards across six arms - the same six designs, front
  and back - so there are only six files to fetch, not twelve.
*/

export type Service = {
  id: string;
  title: string;
  image: string;
};

export const SERVICES: Service[] = [
  { id: "uiux", title: "UI/UX Design", image: "/services/ui-ux.webp" },
  { id: "graphic", title: "Graphic Design", image: "/services/graphic-design.webp" },
  { id: "brand", title: "Brand Building", image: "/services/brand-building.webp" },
  { id: "video", title: "Video Production", image: "/services/video-production.webp" },
  { id: "website", title: "Website Development", image: "/services/website-development.webp" },
  { id: "product", title: "Product Design", image: "/services/product-design.webp" },
];
