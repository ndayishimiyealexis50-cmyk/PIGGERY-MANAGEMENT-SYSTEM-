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
    window.location.reload();
    setLang(next);
  };
  const t = (s) => (lang === "rw" && rw[s]) || s;
  return <Ctx.Provider value={{ lang, t, toggle }}>{children}<div style={{ position: "absolute", right: 12, top: 10, zIndex: 9999 }}><LanguageButton /></div></Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function LanguageButton() {
  const { lang, toggle } = useLang();
  return <button type="button" onClick={toggle} style={{ padding: "6px 14px", fontSize: 16, fontWeight: 800, background: "#0077b6", color: "#fff", border: "2px solid #fff", borderRadius: 40, boxShadow: "0 3px 10px #0006" }}>{lang === "en" ? "RW" : "EN"}</button>;
}
export function Tr({ s }) { return useLang().t(s); }

// SCREEN-WORDS
Object.assign(rw, {
  "Overview": "Incamake", "Alerts": "Imiburo", "Profit Insight": "Isesengura ry'inyungu",
  "Feed Efficiency": "Umusaruro w'ibiryo", "Herd Intelligence": "Isesengura ry'ubushyo",
  "AI Advisor": "Umujyanama wa AI", "Big Data": "Amakuru menshi",
  "P&L Analysis": "Inyungu n'igihombo", "RW Market": "Isoko ryo mu Rwanda", "KPI": "Ibipimo",
  "Loading farm data…": "Amakuru y'ubworozi araza…",
  "Please wait while your dashboard syncs.": "Tegereza gato.",
  "Farm Overview": "Incamake y'ubworozi", "Business Capital Balance": "Amafaranga y'igishoro asigaye",
  "Set Capital": "Shyiraho igishoro", "View All": "Reba byose", "Fix Balance": "Kosora asigaye",
  "Monthly Income vs Expenses": "Ayinjiye n'ayasohotse ku kwezi",
  "Income": "Ayinjiye", "Expenses": "Ayasohotse", "Expense Breakdown": "Uko amafaranga yasohotse",
  "No expenses yet.": "Nta mafaranga arasohoka.", "Herd by Stage": "Ingurube ku byiciro",
  "No active pigs.": "Nta ngurube zihari.", "Recent Activity": "Ibiheruka gukorwa",
  "No activity yet.": "Nta kirakorwa.", "Portfolio Snapshot": "Incamake y'umutungo",
  "Active Pigs": "Ingurube zihari", "Total Income": "Ayinjiye yose", "Net Profit": "Inyungu isigaye",
  "Herd Value": "Agaciro k'ubushyo", "Pregnant Sows": "Ingurube zihaka", "Workers": "Abakozi",
  "approved accounts": "konti zemejwe", "Total Expenses": "Ayasohotse yose",
  "feed + operations": "ibiryo n'imirimo", "Logs Today": "Raporo z'uyu munsi",
  "daily reports": "raporo za buri munsi",
});

if (localStorage.getItem("lang") === "rw") {
  const fix = (n) => {
    if (n.parentElement?.closest("option,textarea,script,style")) return;
    const m = n.nodeValue.match(/^([^A-Za-z]*)(.*?)(\s*)$/s);
    if (m && rw[m[2]] && rw[m[2]] !== m[2]) n.nodeValue = m[1] + rw[m[2]] + m[3];
  };
  const walk = (root) => {
    if (root.nodeType === 3) return fix(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) fix(w.currentNode);
  };
  new MutationObserver((list) => list.forEach((x) =>
    x.type === "characterData" ? fix(x.target) : x.addedNodes.forEach(walk)
  )).observe(document.body, { childList: true, subtree: true, characterData: true });
}
