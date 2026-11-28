import { env } from "./env.js";

/** The client-facing card URL. Set PUBLIC_CARD_BASE when the client uses a different path. */
export const cardBase = () => (env.PUBLIC_CARD_BASE ?? `${env.CLIENT_ORIGIN}/card`).replace(/\/+$/, "");
export const cardUrl = (slug: string) => `${cardBase()}/${slug}`;
