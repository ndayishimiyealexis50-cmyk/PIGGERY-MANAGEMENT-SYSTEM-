import { createContext, useContext, useState } from "react";

const rw = {
  Dashboard: "Imbonerahamwe", Pigs: "Ingurube", Feeds: "Ibiryo",
  Stock: "Ububiko", Vaccinations: "Inkingo", Tasks: "Imirimo",
  Sales: "Ibyagurishijwe", Income: "Ayinjiye", Expenses: "Ayasohotse",
  Workers: "Abakozi", Add: "Ongeraho", Save: "Bika",
  Cancel: "Hagarika", Delete: "Siba", "Log out": "Sohoka",
};

const Ctx = createContext({ lang: "en", t: (s) => s, toggle: () => {} });

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem("lang") || "en");
  const toggle = () => {
    const next = lang === "en" ? "rw" : "en";
    localStorage.setItem("lang", next);
    setLang(next);
  };
  const t = (s) => (lang === "rw" && rw[s]) || s;
  return <Ctx.Provider value={{ lang, t, toggle }}>{children}<div style={{ position: "fixed", right: 12, bottom: 90, zIndex: 9999 }}><LanguageButton /></div></Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function LanguageButton() {
  const { lang, toggle } = useLang();
  return <button type="button" onClick={toggle}>{lang === "en" ? "RW" : "EN"}</button>;
}
