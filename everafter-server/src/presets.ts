/**
 * Curated celebration presets.
 *
 * These are served to the client by GET /api/design/options so the editor and
 * the public card agree on the same vocabulary. Photo looks/frames are also
 * applied server-side by uploads.ts when a display URL is generated.
 */

export type Look = { id: string; name: string; note: string; effects: string[] };
export const LOOKS: Look[] = [
  { id: "original", name: "True to you", note: "No filter, just the moment.", effects: [] },
  { id: "golden", name: "Golden hour", note: "Warm light and a little glow.", effects: ["saturation:18", "contrast:8", "brightness:6"] },
  { id: "warm", name: "Softly warm", note: "A gentle hug of colour.", effects: ["saturation:12", "contrast:4", "brightness:3"] },
  { id: "soft", name: "Cloud soft", note: "Airy, quiet and tender.", effects: ["saturation:-12", "contrast:-8", "brightness:6"] },
  { id: "film", name: "Old film", note: "A roll of memories from 1998.", effects: ["sepia:18", "contrast:12", "saturation:-6"] },
  { id: "bw", name: "Just us", note: "Black and white, all feeling.", effects: ["grayscale"] },
  { id: "sepia", name: "Tea-stained", note: "Like a letter kept in a drawer.", effects: ["sepia:45"] },
  { id: "dreamy", name: "Daydream", note: "Soft light with a faraway glow.", effects: ["brightness:8", "saturation:8"] },
  { id: "vintage", name: "Vintage soul", note: "Faded colour, warm shadows.", effects: ["sepia:28", "contrast:-10", "saturation:-18"] },
];

export type Frame = { id: string; name: string; note: string; border?: string; radius?: number };
export const FRAMES: Frame[] = [
  { id: "none", name: "Bare", note: "Let the photo breathe." },
  { id: "polaroid", name: "Polaroid", note: "A thick cream border, ready for a caption.", border: "22px_solid_rgb:fffdf7" },
  { id: "postcard", name: "Postcard", note: "A slim paper edge, sent with love.", border: "12px_solid_rgb:fffdf7" },
  { id: "taped", name: "Taped in", note: "Scrapbook edges with room for washi tape.", border: "10px_solid_rgb:fff6e9" },
  { id: "rounded", name: "Soft corners", note: "Rounded, modern and gentle.", radius: 36 },
  { id: "filmstrip", name: "Filmstrip", note: "Dark cinematic edges.", border: "12px_solid_rgb:171412", radius: 4 },
];

export const lookEffects = (id?: string) => LOOKS.find(l => l.id === id)?.effects ?? [];
export const frameStyle = (id?: string) => FRAMES.find(f => f.id === id) ?? FRAMES[0];

export type Theme = { id: string; name: string; note: string; accent: string; ink: string; paper: string; dark: boolean };
export const THEMES: Theme[] = [
  { id: "romantic-pink", name: "Romantic pink", note: "Blush, ink and a little shimmer.", accent: "#d97b93", ink: "#43262d", paper: "#fff7f4", dark: false },
  { id: "golden-hour", name: "Golden hour", note: "Sunlight on the last page of a letter.", accent: "#c08a3e", ink: "#3f2e1a", paper: "#fffaf0", dark: false },
  { id: "sage-whisper", name: "Sage whisper", note: "Quiet green, like a garden at dusk.", accent: "#75927a", ink: "#2f3a2f", paper: "#f7faf3", dark: false },
  { id: "lavender-dream", name: "Lavender dream", note: "Dusty violet and slow evenings.", accent: "#8e77b5", ink: "#332a44", paper: "#faf7ff", dark: false },
  { id: "ocean-breeze", name: "Ocean breeze", note: "Sea glass, salt and open windows.", accent: "#4f8fa4", ink: "#1f3540", paper: "#f3fafc", dark: false },
  { id: "terracotta-sunset", name: "Terracotta sunset", note: "Clay, marigold and warm hands.", accent: "#b96a4b", ink: "#3d251d", paper: "#fff7f1", dark: false },
  { id: "midnight-stars", name: "Midnight stars", note: "For the memories that glow after dark.", accent: "#9aa9d6", ink: "#eef1ff", paper: "#151b30", dark: true },
  { id: "ivory-classic", name: "Ivory classic", note: "Cream paper and timeless ink.", accent: "#8a765d", ink: "#3a342c", paper: "#fdfaf3", dark: false },
];

