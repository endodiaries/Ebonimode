/**
 * Photos used by fixed homepage sections, as Cloudinary public ids.
 * Real Ebonímode photographs with the background removed (Cloudinary background
 * removal), shown on flat colour fields like the rest of the site.
 * They become admin-editable with the "site content" screen in Phase 7.
 */
export const HOME_MEDIA = {
  departments: {
    women: { publicId: "site/cutouts/home-women", alt: "Model mid-step in the blue Omi Eko Silk Pant Set", field: "#EE8720" },
    men: { publicId: "site/cutouts/home-men", alt: "Man in the Dele Linen Set", field: "#1D3714" },
  },
  story: {
    publicId: "site/cutouts/home-story",
    alt: "Model holding out a hand-dyed silk handkerchief skirt to show the Lagos skyline artwork",
  },
  /**
   * neimil-style homepage (owner, 13 Dec 2026): real location photographs, chosen by hand.
   * None of these are in the hero, so nothing repeats down the page.
   */
  mosaics: {
    "chronicles-of-africa-eko": [
      { publicId: "IMG_9812", alt: "Model in the green Omi Eko Silk Boubou beside a balcony balustrade", href: "/product/omi-eko-silk-boubou" },
      { publicId: "IMG_9809", alt: "Model mid-kick in the blue Omi Eko Silk Pant Set before grey double doors", href: "/product/omi-eko-silk-pant-set-blue" },
    ],
    "eid-luxe": [
      { publicId: "IMG_9506", alt: "Model in the pink Eid Luxe Boubou with hand-embroidered flowers", href: "/product/eid-luxe-boubou-pink" },
      { publicId: "IMG_9518", alt: "Model in the blue Eid Luxe Boubou", href: "/product/eid-luxe-boubou-blue" },
    ],
  } as Record<string, { publicId: string; alt: string; href: string }[]>,
  /**
   * Collection pages (owner, 15 Dec 2026, after neimil.com): the banner photo behind the name,
   * and the tile on the Collections page. Eid Luxe has no landscape shot yet, so its portrait is cropped.
   */
  collectionPages: {
    "chronicles-of-africa-eko": {
      banner: { publicId: "site/hero/wide-IMG_9817", alt: "Model in the green Eko III Mesh Dress on a balcony", focus: "50% 30%" },
      tile: { publicId: "IMG_9812", alt: "Model in the green Omi Eko Silk Boubou beside a balcony balustrade" },
    },
    "eid-luxe": {
      banner: { publicId: "IMG_9506", alt: "Model in the pink Eid Luxe Boubou with hand-embroidered flowers", focus: "50% 22%" },
      tile: { publicId: "IMG_9518", alt: "Model in the blue Eid Luxe Boubou" },
    },
  } as Record<string, { banner: { publicId: string; alt: string; focus: string }; tile: { publicId: string; alt: string } }>,
  pair: [
    { publicId: "IMG_9817", alt: "Model in a green Eko mesh dress on a balcony", title: "Women", href: "/women", linkLabel: "Shop women" },
    { publicId: "IMG_9852", alt: "Man in the NUR Linen Shirt and Josh Asooke Pants", title: "Men", href: "/men", linkLabel: "Shop men" },
  ],
  statement: { publicId: "site/hero/wide-IMG_9808", alt: "" },
  /**
   * Menswear feature (owner, 14 Dec 2026, replacing the cut-out turntable): location photos of
   * real pieces, none used elsewhere on the homepage. The first is the tall portrait.
   */
  menswear: [
    { publicId: "IMG_9865", alt: "Man on a colonnaded balcony in the peach Dele Linen Set with red woven stripes", name: "Dele Linen Set", href: "/product/dele-linen-set" },
    { publicId: "IMG_9862", alt: "Man in the navy hand-dyed Mani Linen Pant Set before old wooden doors", name: "Mani Linen Pant Set", href: "/product/mani-linen-pant-set" },
    { publicId: "IMG_9869", alt: "Man in the brown Zuri Linen Set on a balcony", name: "Zuri Linen Set", href: "/product/zuri-linen-set" },
  ],
} as const;
