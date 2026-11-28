import { useEffect, useState } from "react";
export const toast = (m: string) => window.dispatchEvent(new CustomEvent("ea-toast", { detail: m }));
export default function Toaster() {
  const [m, setM] = useState("");
  useEffect(() => { let t: number; const h = (e: Event) => { setM((e as CustomEvent).detail); clearTimeout(t); t = window.setTimeout(() => setM(""), 2800); }; window.addEventListener("ea-toast", h); return () => window.removeEventListener("ea-toast", h); }, []);
  return m ? <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#292526] px-5 py-3 text-white">{m}</div> : null;
}
