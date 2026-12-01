// The catalog shows availability, not exact quantities. Available items are assigned 10 demo units;
// sold-out products are set to 0.
const perfumes = [
  {
    name: "Aesthetic Chaos",
    slug: "aesthetic-chaos",
    notePyramid: {
      top: ["Saffron"],
      middle: ["Agarwood", "Bulgarian Rose"],
      base: ["Tonka bean", "Sugar Cane", "Amber", "White Musk"],
    },
    stock: 0,
  },
  {
    name: "Aroma",
    slug: "aroma",
    notePyramid: {
      top: ["Grapefruit"],
      middle: ["Ginger", "Cardamom"],
      base: ["Amber", "Tobacco", "Cedar"],
    },
    stock: 1,
  },
  {
    name: "Aromatic Pulse",
    slug: "aromatic-pulse",
    notePyramid: {
      top: ["Apple", "Ginger", "Bergamot"],
      middle: ["Sage", "Juniper Berries", "Geranium"],
      base: ["Amberwood", "Tonka Bean", "Cedar", "Vetiver", "Olibanum"],
    },
    stock: 1,
  },
  {
    name: "Bloomy Whisper",
    slug: "bloomy-whisper",
    notePyramid: {
      top: ["Pear", "Pink Pepper", "Orange Blossom"],
      middle: ["Coffee", "Jasmine", "Bitter Almonds"],
      base: ["Vanilla", "Cashmere Wood", "Cedar"],
    },
    stock: 1,
  },
  {
    name: "Eternal Elegance",
    slug: "eternal-elegance",
    notePyramid: {
      top: ["lavender", "Mandrin orange"],
      middle: ["Orange Blossom", "Jasmine"],
      base: ["Musk", "Cedar", "Vanila"],
    },
    stock: 1,
  },
  {
    name: "Golden Amber",
    slug: "golden-amber",
    notePyramid: {
      top: ["Lavender", "Mint"],
      middle: ["Vanilla", "Benzoin"],
      base: ["Honey", "Tonka Bean", "Tobacco"],
    },
    stock: 1,
  },
  {
    name: "Midnight Cigar",
    slug: "midnight-cigar",
    notePyramid: {
      top: ["Spices"],
      middle: ["Tobacco", "Whiskey"],
      base: ["Vanilla", "Amber"],
    },
    stock: 1,
  },
  {
    name: "Obsidian Smoke",
    slug: "obsidian-smoke",
    notePyramid: {
      top: ["Amber", "Oud"],
      middle: ["Roses", "Vanilla"],
      base: ["Leather", "Wood"],
    },
    stock: 0,
  },
  {
    name: "Ruby Seduction",
    slug: "ruby-seduction",
    notePyramid: {
      top: ["Wood", "Amber"],
      middle: ["Warm Spices"],
      base: ["Yasmine"],
    },
    stock: 1,
  },
  {
    name: "Silver Mist",
    slug: "silver-mist",
    notePyramid: {
      top: ["Lemon", "Bergamot"],
      middle: ["Star Anise", "Olive Blossom", "Guaiac"],
      base: ["Wood Leather", "tonka bean", "tobacco"],
    },
    stock: 1,
  },
  {
    name: "Sugar Kiss",
    slug: "sugar-kiss",
    notePyramid: {
      top: ["Almond", "Coffee", "Lemon"],
      middle: ["Jasmine Sambac", "Orris", "Bulgarian Rose", "Orange Blossom"],
      base: ["Sandal Wood", "Tonka Bean", "Cacao", "Cinnamon", "Cedar"],
    },
    stock: 1,
  },
  {
    name: "Summer Passion",
    slug: "summer-passion",
    notePyramid: {
      top: ["Bergamot"],
      middle: ["Coconut"],
      base: ["Tonka Bean"],
    },
    stock: 1,
  },
  {
    name: "Sweet Amber",
    slug: "sweet-amber",
    notePyramid: {
      top: ["Bergamot"],
      middle: ["Iris", "Chestnut"],
      base: ["Whiskey", "Woody", "Amber"],
    },
    stock: 1,
  },
  {
    name: "Sweet Ash",
    slug: "sweet-ash",
    notePyramid: {
      top: ["Tobacco"],
      middle: ["Vanilla", "Cacao"],
      base: ["Woody", "Dried Fruits"],
    },
    stock: 1,
  },
  {
    name: "Vanilla Orchid",
    slug: "vanilla-orchid",
    notePyramid: {
      top: ["Coconut", "White Peach"],
      middle: ["Tiare Flower", "Ylang-Ylang", "Jasmine"],
      base: ["Madagascar Vanilla", "White Musk", "Woody Notes"],
    },
    stock: 0,
  },
  {
    name: "Venzero",
    slug: "venzero",
    notePyramid: {
      top: ["Lemon", "Green Apple", "Mint"],
      middle: ["Tonka Bean", "Geranium"],
      base: ["Cedar", "Vetiver", "Vanilla", "Oakmoss"],
    },
    stock: 1,
  },
  {
    name: "Violet Bloom",
    slug: "violet-bloom",
    notePyramid: {
      top: ["Rose"],
      middle: ["Musk"],
      base: ["Jasmine"],
    },
    stock: 0,
  },
];

module.exports = perfumes.map((perfume) => {
  const scentNotes = [
    ...perfume.notePyramid.top,
    ...perfume.notePyramid.middle,
    ...perfume.notePyramid.base,
  ];
  const notesText = [
    `Top: ${perfume.notePyramid.top.join(", ")}`,
    `Middle: ${perfume.notePyramid.middle.join(", ")}`,
    `Base: ${perfume.notePyramid.base.join(", ")}`,
  ].join(". ");

  return {
    name: perfume.name,
    description: `${perfume.name} fragrance. ${notesText}.`,
    price: 600,
    stock: perfume.stock === 0 ? 0 : 10,
    scentNotes,
    notePyramid: perfume.notePyramid,
    fragranceFamilies: [],
    imageUrl: "",
    isActive: true,
    sourceUrl: `https://mysta.store/products/${perfume.slug}`,
  };
});
