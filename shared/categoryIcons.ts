// The icons a category or list can have, and the rules that suggest one.
// Names are Lucide's. The server validates against them; the web app maps them
// to components in src/lib/categoryIcons.ts. No Zod here, so the web app can
// import this file.

// Each icon with extra search words. The words in NAME_RULES are searched too.
export const ICON_GROUPS = [
  {
    label: "People",
    icons: {
      user: "me self person",
      users: "group",
      baby: "",
      heart: "love favorite",
      "heart-handshake": "relationship care",
      "hand-heart": "charity volunteer donate",
      handshake: "deal agreement networking",
      "party-popper": "celebrate",
      gift: "",
      cake: "birthday dessert",
      "paw-print": "animal",
      dog: "pet puppy",
      cat: "pet kitten",
    },
  },
  {
    label: "Food and drink",
    icons: {
      utensils: "eat fork knife",
      coffee: "drink mug",
      "cup-soda": "drink juice boba",
      wine: "drink bar",
      beer: "drink bar pub",
      pizza: "",
      apple: "fruit nutrition diet",
      carrot: "vegetable vegan",
      cookie: "snack baking",
      soup: "bowl noodles",
      "chef-hat": "cook kitchen",
      "ice-cream-cone": "dessert sweets",
    },
  },
  {
    label: "Home and places",
    icons: {
      house: "",
      building: "city office",
      store: "shop market",
      school: "campus",
      landmark: "museum government bank",
      church: "faith religion temple",
      "map-pin": "location",
      map: "route",
      bed: "sleep bedroom",
      sofa: "furniture living room",
      lamp: "light decor",
      key: "rent",
      hammer: "build renovation",
      wrench: "fix tools",
      "washing-machine": "laundry chores cleaning",
    },
  },
  {
    label: "Nature",
    icons: {
      leaf: "eco green",
      sprout: "",
      flower: "bloom",
      "tree-pine": "forest park hike",
      sun: "summer weather",
      moon: "night sleep",
      cloud: "weather",
      umbrella: "rain insurance",
      mountain: "hike climbing outdoors",
      waves: "sea beach swim",
      flame: "fire hot",
    },
  },
  {
    label: "Travel",
    icons: {
      plane: "fly",
      car: "drive",
      bus: "transit commute",
      "train-front": "rail subway commute",
      bike: "bicycle cycling",
      ship: "boat cruise",
      tent: "camping",
      luggage: "suitcase packing",
      compass: "explore adventure",
      globe: "world international web",
      fuel: "gas petrol",
    },
  },
  {
    label: "Shopping and money",
    icons: {
      "shopping-bag": "buy store",
      "shopping-cart": "buy",
      shirt: "",
      gem: "jewelry luxury",
      watch: "time accessory",
      glasses: "eyewear",
      package: "delivery box order",
      truck: "delivery moving",
      wallet: "",
      "credit-card": "payment",
      "piggy-bank": "savings",
      receipt: "expense",
      banknote: "cash salary",
      "chart-line": "stocks investing growth",
    },
  },
  {
    label: "Work and study",
    icons: {
      briefcase: "business",
      "file-text": "form",
      folder: "files",
      "clipboard-list": "checklist plan",
      calendar: "date",
      clock: "time routine",
      mail: "email letter",
      phone: "call contact",
      megaphone: "marketing announcement",
      presentation: "meeting slides",
      "graduation-cap": "degree",
      "book-open": "library",
      languages: "translate",
      microscope: "science research lab",
      calculator: "math accounting",
      scale: "law justice weight",
      factory: "manufacturing production business",
    },
  },
  {
    label: "Media and fun",
    icons: {
      tv: "television streaming",
      film: "",
      clapperboard: "production",
      camera: "",
      image: "picture gallery",
      music: "",
      "disc-3": "record club",
      headphones: "listen audio",
      mic: "sing voice recording",
      podcast: "",
      "gamepad-2": "play console",
      dices: "board games",
      puzzle: "hobby",
      ticket: "entertainment theater show",
      palette: "creative paint",
      "notebook-pen": "notes",
      newspaper: "news article",
    },
  },
  {
    label: "Health and sport",
    icons: {
      "heart-pulse": "",
      stethoscope: "doctor checkup",
      pill: "medicine vitamins",
      brain: "mind mental therapy",
      dumbbell: "weights",
      footprints: "walk steps run",
      volleyball: "sport ball team",
      trophy: "win award",
      medal: "win award",
      target: "aim focus",
      scissors: "haircut salon sewing",
    },
  },
  {
    label: "Tech",
    icons: {
      laptop: "computer",
      smartphone: "mobile cell",
      code: "",
      terminal: "console command",
      server: "hosting homelab",
      bot: "",
      cpu: "chip hardware",
      wifi: "internet network",
      printer: "print",
      lock: "security password private",
    },
  },
  {
    label: "General",
    icons: {
      tag: "label",
      list: "",
      "list-checks": "todo tasks",
      shapes: "misc other",
      star: "favorite",
      flag: "important",
      bookmark: "save later",
      archive: "storage box",
      lightbulb: "",
      sparkles: "magic new",
      rocket: "",
      zap: "energy fast electric",
      bell: "reminder",
      recycle: "reuse",
    },
  },
] as const;

type NamesIn<G> = G extends { icons: infer Icons } ? keyof Icons & string : never;
export type IconName = NamesIn<(typeof ICON_GROUPS)[number]>;
type Kind = "category" | "list";

export const ICON_NAMES = ICON_GROUPS.flatMap((g) => Object.keys(g.icons)) as IconName[];
const known = new Set<string>(ICON_NAMES);
export const isIconName = (name: string): name is IconName => known.has(name);

