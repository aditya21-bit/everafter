export type Reveal = "none" | "envelope" | "curtain" | "petals";
export type Animation = "off" | "subtle" | "full";
export type Status = "draft" | "published" | "unpublished";
export type ReactionKind = "love" | "smile" | "tears" | "wow" | "hug";

export interface PhotoEdit {
  look?: string;
  frame?: string;
  captionStyle?: "none" | "handwritten" | "label";
  rotation?: 0 | 90 | 180 | 270;
  vignette?: boolean;
  grain?: boolean;
}

export interface Photo {
  _id: string;
  publicId?: string;
  url: string;
  displayUrl?: string | null;
  caption?: string;
  date?: string;
  location?: string;
  sticker?: string;
  edit?: PhotoEdit;
  width?: number;
  height?: number;
}

export interface Memory {
  _id?: string;
  title: string;
  description: string;
  memoryDate?: string;
  location?: string;
  photoId?: string;
}

export interface Greeting {
  eyebrow?: string;
  headline?: string;
  subtitle?: string;
  sticker?: string;
  showCountdown?: boolean;
  reveal?: Reveal;
}

export interface Gift {
  enabled: boolean;
  title?: string;
  message?: string;
  emoji?: string;
}

export interface Decor {
  tape: string;
  corners: string;
  paper: string;
  stickers: string[];
  seal: boolean;
}

export interface Design {
  theme: string;
  layout: string;
  galleryStyle: string;
  fontPair?: string;
  colors?: Record<string, string>;
  animation: Animation;
  sections: string[];
  petals: boolean;
  confetti: boolean;
  decor: Decor;
}

export interface Music {
  trackId?: string;
  volume?: number;
}

export interface Privacy {
  mode: "unlisted" | "password";
  guestbook?: boolean;
  expiresAt?: string | null;
}

export interface CardData {
  _id: string;
  slug: string;
  occasion: string;
  creatorName: string;
  recipientName: string;
  title?: string;
  dedication?: string;
  startDate?: string;
  celebrationDate?: string;
  coverPhotoId?: string;
  letter?: { body: string; signature?: string; font?: string };
  closingMessage?: string;
  greeting?: Greeting;
  gift?: Gift;
  photos: Photo[];
  memories: Memory[];
  design?: Partial<Design>;
  music?: Music;
  privacy?: Privacy;
  status: Status;
  createdAt?: string;
  updatedAt?: string;
}

export interface Summary {
  _id: string;
  slug: string;
  occasion: string;
  recipientName: string;
  title?: string;
  status: Status;
  thumbnail: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  avatarUrl?: string;
}

export interface ThemeOption {
  id: string;
  name: string;
  note: string;
  accent: string;
  ink: string;
  paper: string;
  dark: boolean;
}

export interface Preset {
  id: string;
  name?: string;
  label?: string;
  note?: string;
  emoji?: string;
  effects?: string[];
  border?: string;
  radius?: number;
  stack?: string;
}

export interface OccasionPreset extends Preset {
  label: string;
  emoji: string;
  note: string;
}

export interface GreetingStarter {
  eyebrow: string;
  headline: string;
  subtitle: string;
}

export interface StickerGroup {
  id: string;
  label: string;
  items: string[];
}

export interface DesignOptions {
  occasions: OccasionPreset[];
  themes: ThemeOption[];
  looks: Preset[];
  frames: Preset[];
  layouts: Preset[];
  galleryStyles: Preset[];
  reveals: Preset[];
  animations: Preset[];
  music: Preset[];
  fonts: Preset[];
  decor: {
    tapes: Preset[];
    corners: Preset[];
    papers: Preset[];
  };
  stickers: StickerGroup[];
  starters: Record<string, GreetingStarter[]>;
  prompts: {
    letter: string[];
    memories: { title: string; description: string }[];
    gifts: { id: string; label: string; note: string }[];
  };
}

export interface PublicPhoto {
  id: string;
  url: string;
  displayUrl: string | null;
  caption?: string;
  date?: string;
  location?: string;
  width?: number;
  height?: number;
  sticker?: string;
  edit?: PhotoEdit;
}

export interface ReactionState {
  counts: Record<ReactionKind, number>;
  mine: ReactionKind | null;
}

export interface GuestbookEntry {
  _id: string;
  name: string;
  message: string;
  emoji: string;
  hidden?: boolean;
  createdAt: string;
}

export interface PublicCard {
  slug: string;
  occasion: string;
  occasionMeta: OccasionPreset | null;
  theme: ThemeOption;
  creatorName: string;
  recipientName: string;
  title?: string;
  dedication?: string;
  startDate?: string;
  celebrationDate?: string;
  letter?: { body: string; signature?: string; font?: string };
  closingMessage?: string;
  greeting: Greeting;
  gift: Gift;
  design: Design;
  music?: Music;
  guestbook: boolean;
  guestbookCount: number;
  coverPhotoId?: string;
  coverPhoto: PublicPhoto | null;
  photos: PublicPhoto[];
  memories: Memory[];
  reactions: ReactionState;
}