export const OCCASIONS = [
  { id: "birthday", label: "Birthday", emoji: "🎂", note: "Cake, candles and one more year of you." },
  { id: "anniversary", label: "Anniversary", emoji: "💞", note: "A map of every year together." },
  { id: "wedding", label: "Wedding", emoji: "💍", note: "The beginning of a shared forever." },
  { id: "valentine", label: "Valentine's Day", emoji: "💌", note: "A love letter with photographs." },
  { id: "mothers-day", label: "Mother's Day", emoji: "🌷", note: "For the person who made home a feeling." },
  { id: "fathers-day", label: "Father's Day", emoji: "🌿", note: "For every quiet, steady thing he did." },
  { id: "friendship", label: "Friendship", emoji: "🫶", note: "The family we chose." },
  { id: "graduation", label: "Graduation", emoji: "🎓", note: "The tassel was worth the hassle." },
  { id: "new-baby", label: "New baby", emoji: "🍼", note: "Tiny hands, enormous love." },
  { id: "congratulations", label: "Congratulations", emoji: "🎉", note: "For the news worth dancing about." },
  { id: "thank-you", label: "Thank you", emoji: "🌻", note: "A proper thank you, with pictures." },
  { id: "just-because", label: "Just because", emoji: "✨", note: "No occasion needed. Only love." },
  { id: "diwali", label: "Diwali", emoji: "🪔", note: "Light, sweets and everyone home." },
  { id: "raksha-bandhan", label: "Raksha Bandhan", emoji: "🧵", note: "Threads, teasing and lifelong loyalty." },
  { id: "christmas", label: "Christmas", emoji: "🎄", note: "Warm rooms and colder nights." },
  { id: "in-memory", label: "In memory", emoji: "🕯️", note: "A gentle place to keep what remains." },
];

export const LAYOUTS = [
  { id: "editorial", name: "Editorial", note: "Magazine spacing, big type, calm rhythm." },
  { id: "storybook", name: "Storybook", note: "A page-by-page walk through the memories." },
  { id: "collage", name: "Collage", note: "Overlapping photos, tape and handwritten notes." },
  { id: "minimal", name: "Minimal", note: "One photograph at a time, with room to feel." },
];

export const GALLERY_STYLES = [
  { id: "masonry", name: "Masonry", note: "Photos settle into a soft, uneven wall." },
  { id: "grid", name: "Grid", note: "Orderly, like a carefully kept album." },
  { id: "filmstrip", name: "Filmstrip", note: "A scrolling roll of everyone's best angles." },
  { id: "scrapbook", name: "Scrapbook", note: "Tilted prints, tape and little captions." },
  { id: "carousel", name: "Carousel", note: "One memory at a time, full screen." },
];

export const REVEALS = [
  { id: "envelope", name: "Envelope", note: "The card slides out of a wax-sealed envelope." },
  { id: "curtain", name: "Curtain", note: "A soft curtain draws back on the celebration." },
  { id: "petals", name: "Petals", note: "Flower petals drift away to reveal the greeting." },
  { id: "none", name: "Straight in", note: "No ceremony. Just open the card." },
];

export const DECOR = {
  tapes: [
    { id: "none", name: "No tape", note: "Clean edges." },
    { id: "washi-pink", name: "Blush washi", note: "A translucent pink strip." },
    { id: "washi-gold", name: "Gold washi", note: "A little shimmer on the corners." },
    { id: "lace", name: "Lace", note: "A scalloped paper edge." },
    { id: "hearts", name: "Heart tape", note: "Tiny hearts along the seam." },
  ],
  corners: [
    { id: "soft", name: "Soft", note: "Rounded corners." },
    { id: "deckle", name: "Deckle", note: "Torn handmade-paper edge." },
    { id: "scallop", name: "Scallop", note: "A scalloped, postcard feel." },
  ],
  papers: [
    { id: "none", name: "Smooth", note: "Clean digital paper." },
    { id: "linen", name: "Linen", note: "A subtle woven texture." },
    { id: "rice", name: "Rice paper", note: "Speckled and softly fibrous." },
    { id: "watercolor", name: "Watercolour", note: "A faint wash of pigment." },
  ],
};

