"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Ctx = {
  title: string | null;
  subtitle: string | null;
  setTitle: (t: string | null, subtitle?: string | null) => void;
  slot: HTMLElement | null;
  setSlot: (el: HTMLElement | null) => void;
};
const PageTitleContext = createContext<Ctx>({ title: null, subtitle: null, setTitle: () => {}, slot: null, setSlot: () => {} });

/** Lets a page put its title, subtitle and action buttons in the top bar. */
export function PageTitleProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ title: string | null; subtitle: string | null }>({ title: null, subtitle: null });
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const setTitle = (title: string | null, subtitle: string | null = null) => setState({ title, subtitle });
  return <PageTitleContext.Provider value={{ ...state, setTitle, slot, setSlot }}>{children}</PageTitleContext.Provider>;
}

export const useTopbarTitle = () => useContext(PageTitleContext).title;
export const useTopbarSubtitle = () => useContext(PageTitleContext).subtitle;
export const useTopbarSlotRef = () => useContext(PageTitleContext).setSlot;

/** Call from a page once its title is known; cleared when the page unmounts. */
export function usePageTitle(title: string | null | undefined, subtitle?: string | null) {
  const { setTitle } = useContext(PageTitleContext);
  useEffect(() => {
    setTitle(title || null, subtitle || null);
    return () => setTitle(null, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, subtitle]);
}

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/** Renders a page's action buttons in the top bar on wide screens and in place on narrow ones. */
export function TopbarActions({ children }: { children: React.ReactNode }) {
  const { slot } = useContext(PageTitleContext);
  const wide = useWide();
  if (wide && slot) return createPortal(children, slot);
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}
