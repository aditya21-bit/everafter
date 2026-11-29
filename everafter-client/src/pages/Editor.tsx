import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown, ArrowLeft, ArrowUp, BookHeart, Check, ChevronLeft, ChevronRight, Eye,
  Image as ImageIcon, Loader2, Palette, PenLine, Plus, RotateCw, Save, Share2, Sparkles,
  Star, Trash2, Upload, UserRound, Wand2,
} from "lucide-react";
import { api } from "../api";
import CardView, { CardViewData } from "../components/CardView";
import SharePanel from "../components/SharePanel";
import { toast } from "../components/Toaster";
import {
  allStickers, FALLBACK_ANIMATIONS, FALLBACK_CORNERS, FALLBACK_FONTS, FALLBACK_FRAMES,
  FALLBACK_GALLERIES, FALLBACK_LAYOUTS, FALLBACK_LOOKS, FALLBACK_MUSIC, FALLBACK_OCCASIONS,
  FALLBACK_PAPERS, FALLBACK_REVEALS, FALLBACK_STICKERS, FALLBACK_TAPES, useDesignOptions,
} from "../presets";
import {
  FONT_STACKS, greetingFor, OCCASION_EMOJI, OCCASION_LABELS, THEMES, themeFor,
  withDesignDefaults,
} from "../theme";
import type { CardData, Design, Greeting, Memory, OccasionPreset, Photo } from "../types";

const day = z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Use a valid date.");
const schema = z.object({
  occasion: z.string().min(1, "Choose an occasion."),
  creatorName: z.string().trim().min(1, "Add your name.").max(60),
  recipientName: z.string().trim().min(1, "Add their name.").max(60),
  title: z.string().max(120),
  dedication: z.string().max(200),
  startDate: day,
  celebrationDate: day,
  letterBody: z.string().max(6000, "Keep the letter under 6,000 characters."),
  signature: z.string().max(60),
  letterFont: z.enum(["serif", "handwritten", "sans"]),
  closingMessage: z.string().max(200),
  greetingEyebrow: z.string().max(40),
  greetingHeadline: z.string().max(120),
  greetingSubtitle: z.string().max(200),
  greetingSticker: z.string().max(16),
  showCountdown: z.boolean(),
  reveal: z.enum(["none", "envelope", "curtain", "petals"]),
  giftEnabled: z.boolean(),
  giftTitle: z.string().max(80),
  giftMessage: z.string().max(800),
  giftEmoji: z.string().max(16),
  theme: z.string().max(40),
  layout: z.string().max(40),
  galleryStyle: z.string().max(40),
  animation: z.enum(["off", "subtle", "full"]),
  petals: z.boolean(),
  confetti: z.boolean(),
  sections: z.array(z.string().max(20)).max(10),
  stickers: z.array(z.string().max(16)).max(12),
  decorTape: z.string().max(20),
  decorCorners: z.string().max(20),
  decorPaper: z.string().max(20),
  seal: z.boolean(),
  musicTrack: z.string().max(40),
  musicVolume: z.number().min(0).max(1),
  coverPhotoId: z.string().optional(),
  memories: z.array(z.object({
    title: z.string().max(100), description: z.string().max(600),
    memoryDate: z.string().max(40), location: z.string().max(80), photoId: z.string().max(24).optional(),
  })).max(40),
});
type F = z.infer<typeof schema>;

const TABS = [
  { id: "Details", label: "Details", Icon: UserRound },
  { id: "Photos", label: "Photos", Icon: ImageIcon },
  { id: "Story", label: "Story", Icon: BookHeart },
  { id: "Letter", label: "Letter", Icon: PenLine },
  { id: "Design", label: "Design", Icon: Palette },
  { id: "Share", label: "Share", Icon: Share2 },
] as const;
type TabId = typeof TABS[number]["id"];

const SECTIONS = [
  { id: "greeting", label: "Greeting & countdown", note: "The first words after the cover." },
  { id: "gallery", label: "Photo gallery", note: "Every photo, in your chosen style." },
  { id: "timeline", label: "Story timeline", note: "The short memories you wrote." },
  { id: "letter", label: "The letter", note: "Your longer, handwritten-feeling note." },
  { id: "gift", label: "A little gift", note: "An extra surprise behind a button." },
  { id: "final", label: "Closing & interactions", note: "Together counter, reactions, guestbook." },
] as const;

const DEFAULT_SECTIONS = ["greeting", "gallery", "timeline", "letter", "final"];
const GIFT_EMOJI = ["🎁", "🎂", "💐", "🎟️", "🍾", "🧸", "💍", "🌹", "☕", "🕯️", "🎶", "✈️"];
const VIBE_BUNDLES = [
  { id: "blush-keepsake", emoji: "🌸", name: "Blush Keepsake", note: "Pink, envelope, floating petals", theme: "romantic-pink", layout: "editorial", galleryStyle: "masonry", decorPaper: "watercolor", decorTape: "washi-pink", reveal: "envelope" as const, petals: true, confetti: false },
  { id: "midnight-letter", emoji: "🌙", name: "Midnight Letter", note: "Starlight, storybook, soft curtain", theme: "midnight-blue", layout: "storybook", galleryStyle: "carousel", decorPaper: "rice", decorTape: "washi-gold", reveal: "curtain" as const, petals: false, confetti: false },
  { id: "golden-party", emoji: "🎉", name: "Golden Celebration", note: "Warm gold, confetti, scrapbook", theme: "golden-hour", layout: "collage", galleryStyle: "scrapbook", decorPaper: "linen", decorTape: "washi-gold", reveal: "petals" as const, petals: true, confetti: true },
  { id: "quiet-minimal", emoji: "🕊️", name: "Quiet Minimal", note: "Ivory, clean grid, calm", theme: "ivory-classic", layout: "minimal", galleryStyle: "grid", decorPaper: "none", decorTape: "none", reveal: "envelope" as const, petals: false, confetti: false },
];
const opt = (s: string) => s || undefined;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const PHOTO_TYPE = /^image\/(jpeg|jpg|pjpeg|png|webp)$/i;
const PHOTO_EXT = /\.(jpe?g|png|webp)$/i;

const blank: F = {
  occasion: "birthday", creatorName: "", recipientName: "", title: "", dedication: "", startDate: "", celebrationDate: "",
  letterBody: "", signature: "", letterFont: "serif", closingMessage: "If I could choose again, I would still choose you.",
  greetingEyebrow: "", greetingHeadline: "", greetingSubtitle: "", greetingSticker: "", showCountdown: true, reveal: "envelope",
  giftEnabled: false, giftTitle: "", giftMessage: "", giftEmoji: "🎁",
  theme: "romantic-pink", layout: "editorial", galleryStyle: "masonry", animation: "subtle", petals: true, confetti: false,
  sections: DEFAULT_SECTIONS, stickers: [], decorTape: "washi-pink", decorCorners: "soft", decorPaper: "none", seal: true,
  musicTrack: "none", musicVolume: 0.45, memories: [],
};

