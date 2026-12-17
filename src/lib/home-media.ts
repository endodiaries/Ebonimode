/**
 * Photos used by fixed homepage sections, as Cloudinary public ids.
 * Real Ebonímode photographs with the background removed (Cloudinary background
 * removal), shown on flat colour fields like the rest of the site.
 * They become admin-editable with the "site content" screen in Phase 7.
 */
export type BannerPhoto = { wide: string; portrait: string; alt: string };

export const HOME_MEDIA = {
  departments: {
    women: { publicId: "site/cutouts/home-women", alt: "Model mid-step in the blue Omi Eko Silk Pant Set", field: "#EE8720" },
    men: { publicId: "site/cutouts/home-men", alt: "Man in the Dele Linen Set", field: "#1D3714" },
  },
  /** Our story (owner, 17 Dec 2026: the studio shoot, full body; was IMG_9819). */
  story: {
    publicId: "site/story/studio-woven-coat",
    alt: "Model in a long hand-woven striped coat over a chevron skirt and white top",
  },
  /**
   * neimil-style homepage (owner, 13 Dec 2026): real location photographs, chosen by hand.
   * Full-body photos only (owner, 15 Dec 2026); none is in the hero, so nothing repeats down the page.
   */
  mosaics: {
    "chronicles-of-africa-eko": [
      { publicId: "IMG_9825", alt: "Model in the blue Eja Eko Silk Boubou under a stone archway", href: "/product/eja-eko-silk-boubou" },
      { publicId: "IMG_9822", alt: "Model in the Eko I Ayo Silk Handkerchief Skirt in a pink brick archway", href: "/product/eko-i-ayo-silk-handkerchief-skirt" },
    ],
    "eid-luxe": [
      { publicId: "IMG_9506", alt: "Model in the pink Eid Luxe Boubou with hand-embroidered flowers", href: "/product/eid-luxe-boubou-pink" },
      { publicId: "IMG_9518", alt: "Model in the blue Eid Luxe Boubou", href: "/product/eid-luxe-boubou-blue" },
    ],
  } as Record<string, { publicId: string; alt: string; href: string }[]>,
  /**
   * Page banners (owner, 15 Dec 2026: full-body photos only). Larger screens show the wide
   * version whole (the photo with its background extended); phones show the portrait whole.
   */
  banners: {
    women: { wide: "site/hero/wide-IMG_9823", portrait: "IMG_9823", alt: "Model in the Eko I Ayo Silk Handkerchief Skirt in a pink brick archway" },
    men: { wide: "site/hero/wide-IMG_7441", portrait: "IMG_7441", alt: "Man in a hand-dyed navy shirt and white trousers before wooden lattice doors" },
    shop: { wide: "site/hero/wide-IMG_9805", portrait: "IMG_9805", alt: "Model in a blue and white hand-dyed piece in a brick archway hung with ivy" },
    impact: { wide: "site/hero/wide-IMG_9856", portrait: "IMG_9856", alt: "Man in the Yemi Linen Shirt and striped trousers before an arched door" },
    about: { wide: "site/hero/wide-IMG_9828", portrait: "IMG_9828", alt: "Model in the blue Eja Eko Silk Boubou against a stone wall" },
    "chronicles-of-africa-eko": { wide: "site/hero/wide-IMG_9827", portrait: "IMG_9827", alt: "Model in the blue Eja Eko Silk Boubou under stone arches" },
    "eid-luxe": { wide: "site/hero/wide-IMG_9518", portrait: "IMG_9518", alt: "Model in the blue Eid Luxe Boubou" },
  } as Record<string, BannerPhoto>,
  /**
   * Category page banners (owner, 16 Dec 2026, after neimil.com), keyed by category slug: a
   * full-body photo of that kind of piece (head to feet). A category without one uses the Shop all photo.
   */
  categoryBanners: {
    dresses: { wide: "site/hero/wide-IMG_9814", portrait: "IMG_9814", alt: "Model in a flowing green silk piece on a balcony" },
    skirts: { wide: "site/hero/wide-IMG_9823", portrait: "IMG_9823", alt: "Model in the Eko I Ayo Silk Handkerchief Skirt in a pink brick archway" },
    "women-tops": { wide: "site/hero/wide-IMG_9808", portrait: "IMG_9808", alt: "Model in a blue hand-dyed shirt and trousers before a black door" },
    "women-trousers": { wide: "site/hero/wide-IMG_9808", portrait: "IMG_9808", alt: "Model in a blue hand-dyed shirt and trousers before a black door" },
    "men-shirts": { wide: "site/hero/wide-IMG_9856", portrait: "IMG_9856", alt: "Man in the Yemi Linen Shirt and striped trousers before an arched door" },
    "men-trousers": { wide: "site/hero/wide-IMG_9845", portrait: "IMG_9845", alt: "Man in a white shirt and white trousers before lattice doors" },
  } as Record<string, BannerPhoto>,
  /** The tile for each collection on the Collections page. */
  collectionTiles: {
    "chronicles-of-africa-eko": { publicId: "IMG_9812", alt: "Model in the green Omi Eko Silk Boubou beside a balcony balustrade" },
    "eid-luxe": { publicId: "IMG_9506", alt: "Model in the pink Eid Luxe Boubou with hand-embroidered flowers" },
  } as Record<string, { publicId: string; alt: string }>,
  pair: [
    { publicId: "IMG_9818", alt: "Model in a green Eko mesh dress on a balcony", title: "Women", href: "/women", linkLabel: "Shop women" },
    { publicId: "IMG_9852", alt: "Man in the NUR Linen Shirt and Josh Asooke Pants", title: "Men", href: "/men", linkLabel: "Shop men" },
  ],
  statement: { publicId: "site/statement/banner-studio-leaf-top", alt: "" }, // owner, 17 Dec 2026 (was site/hero/wide-IMG_7462)
  /**
   * Menswear feature (owner, 14 Dec 2026, replacing the cut-out turntable): full-body location
   * photos of real pieces, none used elsewhere on the homepage. The first is the tall portrait.
   */
  menswear: [
    { publicId: "IMG_9864", alt: "Man leaning on a balcony balustrade in the peach Dele Linen Set with red woven stripes", name: "Dele Linen Set", href: "/product/dele-linen-set" },
    { publicId: "IMG_9861", alt: "Man in the navy hand-dyed Mani Linen Pant Set before arched double doors", name: "Mani Linen Pant Set", href: "/product/mani-linen-pant-set" },
    { publicId: "IMG_9868", alt: "Man in the brown Zuri Linen Set on a balcony", name: "Zuri Linen Set", href: "/product/zuri-linen-set" },
  ],
} as const;
