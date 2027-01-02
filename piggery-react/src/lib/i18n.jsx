import { createContext, useContext, useState } from "react";

const rw = {
  "Accounts": "Konti",
  "Admin": "Umuyobozi",
  "Advance Request": "Gusaba avansi",
  "Advances": "Avansi",
  "Alerts": "Imiburo",
  "Analytics": "Isesengura",
  "Approvals": "Ibyemezo",
  "Assessment": "Isuzuma",
  "Audit Log": "Igitabo cy'ubugenzuzi",
  "Bonus Request": "Gusaba agahimbazamusyi",
  "Bonuses": "Uduhimbazamusyi",
  "Capital": "Igishoro",
  "Daily Logs": "Raporo za buri munsi",
  "Farm": "Ubworozi",
  "Feed": "Ibiryo",
  "Feeds": "Ibiryo",
  "Feed Efficiency": "Umusaruro w'ibiryo",
  "Feeding": "Kugaburira",
  "Finance": "Imari",
  "Financials": "Ibaruramari",
  "Health": "Ubuzima",
  "Herd Intelligence": "Isesengura ry'ubushyo",
  "Home": "Ahabanza",
  "Insights": "Ubusesenguzi",
  "KPI": "Ibipimo",
  "Ledger": "Igitabo cy'imari",
  "Management": "Imicungire",
  "Market": "Isoko",
  "Migrate Data": "Kwimura amakuru",
  "My Account": "Konti yanjye",
  "My Contract": "Amasezerano yanjye",
  "My Salary": "Umushahara wanjye",
  "PDF Reports": "Raporo za PDF",
  "Payroll": "Imishahara",
  "People": "Abantu",
  "Performance": "Imikorere",
  "Pig Records": "Amakuru y'ingurube",
  "Pigs": "Ingurube",
  "Profit & Loss": "Inyungu n'igihombo",
  "Profit Insight": "Isesengura ry'inyungu",
  "Purchases": "Ibyaguzwe",
  "RW Market": "Isoko ryo mu Rwanda",
  "Records": "Inyandiko",
  "Register Pig": "Andika ingurube",
  "Reports": "Raporo",
  "Reproduction": "Kororoka",
  "Requests": "Ubusabe",
  "Review": "Isubiramo",
  "Sales": "Ibyagurishijwe",
  "Settings": "Igenamiterere",
  "Stock": "Ububiko",
  "Tasks": "Imirimo",
  "Team": "Itsinda",
  "Weekly Report": "Raporo y'icyumweru",
  "Workers": "Abakozi",
  "Workspace": "Aho gukorera",
  "Add": "Ongeraho",
  "Save": "Bika",
  "Cancel": "Hagarika",
  "Delete": "Siba",
  "Log out": "Sohoka",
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
  return <Ctx.Provider value={{ lang, t, toggle }}>{children}<div style={{ position: "fixed", right: 12, top: 12, zIndex: 9999 }}><LanguageButton /></div></Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function LanguageButton() {
  const { lang, toggle } = useLang();
  return <button type="button" onClick={toggle} style={{ padding: "18px 28px", fontSize: 28, fontWeight: 800, background: "#0077b6", color: "#fff", border: "3px solid #fff", borderRadius: 40, boxShadow: "0 3px 10px #0006" }}>{lang === "en" ? "RW" : "EN"}</button>;
}
export function Tr({ s }) { return useLang().t(s); }