const toForm = (c: CardData): F => ({
  occasion: c.occasion || "birthday",
  creatorName: c.creatorName ?? "",
  recipientName: c.recipientName ?? "",
  title: c.title ?? "",
  dedication: c.dedication ?? "",
  startDate: c.startDate ?? "",
  celebrationDate: c.celebrationDate ?? "",
  letterBody: c.letter?.body ?? "",
  signature: c.letter?.signature ?? "",
  letterFont: (c.letter?.font as F["letterFont"]) ?? "serif",
  closingMessage: c.closingMessage ?? "",
  greetingEyebrow: c.greeting?.eyebrow ?? "",
  greetingHeadline: c.greeting?.headline ?? "",
  greetingSubtitle: c.greeting?.subtitle ?? "",
  greetingSticker: c.greeting?.sticker ?? "",
  showCountdown: c.greeting?.showCountdown ?? true,
  reveal: c.greeting?.reveal ?? "envelope",
  giftEnabled: c.gift?.enabled ?? false,
  giftTitle: c.gift?.title ?? "",
  giftMessage: c.gift?.message ?? "",
  giftEmoji: c.gift?.emoji ?? "🎁",
  theme: c.design?.theme ?? "romantic-pink",
  layout: c.design?.layout ?? "editorial",
  galleryStyle: c.design?.galleryStyle ?? "masonry",
  animation: c.design?.animation ?? "subtle",
  petals: c.design?.petals ?? true,
  confetti: c.design?.confetti ?? false,
  sections: c.design?.sections?.length ? c.design.sections : DEFAULT_SECTIONS,
  stickers: c.design?.decor?.stickers ?? [],
  decorTape: c.design?.decor?.tape ?? "washi-pink",
  decorCorners: c.design?.decor?.corners ?? "soft",
  decorPaper: c.design?.decor?.paper ?? "none",
  seal: c.design?.decor?.seal ?? true,
  musicTrack: c.music?.trackId ?? "none",
  musicVolume: c.music?.volume ?? 0.45,
  coverPhotoId: c.coverPhotoId,
  memories: (c.memories ?? []).map((m) => ({
    title: m.title ?? "", description: m.description ?? "", memoryDate: m.memoryDate ?? "",
    location: m.location ?? "", photoId: m.photoId ?? "",
  })),
});

