"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Ctx = { title: string | null; setTitle: (t: string | null) => void };
const PageTitleContext = createContext<Ctx>({ title: null, setTitle: () => {} });

/** Lets a page put its own title (e.g. a reference number) in the top bar. */
export function PageTitleProvider({ children }: { children: React.ReactNode }) {
  const [title, setTitle] = useState<string | null>(null);
  return <PageTitleContext.Provider value={{ title, setTitle }}>{children}</PageTitleContext.Provider>;
}

export const useTopbarTitle = () => useContext(PageTitleContext).title;

/** Call from a detail page once its reference number is known; cleared when the page unmounts. */
export function usePageTitle(title: string | null | undefined) {
  const { setTitle } = useContext(PageTitleContext);
  useEffect(() => {
    setTitle(title || null);
    return () => setTitle(null);
  }, [title, setTitle]);
}