export const STICKER_GROUPS = [
  { id: "love", label: "Love", items: ["💗", "💌", "💐", "🫶", "💞", "🕊️", "💍", "🌹"] },
  { id: "celebration", label: "Celebration", items: ["🎉", "🎂", "🎈", "🥂", "✨", "🎁", "🎊", "🪔"] },
  { id: "nature", label: "Nature", items: ["🌻", "🌷", "🍃", "🌙", "⭐", "🌊", "🌿", "🍂"] },
  { id: "keepsake", label: "Keepsake", items: ["📷", "✉️", "🕰️", "🎞️", "📖", "🪶", "🧵", "🕯️"] },
  { id: "playful", label: "Playful", items: ["😊", "🥳", "😭", "🤍", "🫂", "🐾", "☕", "🍰"] },
];

export const FONTS = [
  { id: "serif", name: "Classic serif", stack: "Georgia, 'Times New Roman', serif", note: "Letters, literature and slow reading." },
  { id: "handwritten", name: "Handwritten", stack: "'Segoe Script', 'Bradley Hand', cursive", note: "For the parts that feel spoken." },
  { id: "sans", name: "Modern sans", stack: "'Inter', 'Helvetica Neue', Arial, sans-serif", note: "Clean, young and easy to read." },
];

export const ANIMATIONS = [
  { id: "off", name: "Still", note: "No motion. Gentle on the eyes." },
  { id: "subtle", name: "Subtle", note: "A slow drift of petals and reveal." },
  { id: "full", name: "Full celebration", note: "Petals, confetti and a little magic." },
];

/**
 * Ambient moods are synthesised in the browser (no audio files, no third-party
 * requests). The ids are all the server stores, which keeps the card portable.
 */
export const MUSIC_TRACKS = [
  { id: "none", name: "No music", note: "A quiet card." },
  { id: "music-box", name: "Music box", note: "A slow, tiny lullaby." },
  { id: "twilight", name: "Twilight", note: "Warm, breathing chords." },
  { id: "seaside", name: "Seaside", note: "Airy arpeggios, like open windows." },
  { id: "starlight", name: "Starlight", note: "A sparse, glittering drift." },
];