export default function Editor() {
  const { id } = useParams();
  const nav = useNavigate();
  const { options } = useDesignOptions();
  const [card, setCard] = useState<CardData | null>(null);
  const [tab, setTab] = useState<TabId>("Details");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [loading, setLoading] = useState(Boolean(id));
  const [busy, setBusy] = useState(false);
  const [upErr, setUpErr] = useState("");
  const [editingPhoto, setEditingPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, watch, setValue, control, formState: { errors, isSubmitting, isDirty } } =
    useForm<F>({ resolver: zodResolver(schema), defaultValues: blank, mode: "onBlur" });
  const mem = useFieldArray({ control, name: "memories" });
  const v = watch();

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    api.get<CardData>(`/cards/${id}`)
      .then((c) => { setCard(c); reset(toForm(c)); })
      .catch((e) => { toast(e.message); nav("/dashboard"); })
      .finally(() => setLoading(false));
  }, [id, reset, nav]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (isDirty) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [isDirty]);

  const themes = options?.themes ?? Object.values(THEMES);
  const occasions: OccasionPreset[] = options?.occasions ?? FALLBACK_OCCASIONS;
  const looks = options?.looks ?? FALLBACK_LOOKS;
  const frames = options?.frames ?? FALLBACK_FRAMES;
  const layouts = options?.layouts ?? FALLBACK_LAYOUTS;
  const galleries = options?.galleryStyles ?? FALLBACK_GALLERIES;
  const reveals = options?.reveals ?? FALLBACK_REVEALS;
  const animations = options?.animations ?? FALLBACK_ANIMATIONS;
  const music = options?.music ?? FALLBACK_MUSIC;
  const fonts = options?.fonts ?? FALLBACK_FONTS;
  const tapes = options?.decor?.tapes ?? FALLBACK_TAPES;
  const corners = options?.decor?.corners ?? FALLBACK_CORNERS;
  const papers = options?.decor?.papers ?? FALLBACK_PAPERS;
  const stickerGroups = options?.stickers ?? FALLBACK_STICKERS;
  const starters = options?.starters?.[v.occasion] ?? [];
  const letterPrompts = options?.prompts?.letter ?? [];
  const memoryPrompts = options?.prompts?.memories ?? [];
  const giftIdeas = options?.prompts?.gifts ?? [];
  const chosenStickers = v.stickers ?? [];

  const save = handleSubmit(async (f) => {
    const payload = {
      occasion: f.occasion,
      creatorName: f.creatorName,
      recipientName: f.recipientName,
      title: f.title,
      dedication: f.dedication,
      startDate: opt(f.startDate),
      celebrationDate: opt(f.celebrationDate),
      coverPhotoId: f.coverPhotoId,
      letter: { body: f.letterBody, signature: f.signature, font: f.letterFont },
      closingMessage: f.closingMessage,
      greeting: {
        eyebrow: f.greetingEyebrow, headline: f.greetingHeadline, subtitle: f.greetingSubtitle,
        sticker: f.greetingSticker, showCountdown: f.showCountdown, reveal: f.reveal,
      },
      gift: { enabled: f.giftEnabled, title: f.giftTitle, message: f.giftMessage, emoji: f.giftEmoji },
      memories: f.memories.map((m) => ({
        title: m.title, description: m.description, memoryDate: opt(m.memoryDate ?? ""),
        location: opt(m.location ?? ""), photoId: opt(m.photoId ?? ""),
      })),
      design: {
        theme: f.theme, layout: f.layout, galleryStyle: f.galleryStyle, animation: f.animation,
        petals: f.petals, confetti: f.confetti, sections: f.sections,
        decor: { tape: f.decorTape, corners: f.decorCorners, paper: f.decorPaper, stickers: f.stickers, seal: f.seal },
      },
      music: { trackId: f.musicTrack, volume: f.musicVolume },
    };
    try {
      if (card) {
        const updated = await api.put<CardData>(`/cards/${card._id}`, payload);
        setCard(updated); reset(toForm(updated)); toast("Saved");
      } else {
        const created = await api.post<CardData>("/cards", payload);
        toast("Draft created. Add a few photos.");
        nav(`/cards/${created._id}/edit`, { replace: true });
      }
    } catch (e: any) { toast(e.message); }
  }, (invalid) => {
    const key = Object.keys(invalid)[0] ?? "";
    const next: TabId = key.startsWith("memories") ? "Story"
      : ["letterBody", "signature", "letterFont", "closingMessage"].includes(key) ? "Letter"
        : ["theme", "layout", "galleryStyle", "animation", "sections", "stickers", "decorTape", "decorCorners", "decorPaper", "giftEnabled"].includes(key) ? "Design"
          : "Details";
    setTab(next);
    toast("Please check the highlighted fields.");
  });

  const upload = async (files: FileList | null) => {
    if (!files?.length || !card) return;
    setUpErr("");
    const list = [...files];
    if (list.length > 10) return setUpErr("Upload up to 10 photos at a time.");
    // Match by MIME type OR filename: some pickers send an empty/odd type for a valid JPG.
    const bad = list.find((f) => !(PHOTO_TYPE.test(f.type) || PHOTO_EXT.test(f.name)) || f.size > MAX_PHOTO_BYTES);
    if (bad) return setUpErr(`${bad.name}: use JPG, PNG or WebP under 8 MB.`);
    if (card.photos.length + list.length > 30) return setUpErr(`You can add ${Math.max(0, 30 - card.photos.length)} more photo(s).`);
    const fd = new FormData();
    list.forEach((f) => fd.append("photos", f));
    setBusy(true);
    try {
      const photos = await api.post<Photo[]>(`/cards/${card._id}/photos`, fd);
      // Merge by id, so a repeated/stale response can never create two tiles for one photo.
      const known = new Set(card.photos.map((p) => p._id));
      const fresh = photos.filter((p) => !known.has(p._id));
      const nextCover = card.coverPhotoId ?? card.photos[0]?._id ?? fresh[0]?._id;
      setCard((c) => c ? { ...c, photos: [...c.photos, ...fresh], coverPhotoId: nextCover } : c);
      if (!v.coverPhotoId && nextCover) setValue("coverPhotoId", nextCover, { shouldDirty: false });
      toast(fresh.length ? `${fresh.length} photo${fresh.length === 1 ? "" : "s"} added` : "Those photos are already on this card");
    } catch (e: any) { setUpErr(e.message); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  const patchPhoto = async (photo: Photo, patch: Record<string, unknown>) => {
    if (!card) return;
    try {
      const updated = await api.patch<Photo>(`/cards/${card._id}/photos/${photo._id}`, patch);
      setCard((c) => c ? { ...c, photos: c.photos.map((p) => p._id === photo._id ? updated : p) } : c);
    } catch (e: any) { toast(e.message); }
  };

  const setCover = async (photo: Photo) => {
    if (!card) return;
    try {
      await api.put(`/cards/${card._id}/cover`, { photoId: photo._id });
      setValue("coverPhotoId", photo._id, { shouldDirty: false });
      setCard((c) => c ? { ...c, coverPhotoId: photo._id } : c);
      toast("Cover photo set");
    } catch (e: any) { toast(e.message); }
  };

  const movePhoto = async (i: number, d: number) => {
    if (!card) return;
    const j = i + d;
    if (j < 0 || j >= card.photos.length) return;
    const before = card.photos;
    const photos = [...card.photos];
    [photos[i], photos[j]] = [photos[j], photos[i]];
    setCard({ ...card, photos });
    try {
      const saved = await api.put<Photo[]>(`/cards/${card._id}/photos/order`, { order: photos.map((p) => p._id) });
      setCard((c) => c ? { ...c, photos: saved } : c);
    } catch (e: any) { setCard((c) => c ? { ...c, photos: before } : c); toast(e.message); }
  };

  const removePhoto = async (photo: Photo) => {
    if (!card || !confirm("Remove this photo from the card?")) return;
    try {
      await api.del(`/cards/${card._id}/photos/${photo._id}`);
      const remaining = card.photos.filter((p) => p._id !== photo._id);
      const nextCover = card.coverPhotoId === photo._id ? remaining[0]?._id : card.coverPhotoId;
      setCard({ ...card, photos: remaining, coverPhotoId: nextCover });
      setValue("coverPhotoId", nextCover, { shouldDirty: false });
      toast("Photo removed");
    } catch (e: any) { toast(e.message); }
  };

  const toggleSection = (sid: string) => {
    if (sid === "final") return;
    const base = (v.sections ?? []).filter((s) => s !== "final");
    const next = base.includes(sid) ? base.filter((s) => s !== sid) : [...base, sid];
    setValue("sections", [...next, "final"], { shouldDirty: true });
  };
  const moveSection = (sid: string, d: number) => {
    const base = (v.sections ?? []).filter((s) => s !== "final");
    const i = base.indexOf(sid), j = i + d;
    if (i < 0 || j < 0 || j >= base.length) return;
    [base[i], base[j]] = [base[j], base[i]];
    setValue("sections", [...base, "final"], { shouldDirty: true });
  };
  const toggleSticker = (sticker: string) => {
    const current = v.stickers ?? [];
    if (current.includes(sticker)) setValue("stickers", current.filter((s) => s !== sticker), { shouldDirty: true });
    else if (current.length < 12) setValue("stickers", [...current, sticker], { shouldDirty: true });
    else toast("Up to 12 decorative stickers.");
  };

  const previewGuestbook = card?.privacy?.guestbook
    ? { enabled: true, items: [], total: 0, page: 1, pages: 0 }
    : null;
  const preview = useMemo<CardViewData>(() => ({
    occasion: v.occasion,
    occasionMeta: occasions.find((o) => o.id === v.occasion) ?? { id: v.occasion, label: OCCASION_LABELS[v.occasion] ?? "Celebration", emoji: OCCASION_EMOJI[v.occasion] ?? "✨", note: "" },
    theme: options?.themes?.find((t) => t.id === v.theme) ?? themeFor(v.theme),
    creatorName: v.creatorName || "You",
    recipientName: v.recipientName || "Your person",
    title: v.title || greetingFor(v.occasion, v.recipientName || "you"),
    dedication: v.dedication,
    startDate: v.startDate,
    celebrationDate: v.celebrationDate,
    letter: { body: v.letterBody, signature: v.signature, font: v.letterFont },
    closingMessage: v.closingMessage,
    greeting: {
      eyebrow: v.greetingEyebrow, headline: v.greetingHeadline, subtitle: v.greetingSubtitle,
      sticker: v.greetingSticker, showCountdown: v.showCountdown, reveal: v.reveal,
    },
    gift: { enabled: v.giftEnabled, title: v.giftTitle, message: v.giftMessage, emoji: v.giftEmoji },
    photos: card?.photos ?? [],
    memories: v.memories as Memory[],
    design: { ...withDesignDefaults({
      theme: v.theme, layout: v.layout, galleryStyle: v.galleryStyle, animation: v.animation,
      petals: v.petals, confetti: v.confetti, sections: v.sections,
      decor: { tape: v.decorTape, corners: v.decorCorners, paper: v.decorPaper, stickers: v.stickers, seal: v.seal },
    }) },
    music: { trackId: v.musicTrack, volume: v.musicVolume },
    reactions: { counts: { love: 0, smile: 0, tears: 0, wow: 0, hug: 0 }, mine: null },
    coverPhotoId: v.coverPhotoId ?? card?.coverPhotoId,
  }), [v, card, occasions, options]);

  if (loading) return <div className="grid min-h-screen place-items-center bg-[#FFF9F5]" role="status"><div className="text-center"><Loader2 className="mx-auto animate-spin text-[#722F37]" /><p className="mt-3 text-sm opacity-60">Opening your card…</p></div></div>;

  const E = ({ k }: { k: keyof F }) => errors[k] ? <p className="err" role="alert">{String(errors[k]?.message ?? "Please check this field.")}</p> : null;
  const activeTab = TABS.find((t) => t.id === tab)!;
  const readySteps = [Boolean(v.recipientName?.trim()), (card?.photos.length ?? 0) > 0, Boolean(v.letterBody?.trim())].filter(Boolean).length;
  const draftLetter = (tone: "heartfelt" | "playful" | "short" | "poetic") => {
    if (v.letterBody?.trim() && !confirm("Replace your current letter with a fresh draft?")) return;
    const to = v.recipientName?.trim() || "you";
    const from = v.creatorName?.trim() || "Me";
    const occ = (OCCASION_LABELS[v.occasion] ?? "celebration").toLowerCase();
    const templates: Record<typeof tone, string> = {
      heartfelt: `Dear ${to},\n\nI wanted to make something you could actually keep, because a quick text never feels like enough for how much you mean to me.\n\nThank you for all the small, ordinary moments that somehow turn into my favourite memories. Every laugh, every late conversation, and every time you showed up without being asked — I notice all of it.\n\nHappy ${occ}. I hope this little card reminds you how deeply you are appreciated, today and always.`,
      playful: `Hey ${to}!\n\nBefore you ask — yes, I spent way too long picking out the photos for this, and no, I regret nothing.\n\nHonestly, life is just way funnier, brighter, and less chaotic with you around. Thanks for putting up with me and making every ${occ} worth celebrating.\n\nNow go check out the rest of the card (and yes, you're required to leave a nice note in the guestbook).`,
      short: `Dear ${to},\n\nJust a small reminder on this ${occ}: you make the people around you happier just by being yourself.\n\nI'm so glad we have these memories together, and I can't wait for all the ones still ahead.`,
      poetic: `For ${to},\n\nSome people pass through days like weather; you are the kind who turns them into seasons worth remembering.\n\nIn a hundred quiet ways, you have made my world softer and warmer. Keep this ${occ} close — it is only a tiny reflection of the light you bring.`,
    };
    setValue("letterBody", templates[tone], { shouldDirty: true });
    if (!v.signature?.trim()) setValue("signature", `Always, ${from}`, { shouldDirty: true });
    toast("Draft written — make it yours!");
  };
  const applyVibe = (b: typeof VIBE_BUNDLES[number]) => {
    setValue("theme", b.theme, { shouldDirty: true });
    setValue("layout", b.layout, { shouldDirty: true });
    setValue("galleryStyle", b.galleryStyle, { shouldDirty: true });
    setValue("decorPaper", b.decorPaper, { shouldDirty: true });
    setValue("decorTape", b.decorTape, { shouldDirty: true });
    setValue("reveal", b.reveal, { shouldDirty: true });
    setValue("petals", b.petals, { shouldDirty: true });
    setValue("confetti", b.confetti, { shouldDirty: true });
    toast(`Applied “${b.name}” vibe`);
  };

  return (
    <div className="min-h-screen bg-[#FFF9F5]">
      <header className="sticky top-0 z-30 border-b border-[#EADCCF]/80 bg-[#FFF9F5]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <button type="button" onClick={() => nav("/dashboard")} className="btn btn-alt btn-sm" aria-label="Back to dashboard"><ArrowLeft size={16} /> <span className="hidden sm:inline">Dashboard</span></button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl leading-tight sm:text-2xl">{card ? (v.title || `For ${v.recipientName || "someone lovely"}`) : "A new card"}</p>
            <p className="flex items-center gap-2 text-xs opacity-55">{card ? <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold uppercase tracking-wide ${card.status === "published" ? "bg-green-100 text-green-800" : "bg-[#EADCCF]/70 text-[#722F37]"}`}>{card.status === "published" ? <Eye size={10} /> : null}{card.status}</span> : "Not saved yet"} {card && <span className="hidden sm:inline">· {readySteps}/3 ready</span>} {isDirty && <span className="text-[#b96a4b]">· unsaved</span>}</p>
          </div>
          <button type="button" className="btn btn-sm sm:min-h-12 sm:px-6 sm:text-base" disabled={isSubmitting} onClick={() => save()}>{isSubmitting ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}{card ? "Save" : "Save draft"}</button>
        </div>
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6">
          <nav className="scroll-x flex min-w-0 flex-1 gap-1 overflow-x-auto" role="tablist" aria-label="Card editor sections">
            {TABS.map(({ id: tid, label, Icon }) => (
              <button key={tid} type="button" role="tab" aria-selected={tab === tid} disabled={!card && tid !== "Details"} onClick={() => { setTab(tid); setMobileView("edit"); }}
                className={`mb-[-1px] flex min-h-11 flex-none items-center gap-1.5 border-b-2 px-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-35 sm:min-h-12 sm:gap-2 sm:px-3.5 ${tab === tid ? "border-[#722F37] font-semibold text-[#722F37]" : "border-transparent opacity-65 hover:opacity-100"}`}>
                <Icon size={15} />{label}
              </button>
            ))}
          </nav>
          <div className="flex flex-none rounded-full border border-[#EADCCF] bg-white p-0.5 lg:hidden" role="group" aria-label="Editor view">
            <button type="button" onClick={() => setMobileView("edit")} aria-pressed={mobileView === "edit"} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${mobileView === "edit" ? "bg-[#722F37] text-white" : "text-[#292526]/70"}`}>Edit</button>
            <button type="button" onClick={() => setMobileView("preview")} aria-pressed={mobileView === "preview"} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${mobileView === "preview" ? "bg-[#722F37] text-white" : "text-[#292526]/70"}`}><Eye size={12} /> Preview</button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1440px] gap-6 px-3 py-4 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]">
        <div className={`surface min-w-0 p-4 sm:p-8 ${mobileView === "preview" ? "hidden lg:block" : ""}`}>
          {!card && tab === "Details" && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#722F37]/20 bg-[#722F37]/5 p-4 text-sm">
              <Sparkles size={18} className="mt-0.5 flex-none text-[#722F37]" />
              <p><span className="font-semibold">Save the essentials first.</span> Photos, your story and the full design studio unlock as soon as the draft exists. It takes one click.</p>
            </div>
          )}

          {tab === "Details" && <DetailsTab {...{ register, errors, E, v, occasions, reveals, starters, setValue, allStickers: allStickers(options), greetingFor }} />}

          {tab === "Photos" && card && (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><h2 className="text-3xl">Photos</h2><p className="mt-1 text-sm opacity-65">JPG, PNG or WebP · 8 MB each · {card.photos.length}/30 added. Edits are saved instantly.</p></div>
                <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e.target.files)} />
                <button type="button" className="btn" disabled={busy || card.photos.length >= 30} onClick={() => fileRef.current?.click()}>{busy ? <Loader2 size={17} className="animate-spin" /> : <Upload size={17} />}{busy ? "Uploading…" : "Add photos"}</button>
              </div>
              {upErr && <p className="err" role="alert">{upErr}</p>}
              {!card.photos.length && (
                <button type="button" onClick={() => fileRef.current?.click()} className="mt-6 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#EADCCF] px-6 py-14 text-center transition hover:border-[#722F37]/40 hover:bg-white">
                  <ImageIcon size={34} className="text-[#722F37]/50" /><p className="mt-3 font-display text-2xl">Start with a few favourite moments</p><p className="mt-1 max-w-sm text-sm opacity-60">The first photo becomes your cover. You can change it any time with the star.</p>
                </button>
              )}
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {card.photos.map((p, i) => (
                  <li key={p._id} className="overflow-hidden rounded-2xl border border-[#EADCCF] bg-white">
                    <div className="relative">
                      <img src={p.displayUrl || p.url} alt={p.caption || `Photo ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                      {String(v.coverPhotoId ?? card.coverPhotoId ?? card.photos[0]?._id) === p._id && <span className="absolute left-2 top-2 rounded-full bg-[#722F37] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">Cover</span>}
                      <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-1 text-[11px] text-white">{i + 1}</span>
                    </div>
                    <div className="space-y-2 p-3">
                      <input className="field" aria-label="Photo caption" placeholder="Add a caption" defaultValue={p.caption} maxLength={200} onBlur={(e) => { const caption = e.target.value.trim(); if (caption !== (p.caption ?? "")) patchPhoto(p, { caption }); }} />
                      <div className="grid grid-cols-2 gap-2">
                        <input className="field" aria-label="Photo date" placeholder="Date" defaultValue={p.date} maxLength={40} onBlur={(e) => { const date = e.target.value.trim(); if (date !== (p.date ?? "")) patchPhoto(p, { date }); }} />
                        <input className="field" aria-label="Photo location" placeholder="Place" defaultValue={p.location} maxLength={80} onBlur={(e) => { const location = e.target.value.trim(); if (location !== (p.location ?? "")) patchPhoto(p, { location }); }} />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <button type="button" aria-label="Move earlier" className="btn btn-alt btn-sm flex-1" disabled={i === 0} onClick={() => movePhoto(i, -1)}><ArrowUp size={15} /></button>
                        <button type="button" aria-label="Move later" className="btn btn-alt btn-sm flex-1" disabled={i === card.photos.length - 1} onClick={() => movePhoto(i, 1)}><ArrowDown size={15} /></button>
                        <button type="button" aria-label="Use as cover" aria-pressed={String(v.coverPhotoId) === p._id} className={`btn btn-sm flex-1 ${String(v.coverPhotoId ?? card.coverPhotoId) === p._id ? "" : "btn-alt"}`} onClick={() => setCover(p)}><Star size={15} /></button>
                        <button type="button" className="btn btn-alt btn-sm flex-1" aria-expanded={editingPhoto === p._id} onClick={() => setEditingPhoto(editingPhoto === p._id ? null : p._id)}><Wand2 size={15} /> {editingPhoto === p._id ? "Close" : "Edit"}</button>
                        <button type="button" aria-label="Remove photo" className="btn btn-alt btn-sm" onClick={() => removePhoto(p)}><Trash2 size={15} /></button>
                      </div>
                      {editingPhoto === p._id && <PhotoStudio photo={p} looks={looks} frames={frames} stickers={allStickers(options)} groups={stickerGroups} onPatch={(patch) => patchPhoto(p, patch)} />}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tab === "Story" && (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-3xl">Your story</h2><p className="mt-1 text-sm opacity-65">Small, specific memories beat grand summaries. Add up to 40 moments.</p></div><span className="text-sm opacity-50">{(v.memories ?? []).length}/40</span></div>
              {memoryPrompts.length > 0 && (
                <div className="mt-5"><p className="eyebrow text-[#722F37]">Need a starting point?</p><div className="mt-2 flex flex-wrap gap-2">{memoryPrompts.map((p) => <button key={p.title} type="button" className="chip" onClick={() => mem.append({ title: p.title, description: p.description, memoryDate: "", location: "", photoId: "" })}><Plus size={13} />{p.title}</button>)}</div></div>
              )}
              {mem.fields.length === 0 && <p className="mt-6 rounded-2xl border border-dashed border-[#EADCCF] p-6 text-sm opacity-60">No memories yet. One photo and three sentences can be enough to make someone cry happy tears.</p>}
              <div className="mt-5 space-y-4">
                {mem.fields.map((f, i) => (
                  <fieldset key={f.id} className="rounded-2xl border border-[#EADCCF] bg-[#FFFDF8] p-4">
                    <legend className="px-1.5 text-sm font-semibold">Memory {i + 1}</legend>
                    <label className="lbl mt-1" htmlFor={`mt-${i}`}>Title</label>
                    <input id={`mt-${i}`} className="field" placeholder="The kitchen at midnight" {...register(`memories.${i}.title`)} />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div><label className="lbl" htmlFor={`md-${i}`}>Date or era</label><input id={`md-${i}`} className="field" placeholder="Summer 2019" {...register(`memories.${i}.memoryDate`)} /></div>
                      <div><label className="lbl" htmlFor={`ml-${i}`}>Place</label><input id={`ml-${i}`} className="field" placeholder="The little kitchen" {...register(`memories.${i}.location`)} /></div>
                    </div>
                    <label className="lbl" htmlFor={`mdesc-${i}`}>What happened</label>
                    <textarea id={`mdesc-${i}`} className="field" rows={3} placeholder="Two spoons, one tub of ice cream, half a conversation." {...register(`memories.${i}.description`)} />
                    {card && card.photos.length > 0 && <><label className="lbl" htmlFor={`mp-${i}`}>Attach a photo <span className="font-normal opacity-60">(optional)</span></label>
                      <select id={`mp-${i}`} className="field" {...register(`memories.${i}.photoId`)}><option value="">No photo</option>{card.photos.map((p, pi) => <option key={p._id} value={p._id}>{p.caption || `Photo ${pi + 1}`}</option>)}</select></>}
                    <div className="mt-3 flex gap-1">
                      <button type="button" className="btn btn-alt btn-sm" disabled={!i} onClick={() => mem.move(i, i - 1)}>Up</button>
                      <button type="button" className="btn btn-alt btn-sm" disabled={i === mem.fields.length - 1} onClick={() => mem.move(i, i + 1)}>Down</button>
                      <button type="button" className="btn btn-alt btn-sm ml-auto" onClick={() => mem.remove(i)}>Delete</button>
                    </div>
                  </fieldset>
                ))}
              </div>
              <button type="button" className="btn btn-alt mt-4" disabled={(v.memories ?? []).length >= 40} onClick={() => mem.append({ title: "", description: "", memoryDate: "", location: "", photoId: "" })}><Plus size={16} /> Add a memory</button>
            </section>
          )}

          {tab === "Letter" && (
            <section>
              <h2 className="text-3xl">Your letter</h2><p className="mt-1 text-sm opacity-65">The part they will read twice. Write it like you speak.</p>
              <div className="mt-4 rounded-2xl border border-[#EADCCF] bg-[#FFFDF8] p-4">
                <p className="eyebrow flex items-center gap-1.5 text-[#722F37]"><Sparkles size={13} /> Magic letter starter</p>
                <p className="mt-1 text-xs opacity-60">Stuck on the first line? Pick a tone and we’ll draft one for {v.recipientName || "them"}.</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button type="button" className="chip" onClick={() => draftLetter("heartfelt")}>💗 Heartfelt</button>
                  <button type="button" className="chip" onClick={() => draftLetter("playful")}>😄 Playful</button>
                  <button type="button" className="chip" onClick={() => draftLetter("short")}>✨ Short & sweet</button>
                  <button type="button" className="chip" onClick={() => draftLetter("poetic")}>🌙 Poetic</button>
                </div>
              </div>
              {letterPrompts.length > 0 && <div className="mt-4 rounded-2xl bg-[#FBF7F2] p-4"><p className="eyebrow text-[#722F37]">Prompts, if you want them</p><div className="mt-2 flex flex-wrap gap-2">{letterPrompts.map((p) => <button key={p} type="button" className="chip text-left" onClick={() => { const next = v.letterBody ? `${v.letterBody}\n\n${p} ` : `${p} `; setValue("letterBody", next, { shouldDirty: true }); }}>{p}</button>)}</div></div>}
              <label className="lbl" htmlFor="letter-body">Letter</label>
              <textarea id="letter-body" rows={14} maxLength={6000} className="field" placeholder="Dear you,\n\nThere is a version of this letter I have written a hundred times in my head…" {...register("letterBody")} />
              <div className="mt-1 flex justify-between"><E k="letterBody" /><span className="hint">{(v.letterBody ?? "").length}/6000</span></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="lbl" htmlFor="signature">Signature</label><input id="signature" className="field" placeholder="Always, me" {...register("signature")} /></div>
                <div><label className="lbl" htmlFor="letter-font">Letter font</label><select id="letter-font" className="field" {...register("letterFont")}>{fonts.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
              </div>
              <label className="lbl" htmlFor="closing">The last line <span className="font-normal opacity-60">(revealed at the end)</span></label>
              <input id="closing" className="field" placeholder="If I could choose again, I would still choose you." {...register("closingMessage")} />
              <div className="mt-4 rounded-xl bg-[#FBF7F2] p-4 text-sm leading-6 opacity-75">
                <p className="font-semibold">Preview the voice</p>
                <p className="mt-2 whitespace-pre-wrap" style={{ fontFamily: FONT_STACKS[v.letterFont ?? "serif"] }}>{(v.letterBody || "Your words will appear here, in the font you choose.").slice(0, 280)}{(v.letterBody ?? "").length > 280 ? "…" : ""}</p>
              </div>
            </section>
          )}

          {tab === "Design" && (
            <section className="space-y-9">
              <div><h2 className="text-3xl">The look</h2><p className="mt-1 text-sm opacity-65">Everything updates in the live preview beside you.</p></div>

              <div>
                <p className="lbl mt-0">One-tap vibes</p>
                <div className="grid grid-cols-2 gap-2">
                  {VIBE_BUNDLES.map((b) => (
                    <button key={b.id} type="button" onClick={() => applyVibe(b)} className="rounded-xl border border-[#EADCCF] bg-[#FFFDF8] p-3 text-left transition hover:-translate-y-0.5 hover:border-[#722F37]/40 active:scale-[0.98]">
                      <span className="text-lg">{b.emoji}</span>
                      <span className="mt-1 block text-sm font-semibold text-[#722F37]">{b.name}</span>
                      <span className="block text-xs opacity-55">{b.note}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="lbl">Theme</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {themes.map((t) => (
                    <button key={t.id} type="button" aria-pressed={v.theme === t.id} onClick={() => setValue("theme", t.id, { shouldDirty: true })} className={`rounded-xl border p-2.5 text-left transition hover:-translate-y-0.5 ${v.theme === t.id ? "border-[#722F37] ring-2 ring-[#722F37]/15" : "border-[#EADCCF]"}`} style={{ background: t.paper, color: t.ink }}>
                      <span className="flex gap-1"><i className="h-4 w-4 rounded-full" style={{ background: t.accent }} /><i className="h-4 w-4 rounded-full" style={{ background: t.ink }} /><i className="h-4 w-4 rounded-full border" style={{ background: t.paper, borderColor: `${t.ink}33` }} /></span>
                      <span className="mt-2 block text-[13px] font-semibold leading-tight">{t.name}</span>
                      {v.theme === t.id && <Check size={13} className="mt-1" style={{ color: t.accent }} />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="lbl" htmlFor="layout">Layout</label><select id="layout" className="field" {...register("layout")}>{layouts.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
                <div><label className="lbl" htmlFor="gallery-style">Gallery style</label><select id="gallery-style" className="field" {...register("galleryStyle")}>{galleries.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
              </div>

              <div>
                <p className="lbl">Motion</p>
                <div className="flex flex-wrap gap-2">{animations.map((a) => <button key={a.id} type="button" className={`chip ${v.animation === a.id ? "is-on" : ""}`} aria-pressed={v.animation === a.id} onClick={() => setValue("animation", a.id as F["animation"], { shouldDirty: true })}>{a.name}</button>)}</div>
                <div className="mt-3 flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4.5 w-4.5 accent-[#722F37]" {...register("petals")} /> Floating petals</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4.5 w-4.5 accent-[#722F37]" {...register("confetti")} /> Confetti</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4.5 w-4.5 accent-[#722F37]" {...register("seal")} /> Wax seal</label>
                </div>
              </div>

              <div>
                <p className="lbl">Paper & tape</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div><label className="mb-1 block text-xs font-semibold uppercase tracking-wide opacity-55" htmlFor="tape">Tape</label><select id="tape" className="field" {...register("decorTape")}>{tapes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
                  <div><label className="mb-1 block text-xs font-semibold uppercase tracking-wide opacity-55" htmlFor="corners">Edges</label><select id="corners" className="field" {...register("decorCorners")}>{corners.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
                  <div><label className="mb-1 block text-xs font-semibold uppercase tracking-wide opacity-55" htmlFor="paper">Paper</label><select id="paper" className="field" {...register("decorPaper")}>{papers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between"><p className="lbl mt-0">Decorative stickers</p><span className="text-xs opacity-55">{chosenStickers.length}/12</span></div>
                <div className="space-y-3">{stickerGroups.map((g) => <div key={g.id} className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center"><span className="w-20 text-xs uppercase tracking-wide opacity-50">{g.label}</span><div className="flex flex-wrap gap-1.5">{g.items.map((s) => <button key={s} type="button" aria-pressed={chosenStickers.includes(s)} onClick={() => toggleSticker(s)} className={`grid h-10 w-10 place-items-center rounded-lg text-xl transition ${chosenStickers.includes(s) ? "bg-[#722F37] shadow-inner" : "bg-[#FBF7F2] hover:bg-[#EADCCF]/60"}`}>{s}</button>)}</div></div>)}</div>
              </div>

              <div>
                <p className="lbl">Sections, in order</p>
                <ul className="space-y-1.5">
                  {SECTIONS.map((s) => {
                    const on = (v.sections ?? []).includes(s.id);
                    const index = (v.sections ?? []).filter((x) => x !== "final").indexOf(s.id);
                    return <li key={s.id} className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${on ? "border-[#EADCCF] bg-white" : "border-[#EADCCF]/60 bg-[#FBF7F2]/60 opacity-65"}`}>
                      <input type="checkbox" className="h-4 w-4 accent-[#722F37]" checked={on} disabled={s.id === "final"} onChange={() => toggleSection(s.id)} aria-label={`Show ${s.label}`} />
                      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{s.label}</span><span className="block text-xs opacity-55">{s.note}</span></span>
                      {on && s.id !== "final" && <span className="flex gap-0.5"><button type="button" className="grid h-7 w-7 place-items-center rounded-md hover:bg-black/5 disabled:opacity-25" disabled={index <= 0} onClick={() => moveSection(s.id, -1)} aria-label={`Move ${s.label} up`}><ChevronLeft size={14} className="rotate-90" /></button><button type="button" className="grid h-7 w-7 place-items-center rounded-md hover:bg-black/5 disabled:opacity-25" disabled={index >= (v.sections ?? []).filter((x) => x !== "final").length - 1} onClick={() => moveSection(s.id, 1)} aria-label={`Move ${s.label} down`}><ChevronRight size={14} className="rotate-90" /></button></span>}
                    </li>;
                  })}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#EADCCF] bg-[#FFFDF8] p-4">
                <label className="flex items-center gap-3 font-semibold"><input type="checkbox" className="h-5 w-5 accent-[#722F37]" {...register("giftEnabled")} /><span className="flex items-center gap-2"><GiftIcon /> A little gift at the end</span></label>
                <p className="hint">A message behind an “open your gift” button. A playlist link, an inside joke, a promise.</p>
                {v.giftEnabled && <div className="mt-4 space-y-2">
                  {giftIdeas.length > 0 && <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-55">Need an idea?</p><div className="flex flex-wrap gap-1.5">{giftIdeas.map((g) => <button key={g.id} type="button" className="chip !min-h-8 !px-2.5 text-xs" onClick={() => { setValue("giftTitle", g.label, { shouldDirty: true }); setValue("giftMessage", g.note, { shouldDirty: true }); }}>{g.label}</button>)}</div></div>}
                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]"><div><label className="lbl mt-0" htmlFor="gift-title">Gift title</label><input id="gift-title" className="field" placeholder="A tiny surprise" {...register("giftTitle")} /></div>
                    <div><label className="lbl mt-0" htmlFor="gift-emoji">Icon</label><select id="gift-emoji" className="field" {...register("giftEmoji")}>{GIFT_EMOJI.map((e) => <option key={e} value={e}>{e}</option>)}</select></div></div>
                  <label className="lbl" htmlFor="gift-message">Message</label><textarea id="gift-message" rows={3} className="field" placeholder="Look inside the blue box in the hall…" {...register("giftMessage")} />
                </div>}
              </div>

              <div className="rounded-2xl border border-[#EADCCF] bg-[#FFFDF8] p-4">
                <p className="flex items-center gap-2 font-semibold"><MusicIcon /> Ambient music</p>
                <p className="hint">Synthesised in the browser. It only starts when they tap to open the card.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr]">
                  <div><label className="mb-1 block text-xs font-semibold uppercase tracking-wide opacity-55" htmlFor="music">Mood</label><select id="music" className="field" {...register("musicTrack")}>{music.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                  <div><label className="mb-1 block text-xs font-semibold uppercase tracking-wide opacity-55" htmlFor="volume">Volume · {Math.round((v.musicVolume ?? 0.45) * 100)}%</label><input id="volume" type="range" min={0} max={1} step={0.05} className="mt-3 w-full accent-[#722F37]" {...register("musicVolume", { valueAsNumber: true })} /></div>
                </div>
              </div>
            </section>
          )}

          {tab === "Share" && card && <SharePanel card={card} dirty={isDirty} onSave={() => save()} onChange={(partial) => setCard((c) => c ? { ...c, ...partial } : c)} />}
        </div>

        <aside className={`lg:sticky lg:top-[116px] lg:self-start ${mobileView === "edit" ? "hidden lg:block" : ""}`} aria-label="Live preview">
          <div className="mx-auto w-full max-w-[400px]">
            <div className="flex items-end justify-between px-1 pb-2"><p className="eyebrow text-[#722F37]">Live preview</p><p className="text-xs opacity-45">{activeTab.label}</p></div>
            <div className="overflow-hidden rounded-[28px] border-[7px] border-[#292526] bg-[#292526] shadow-[0_30px_80px_-40px_rgba(41,37,38,.65)] sm:rounded-[34px] sm:border-[9px]">
              <div className="h-[72svh] min-h-[460px] overflow-y-auto overscroll-contain rounded-[22px] bg-white scroll-x sm:rounded-[24px] lg:h-[600px] xl:h-[calc(100vh-190px)] xl:max-h-[780px]">
                <CardView card={preview} startOpen preview guestbook={previewGuestbook} />
              </div>
            </div>
            <p className="mt-2 text-center text-xs opacity-50">The real card opens with {v.reveal === "none" ? "no ceremony" : `a ${v.reveal} reveal`}.</p>
          </div>
        </aside>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tab: details + greeting                                                   */
/* -------------------------------------------------------------------------- */

function DetailsTab({ register, errors, E, v, occasions, reveals, starters, setValue, allStickers: stickers, greetingFor: greet }: {
  register: any; errors: any; E: (p: { k: keyof F }) => JSX.Element | null;
  v: F; occasions: OccasionPreset[]; reveals: { id: string; name?: string }[]; starters: { eyebrow: string; headline: string; subtitle: string }[];
  setValue: any; allStickers: string[]; greetingFor: (o?: string, r?: string) => string;
}) {
  return (
    <section>
      <h2 className="text-3xl">The essentials</h2>
      <p className="mt-1 text-sm opacity-65">Who it's for, what you're celebrating, and the first words they'll see.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div><label className="lbl mt-0" htmlFor="occasion">Occasion</label><select id="occasion" className="field" {...register("occasion")}>{occasions.map((o) => <option key={o.id} value={o.id}>{o.emoji} {o.label}</option>)}</select><E k="occasion" /></div>
        <div><label className="lbl mt-0" htmlFor="celebration">Celebration date <span className="font-normal opacity-60">(optional)</span></label><input id="celebration" type="date" className="field" {...register("celebrationDate")} /><E k="celebrationDate" /></div>
        <div><label className="lbl mt-0" htmlFor="creator">Your name</label><input id="creator" className="field" autoComplete="name" {...register("creatorName")} /><E k="creatorName" /></div>
        <div><label className="lbl mt-0" htmlFor="recipient">Their name</label><input id="recipient" className="field" {...register("recipientName")} /><E k="recipientName" /></div>
      </div>
      <label className="lbl" htmlFor="title">Card title</label>
      <input id="title" className="field" placeholder={greet(v.occasion, v.recipientName || "My Love")} {...register("title")} />
      <p className="hint">Leave blank to use “{greet(v.occasion, v.recipientName || "My Love")}”.</p>
      <label className="lbl" htmlFor="dedication">Dedication <span className="font-normal opacity-60">(one line under the title)</span></label>
      <input id="dedication" className="field" placeholder="For the one who makes ordinary days feel like a celebration." {...register("dedication")} />
      <label className="lbl" htmlFor="start">Together since <span className="font-normal opacity-60">(optional, adds a counter)</span></label>
      <input id="start" type="date" className="field max-w-xs" {...register("startDate")} /><E k="startDate" />

      <div className="mt-9 border-t border-[#EADCCF] pt-7">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><h3 className="text-2xl">The greeting</h3><p className="mt-1 text-sm opacity-65">The first lines after they open the card.</p></div>{starters.length > 0 && <span className="text-xs uppercase tracking-wide opacity-45">Writing starters</span>}</div>
        {starters.length > 0 && <div className="mt-4 grid gap-2 sm:grid-cols-2">{starters.map((s) => (
          <button key={s.headline} type="button" onClick={() => {
            setValue("greetingEyebrow", s.eyebrow, { shouldDirty: true });
            setValue("greetingHeadline", s.headline, { shouldDirty: true });
            setValue("greetingSubtitle", s.subtitle, { shouldDirty: true });
          }} className="rounded-xl border border-[#EADCCF] bg-white p-3 text-left transition hover:border-[#722F37]/40 hover:bg-[#FBF7F2]">
            <span className="block text-[10px] uppercase tracking-[0.18em] text-[#722F37]">{s.eyebrow}</span>
            <span className="mt-1 block font-display text-lg leading-tight">{s.headline}</span>
            <span className="mt-1 block text-xs leading-5 opacity-60">{s.subtitle}</span>
          </button>))}</div>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="lbl mt-0" htmlFor="g-eyebrow">Eyebrow</label><input id="g-eyebrow" className="field" placeholder="Happy birthday" {...register("greetingEyebrow")} /></div>
          <div><label className="lbl mt-0" htmlFor="g-sticker">Greeting sticker</label><select id="g-sticker" className="field" {...register("greetingSticker")}><option value="">No sticker</option>{stickers.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <label className="lbl" htmlFor="g-headline">Headline</label><input id="g-headline" className="field" placeholder="Another year of you" {...register("greetingHeadline")} />
        <label className="lbl" htmlFor="g-subtitle">Subtitle</label><textarea id="g-subtitle" rows={2} className="field" placeholder="And somehow the world got luckier again." {...register("greetingSubtitle")} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="lbl mt-0" htmlFor="reveal">Opening</label><select id="reveal" className="field" {...register("reveal")}>{reveals.map((r) => <option key={r.id} value={r.id}>{r.name ?? r.id}</option>)}</select></div>
          <label className="mt-8 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#722F37]" {...register("showCountdown")} /> Show a countdown to the date</label>
        </div>
        {errors.greetingHeadline && <p className="err">{errors.greetingHeadline.message}</p>}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Photo studio                                                              */
/* -------------------------------------------------------------------------- */

function PhotoStudio({ photo, looks, frames, stickers, groups, onPatch }: {
  photo: Photo; looks: { id: string; name?: string }[]; frames: { id: string; name?: string }[];
  stickers: string[]; groups: { id: string; label: string; items: string[] }[];
  onPatch: (patch: Record<string, unknown>) => void;
}) {
  const edit = photo.edit ?? {};
  const activeLook = edit.look ?? "original";
  const activeFrame = edit.frame ?? "none";
  const setEdit = (patch: Record<string, unknown>) => onPatch({ edit: { ...edit, ...patch } });
  return (
    <div className="mt-3 rounded-xl border border-[#EADCCF] bg-[#FFFDF8] p-3">
      <p className="text-xs font-semibold uppercase tracking-wide opacity-55">Look</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">{looks.map((l) => <button key={l.id} type="button" className={`chip !min-h-8 !px-2.5 text-xs ${activeLook === l.id ? "is-on" : ""}`} aria-pressed={activeLook === l.id} onClick={() => setEdit({ look: l.id })}>{l.name}</button>)}</div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide opacity-55">Frame</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">{frames.map((f) => <button key={f.id} type="button" className={`chip !min-h-8 !px-2.5 text-xs ${activeFrame === f.id ? "is-on" : ""}`} aria-pressed={activeFrame === f.id} onClick={() => setEdit({ frame: f.id })}>{f.name}</button>)}</div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" className="h-4 w-4 accent-[#722F37]" checked={Boolean(edit.vignette)} onChange={(e) => setEdit({ vignette: e.target.checked })} /> Vignette</label>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" className="h-4 w-4 accent-[#722F37]" checked={Boolean(edit.grain)} onChange={(e) => setEdit({ grain: e.target.checked })} /> Film grain</label>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" className="btn btn-alt btn-sm" onClick={() => setEdit({ rotation: ((edit.rotation ?? 0) + 90) % 360 })}><RotateCw size={14} /> Rotate {edit.rotation ?? 0}°</button>
        <button type="button" className="btn btn-alt btn-sm" onClick={() => onPatch({ sticker: "", edit: { rotation: 0, look: "original", frame: "none", vignette: false, grain: false } })}>Reset</button>
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide opacity-55">Sticker</p>
      <div className="scroll-x mt-1.5 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
        <button type="button" className={`chip !min-h-8 !px-2 text-xs ${!photo.sticker ? "is-on" : ""}`} onClick={() => onPatch({ sticker: "" })}>None</button>
        {groups.map((g) => g.items.map((s) => <button key={`${g.id}-${s}`} type="button" className={`grid h-8 w-8 place-items-center rounded-lg text-lg ${photo.sticker === s ? "bg-[#722F37]" : "bg-[#FBF7F2] hover:bg-[#EADCCF]/60"}`} aria-pressed={photo.sticker === s} onClick={() => onPatch({ sticker: s })}>{s}</button>))}
      </div>
      {stickers.length === 0 && <p className="hint">Stickers are loading…</p>}
    </div>
  );
}

function MusicIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>;
}
function GiftIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /><path d="M12 8S10.5 3 7.5 3 5 8 8 8h4ZM12 8s1.5-5 4.5-5S19 8 16 8h-4Z" /></svg>;
}