// For a blank or unknown icon, and when no rule fits.
export const fallbackIcon = (kind: Kind): IconName => (kind === "list" ? "list" : "tag");

const LABELS: Partial<Record<IconName, string>> = { tv: "TV", cpu: "CPU", wifi: "Wi-Fi" };

// "heart-handshake" -> "Heart handshake", "disc-3" -> "Disc"
export function iconLabel(name: IconName): string {
  const words = name.replace(/-\d+$/, "").replaceAll("-", " ");
  return LABELS[name] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

// ---- Suggestions ----

// The categories in defaults/categories.json.
const BY_SLUG = new Map<string, IconName>(
  Object.entries({
    friends: "users",
    personal: "user",
    family: "heart-handshake",
    miscellaneous: "shapes",
    shopping: "shopping-bag",
    "shopping-list": "shopping-cart",
    "local-activities": "map-pin",
    "watch-list": "tv",
    food: "utensils",
    "entertainment-list": "ticket",
    wisdom: "lightbulb",
    "education-list": "graduation-cap",
    workout: "dumbbell",
    wardrobe: "shirt",
    health: "heart-pulse",
    car: "car",
    finances: "wallet",
    home: "house",
    "life-admin": "file-text",
    career: "briefcase",
    travel: "plane",
  } satisfies Record<string, IconName>),
);

// Whole words, singular and lowercase. Each word belongs to one icon.
const NAME_RULES: Partial<Record<IconName, string>> = {
  "disc-3": "rave dj vinyl",
  film: "reel movie film cinema",
  clapperboard: "content video youtube filming",
  "notebook-pen": "blog vlog writing journal diary",
  coffee: "coffee cafe tea espresso",
  map: "trip itinerary roadtrip",
  "map-pin": "activity place neighborhood local nearby",
  plane: "travel flight vacation holiday airport",
  utensils: "food recipe restaurant meal cooking dinner lunch",
  "shopping-cart": "grocery supermarket",
  "shopping-bag": "shopping wishlist deal",
  shirt: "clothes outfit wardrobe fashion",
  dumbbell: "gym workout fitness exercise",
  "heart-pulse": "health doctor medical dentist",
  house: "home house apartment",
  sprout: "garden plant seedling",
  wrench: "repair diy maintenance",
  car: "car vehicle auto",
  wallet: "money finance budget bill bank tax",
  briefcase: "work job career office client",
  rocket: "project startup launch",
  code: "code coding programming software dev app",
  bot: "ai robot chatbot automation",
  "graduation-cap": "course class study school learning education",
  "book-open": "book reading novel",
  tv: "watch series show",
  music: "music song playlist concert",
  "gamepad-2": "game gaming",
  camera: "photo photography",
  palette: "art design drawing craft",
  "paw-print": "pet dog cat vet",
  baby: "baby kid child",
  gift: "gift present",
  "party-popper": "party event birthday wedding",
  users: "friend team people",
  "heart-handshake": "family parent",
  "file-text": "admin document paperwork legal visa insurance",
  lightbulb: "idea wisdom quote insight",
  calendar: "calendar schedule",
  trophy: "goal achievement",
};
const BY_WORD = new Map(
  Object.entries(NAME_RULES).flatMap(([icon, words]) => words.split(" ").map((w) => [w, icon as IconName] as const)),
);

// Lowercase words without accents: "Cafés & Bars" -> cafes, bars
const wordsOf = (text: string): string[] =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];

// Looks a word up as written, then as a simple plural.
function iconForWord(word: string): IconName | undefined {
  const forms = [word, word.replace(/ies$/, "y"), word.replace(/es$/, ""), word.replace(/s$/, "")];
  for (const form of forms) {
    const icon = BY_WORD.get(form);
    if (icon) return icon;
  }
}

// The slug, then the first word of the name with a rule, then an icon that two
// or more keywords agree on. One keyword is too weak a signal.
export function suggestIcon({ slug, name, kind, keywords }: { slug?: string; name: string; kind: Kind; keywords: string[] }): IconName {
  const bySlug = slug && BY_SLUG.get(slug);
  if (bySlug) return bySlug;

  for (const word of wordsOf(name)) {
    const icon = iconForWord(word);
    if (icon) return icon;
  }

  const votes = new Map<IconName, number>();
  for (const keyword of keywords) {
    const icons = new Set(wordsOf(keyword).map(iconForWord));
    for (const icon of icons) if (icon) votes.set(icon, (votes.get(icon) ?? 0) + 1);
  }
  let best: IconName | undefined;
  let most = 1;
  for (const [icon, count] of votes) if (count > most) [best, most] = [icon, count];
  return best ?? fallbackIcon(kind);
}

// ---- Search ----

export type IconGroup = { label: string; icons: IconName[] };

const SEARCHABLE = ICON_GROUPS.map((g) => ({
  label: g.label as string,
  icons: Object.entries(g.icons).map(([name, words]) => ({
    name: name as IconName,
    words: wordsOf(`${name} ${g.label} ${words} ${NAME_RULES[name as IconName] ?? ""}`),
  })),
}));

// Icons where every typed word starts one of their words, still in groups.
export function searchIcons(query: string): IconGroup[] {
  const terms = wordsOf(query);
  return SEARCHABLE.map((g) => ({
    label: g.label,
    icons: g.icons.filter((i) => terms.every((t) => i.words.some((w) => w.startsWith(t)))).map((i) => i.name),
  })).filter((g) => g.icons.length > 0);
}