export const GREETING_STARTERS: Record<string, { eyebrow: string; headline: string; subtitle: string }[]> = {
  birthday: [
    { eyebrow: "Happy birthday", headline: "Another year of you", subtitle: "And somehow the world got luckier again." },
    { eyebrow: "Today is yours", headline: "Make a wish, then another", subtitle: "We'll be here, holding the cake and the camera." },
    { eyebrow: "One more candle", headline: "You, exactly as you are", subtitle: "Loved yesterday, today and all the birthdays after." },
  ],
  anniversary: [
    { eyebrow: "Still choosing each other", headline: "Every year, a little more", subtitle: "A collection of ordinary days that became a life." },
    { eyebrow: "Us, then and now", headline: "The best decision I keep making", subtitle: "Here's to the laughter, the quiet, and the after." },
  ],
  wedding: [
    { eyebrow: "Just married", headline: "Two favourite people, one beautiful beginning", subtitle: "May the ordinary days be your favourite ones." },
    { eyebrow: "Today, forever", headline: "A love worth celebrating", subtitle: "Wishing you a lifetime of good coffee and better stories." },
  ],
  valentine: [
    { eyebrow: "For you", headline: "My favourite notification", subtitle: "And my favourite person, in every timeline." },
    { eyebrow: "A small confession", headline: "I'd pick you again", subtitle: "In a quieter life, in a louder one, in every one." },
  ],
  "mothers-day": [
    { eyebrow: "For mum", headline: "The first home I ever knew", subtitle: "Thank you for every small thing that became a memory." },
    { eyebrow: "To my mother", headline: "You made love feel like a place", subtitle: "I still come back to it." },
  ],
  "fathers-day": [
    { eyebrow: "For dad", headline: "The quiet kind of hero", subtitle: "Thank you for showing up, again and again." },
    { eyebrow: "To my father", headline: "Everything I know about showing up", subtitle: "I learned from watching you." },
  ],
  friendship: [
    { eyebrow: "To my person", headline: "The family I chose", subtitle: "Same jokes, different years, still us." },
    { eyebrow: "A thank you", headline: "You make ordinary days feel like plans", subtitle: "Here's to a hundred more inside jokes." },
  ],
  graduation: [
    { eyebrow: "You did it", headline: "The tassel was worth the hassle", subtitle: "Now go be wonderfully unreasonable about your dreams." },
  ],
  "new-baby": [
    { eyebrow: "Welcome, little one", headline: "Ten tiny fingers, one enormous love", subtitle: "The world just got a brand-new favourite person." },
  ],
  congratulations: [
    { eyebrow: "Look at you", headline: "We always knew, and now everyone does", subtitle: "So proud of the work behind this moment." },
  ],
  "thank-you": [
    { eyebrow: "Thank you", headline: "For the kindness you didn't have to give", subtitle: "It changed more than you know." },
  ],
  "just-because": [
    { eyebrow: "No occasion", headline: "You crossed my mind", subtitle: "And I wanted you to know that you're loved." },
    { eyebrow: "Just because", headline: "A small collection of us", subtitle: "No reason. Only affection." },
  ],
  diwali: [
    { eyebrow: "Happy Diwali", headline: "Light, sweets and everyone home", subtitle: "May this year be as warm as the room you fill." },
  ],
  "raksha-bandhan": [
    { eyebrow: "Happy Raksha Bandhan", headline: "Annoying you since forever", subtitle: "And protecting you for just as long." },
  ],
  christmas: [
    { eyebrow: "Merry Christmas", headline: "Warm rooms and colder nights", subtitle: "You are my favourite part of coming home." },
  ],
  "in-memory": [
    { eyebrow: "In memory", headline: "Some people are never really gone", subtitle: "They live in the way we love, cook, laugh and remember." },
  ],
};

export const LETTER_PROMPTS = [
  "What is the first thing you remember about them?",
  "What do they do that always makes you laugh?",
  "What is a small, ordinary moment with them you never want to forget?",
  "What did they teach you without ever calling it a lesson?",
  "What do you wish you could tell them on an ordinary Tuesday?",
  "What is a place that will always smell like them?",
  "What do you want them to know when they read this years from now?",
  "What is the bravest thing you have watched them do?",
];

export const MEMORY_PROMPTS = [
  { title: "The first photo of us", description: "Before we knew how much this would matter." },
  { title: "That one trip", description: "Nothing went to plan, which is why we still tell the story." },
  { title: "The kitchen at midnight", description: "Two spoons, one tub of ice cream, half a conversation." },
  { title: "The day you showed up", description: "I didn't know I needed someone until you were there." },
  { title: "Your terrible joke", description: "It was awful. I laughed anyway. I still do." },
];

export const GIFT_IDEAS = [
  { id: "playlist", label: "A shared playlist", note: "Add a QR or a link to the songs that sound like them." },
  { id: "letter", label: "A handwritten letter", note: "Print the letter and tuck it inside a real envelope." },
  { id: "photo-walk", label: "A photo walk", note: "Recreate three of your favourite photos together." },
  { id: "recipe", label: "A family recipe", note: "Write it down in their handwriting, stains and all." },
  { id: "surprise-call", label: "A surprise call", note: "Add a date and time for everyone to call at once." },
  { id: "keepsake", label: "A tiny keepsake", note: "A keychain, a pressed flower, a ticket stub." },
];
