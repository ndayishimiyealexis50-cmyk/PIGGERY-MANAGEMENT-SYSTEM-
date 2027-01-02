// Kinyarwanda screen words, batch 1. Format: English|Kinyarwanda
// Changes only what is shown on screen, never saved data.
const WORDS = `
Cancel|Hagarika
Save|Bika
Edit|Hindura
Delete|Siba
Add|Ongeraho
Remove|Kuramo
Retry|Ongera ugerageze
Back|Subira inyuma
Done|Byarangiye
Undo|Subiramo uko byari
Approve|Emeza
Reject|Anga
Send|Ohereza
Generate|Kora
Upload|Shyiraho
Clear All|Siba byose
Confirm Reject|Emeza kwanga
Confirm Payment|Emeza kwishyura
Sign Out|Sohoka
Sign out|Sohoka
Keep me in|Gumamo
Password|Ijambobanga
Confirm Password|Emeza ijambobanga
Confirm New Password|Emeza ijambobanga rishya
Forgot password?|Wibagiwe ijambobanga?
Full Name|Amazina yose
Email Address|Aderesi imeyili
Your Email Address|Imeyili yawe
Welcome back — sign in to manage your farm.|Murakaza neza. Injira ucunge ubworozi bwawe.
Welcome,|Murakaza neza,
Passwords don't match|Amagambobanga ntahura
Passwords don't match yet|Amagambobanga ntarahura
Passwords match|Amagambobanga arahura
Processing…|Birakorwa…
Saving...|Birabikwa...
Sending…|Biroherezwa…
Generating…|Birakorwa…
Opening…|Birafungurwa…
Refreshing…|Biravugururwa…
Please wait…|Tegereza gato…
Back to Sign In|Subira aho binjirira
Done — Back to Sign In|Byarangiye. Subira aho binjirira
Account Recovery|Kugarura konti
Password & Security|Ijambobanga n'umutekano
Notifications|Amamenyesha
Mark all read|Byose byasomwe
No notifications yet|Nta mamenyesha arahagera
Pending|Bitegereje
Paid|Byishyuwe
Approved|Byemejwe
Rejected|Byanzwe
Overdue|Byarengeje igihe
Reviewed|Byasuzumwe
Completed|Byarangiye
Active|Bikora
Online|Kuri interineti
Status|Imimerere
Status:|Imimerere:
Date|Itariki
Start Date|Itariki yo gutangira
End Date|Itariki yo kurangiza
Due Date|Itariki ntarengwa
Due:|Itariki ntarengwa:
Today|Uyu munsi
Month|Ukwezi
Year|Umwaka
Amount|Amafaranga
Amount (RWF)|Amafaranga (RWF)
Amount (RWF) *|Amafaranga (RWF) *
Cost|Ikiguzi
Cost:|Ikiguzi:
Total|Igiteranyo
Total:|Igiteranyo:
Balance|Asigaye
Category|Icyiciro
Category *|Icyiciro *
Type|Ubwoko
Description|Ibisobanuro
Description (optional)|Ibisobanuro (si ngombwa)
Notes|Ibisobanuro
Notes:|Ibisobanuro:
Notes (optional)|Ibisobanuro (si ngombwa)
Note (optional)|Icyitonderwa (si ngombwa)
Reason:|Impamvu:
Reason (optional)|Impamvu (si ngombwa)
Method|Uburyo
Payment Method|Uburyo bwo kwishyura
Message|Ubutumwa
Priority|Ibyihutirwa
Quantity (kg)|Ingano (kg)
Quantity *|Ingano *
Unit|Igipimo
Value|Agaciro
Item|Ikintu
Name|Izina
Breed|Ubwoko bw'ingurube
Stage|Icyiciro
Source|Aho yaturutse
Gender|Igitsina
Female|Ingore
Male|Ingabo
Date of Birth|Itariki yavutseho
Arrival Date|Itariki yahageze
Weight (kg)|Ibiro (kg)
Weight (kg) *|Ibiro (kg) *
New Weight (kg) *|Ibiro bishya (kg) *
Body Length (cm)|Uburebure (cm)
Length (cm)|Uburebure (cm)
Pig|Ingurube
Pig *|Ingurube *
Pig Tag|Nimero y'ingurube
Tag Code|Nimero y'ingurube
Select pig|Hitamo ingurube
All Pigs|Ingurube zose
Pig Records|Amakuru y'ingurube
Add Pig|Ongeraho ingurube
Edit Pig|Hindura ingurube
Delete Pig|Siba ingurube
Register New Pig|Andika ingurube nshya
Register Pig|Andika ingurube
Batch Register|Andika nyinshi
Batch Pig Registration|Kwandika ingurube nyinshi
Number of Pigs|Umubare w'ingurube
Add First Pig|Ongeraho ingurube ya mbere
No pigs registered yet|Nta ngurube zirandikwa
Mark as Sold|Yaragurishijwe
Record Growth|Andika imikurire
Save Measurement|Bika ibipimo
Save Growth Record|Bika imikurire
Growth|Imikurire
Purchase Price (RWF)|Igiciro cyaguzwe (RWF)
Daily Farm Logs|Raporo z'ubworozi za buri munsi
Submit Daily Report|Ohereza raporo y'umunsi
Daily Report|Raporo y'umunsi
Daily Log|Raporo y'umunsi
No logs yet.|Nta raporo irahagera.
Sick Pigs|Ingurube zirwaye
Deaths|Izapfuye
Mortality|Impfu
Feeding Records|Inyandiko zo kugaburira
Add Feeding Record|Andika uko wagaburiye
Feed Type|Ubwoko bw'ibiryo
Amount (kg)|Ingano (kg)
Cost (RWF)|Ikiguzi (RWF)
Pig (optional)|Ingurube (si ngombwa)
All pigs|Ingurube zose
Save Feeding Record|Bika inyandiko
Feed Entry|Andika ibiryo
Feed Log|Raporo y'ibiryo
No feed records yet.|Nta nyandiko z'ibiryo zirahari.
Feed Cost|Ikiguzi cy'ibiryo
Filter by Worker|Hitamo umukozi
Filter by Feed Type|Hitamo ubwoko bw'ibiryo
Sales Records|Inyandiko z'ibyagurishijwe
Add Sale|Ongeraho igurisha
New Sale|Igurisha rishya
Save Sale|Bika igurisha
No sales yet.|Nta kiragurishwa.
No sales recorded yet.|Nta gurisha riranditswe.
Sale Entry|Andika igurisha
Buy Entry|Andika ibyaguzwe
Buyer|Umuguzi
Buyer Name|Izina ry'umuguzi
Price per kg (RWF)|Igiciro cy'ikilo (RWF)
Price (RWF)|Igiciro (RWF)
Price/kg|Igiciro/kg
Sale revenue:|Ayavuye mu igurisha:
Market value:|Agaciro ku isoko:
Purchases|Ibyaguzwe
Stock Management|Gucunga ububiko
Item Name *|Izina ry'ikintu *
Current Quantity *|Ingano ihari *
Minimum Level Alert|Ingano ntoya itanga umuburo
Cost Per Unit (RWF)|Igiciro cy'igipimo (RWF)
Cost Per Unit (RWF) *|Igiciro cy'igipimo (RWF) *
Add to Stock →|Shyira mu bubiko
Adjust Qty|Hindura ingano
Low Stock Alerts (|Ibiri gushira (
Low stock:|Ibiri gushira:
All stock levels are healthy!|Ububiko buhagije!
No stock items yet. Add your first item.|Ububiko burimo ubusa. Ongeraho icya mbere.
Critical — Restock Immediately|Byihutirwa: ongera ububiko
Low Stock — Order Soon|Birimo gushira: tumiza vuba
Vaccination Tracker|Gukurikirana inkingo
Log Vaccination|Andika urukingo
Vaccine *|Urukingo *
Date Given|Itariki rwatanzwe
Next Due Date|Itariki y'urukingo rukurikira
Vaccination History (|Amateka y'inkingo (
No vaccinations recorded yet.|Nta rukingo rurandikwa.
Overdue Vaccinations (|Inkingo zarengeje igihe (
Due Soon (|Vuba aha (
Pregnancy & Reproduction|Guhaka no kororoka
Log Mating Event|Andika ukwima
Mating Date *|Itariki yo kwima *
Sow / Gilt *|Ingurube y'ingore *
Boar (optional)|Imfizi (si ngombwa)
Piglets Born *|Ibibwana byavutse *
Stillborn|Byavutse byapfuye
Farrowing|Kubwagura
Mating|Kwima
Task Manager|Gucunga imirimo
Assign New Task|Tanga umurimo mushya
Task Title *|Umurimo *
Assign To *|Uhabwa umurimo *
Select worker|Hitamo umukozi
Select Worker|Hitamo umukozi
Assign Task →|Tanga umurimo
Mark as Done|Emeza ko byakozwe
Delete Task|Siba umurimo
Worker|Umukozi
Worker:|Umukozi:
Worker *|Umukozi *
Worker Name|Izina ry'umukozi
All Workers|Abakozi bose
Worker Management|Gucunga abakozi
Worker Performance|Imikorere y'abakozi
No workers yet.|Nta bakozi barahari.
No approved workers yet.|Nta mukozi uremezwa.
Pending Approval (|Bategereje kwemezwa (
Active Workers (|Abakozi bakora (
Removed Workers (|Abakozi bakuwemo (
Assign Role & Approve|Tanga inshingano wemeze
Please choose a role.|Hitamo inshingano.
Farm Manager|Umuyobozi w'ubworozi
Pig Caretaker|Ushinzwe ingurube
Feed Officer|Ushinzwe ibiryo
Sales Officer|Ushinzwe ubucuruzi
Health Officer|Ushinzwe ubuzima
Field Worker|Umukozi wo mu rugo rw'amatungo
Data Entry|Ushinzwe kwandika amakuru
Salary & Payments|Imishahara n'ubwishyu
Base (Gross) Salary|Umushahara mbumbe
Monthly Gross Salary (RWF)|Umushahara mbumbe w'ukwezi (RWF)
Monthly Salary (RWF) *|Umushahara w'ukwezi (RWF) *
Net Pay|Umushahara uhabwa
Deductions|Amakatwa
Bonuses / Motivations|Uduhimbazamusyi
Pay Now|Ishyura nonaha
Pay|Ishyura
Payslip|Urupapuro rw'umushahara
View Payslip →|Reba urupapuro rw'umushahara
Close Payslip|Funga
Pay Period|Igihe cyishyurirwa
Recent Payments|Ubwishyu buheruka
No salary records yet.|Nta nyandiko z'umushahara zirahari.
Salary Advance|Avansi ku mushahara
Request Salary Advance|Saba avansi ku mushahara
My Advance Requests|Avansi nasabye
Advance Amount (RWF) *|Amafaranga ya avansi (RWF) *
Reason for Advance *|Impamvu yo gusaba avansi *
No advance requests yet|Nta avansi irasabwa
Bonus Requests|Ubusabe bw'agahimbazamusyi
Approve Now|Emeza nonaha
Employment Contracts|Amasezerano y'akazi
New Employment Contract|Amasezerano mashya y'akazi
Contract Type *|Ubwoko bw'amasezerano *
No contracts yet|Nta masezerano arahari
My Employment Contract|Amasezerano yanjye y'akazi
Working Hours|Amasaha y'akazi
Annual Leave (days)|Konji y'umwaka (iminsi)
Duties|Inshingano
Finance PDF|PDF y'imari
Financial Dashboard|Imbonerahamwe y'imari
Capital Management|Gucunga igishoro
Current Capital Balance|Igishoro gisigaye ubu
Capital Balance|Igishoro gisigaye
Initial Capital|Igishoro cyo gutangira
Inject Capital|Ongera igishoro
Recent Transactions|Ibikorwa by'amafaranga biheruka
Record Transaction|Andika igikorwa cy'amafaranga
Transactions|Ibikorwa by'amafaranga
No transactions yet. Add one to get started.|Nta gikorwa cy'amafaranga kirahari.
Income & Expense Ledger|Igitabo cy'ayinjiye n'ayasohotse
Record Manual Income|Andika ayinjiye
Record Manual Expense|Andika ayasohotse
All Types|Byose
Income Only|Ayinjiye gusa
Expenses Only|Ayasohotse gusa
Income:|Ayinjiye:
Expenses:|Ayasohotse:
Profit:|Inyungu:
Net:|Asigaye:
Profit|Inyungu
Loss|Igihombo
Revenue|Ayinjiye
Total Revenue|Ayinjiye yose
Herd Value|Agaciro k'ubushyo
Profit Margin|Ijanisha ry'inyungu
Income Sources|Aho amafaranga aturuka
Expense Categories|Ibyiciro by'ayasohotse
Weekly Report|Raporo y'icyumweru
Week from|Icyumweru guhera
Profit & Loss Analysis|Isesengura ry'inyungu n'igihombo
Profit & Loss Statement|Raporo y'inyungu n'igihombo
Professional PDF Reports|Raporo za PDF
Select Document Type|Hitamo ubwoko bw'inyandiko
Complete Farm Report|Raporo yuzuye y'ubworozi
Business Plan|Umushinga w'ubucuruzi
Bank Loan Application|Gusaba inguzanyo muri banki
Smart Alerts|Imiburo
No urgent alerts today!|Nta kintu cyihutirwa uyu munsi!
No daily log submitted today|Nta raporo y'uyu munsi iratangwa
Farm is running at a loss|Ubworozi buri mu gihombo
Data Approvals|Kwemeza amakuru
All caught up!|Byose byasuzumwe!
Approve As-Is|Emeza uko biri
Approve with Edits|Emeza n'impinduka
Pig Registration|Kwandika ingurube
AI Farm Advisor|Umujyanama wa AI
AI is thinking…|AI iratekereza…
Admin Audit Log|Igitabo cy'ubugenzuzi
No data yet.|Nta makuru arahari.
No data available yet.|Nta makuru arahari.
Settings|Igenamiterere
`;

if (localStorage.getItem("lang") === "rw") {
  const clean = (s) => s.replace(/^[^A-Za-z]+/, "").trim().toLowerCase();
  const rw = new Map(
    WORDS.trim().split("\n").map((line) => {
      const [en, kin] = line.split("|");
      return [clean(en), kin];
    })
  );
  const translate = (value) => {
    const m = value.match(/^([^A-Za-z]*)(.*?)(\s*)$/s);
    const hit = m && rw.get(m[2].toLowerCase());
    return hit ? m[1] + hit + m[3] : value;
  };
  const fixText = (n) => {
    // Skip typed text, and dropdown choices whose text is also the saved value
    if (n.parentElement?.closest("option:not([value]),textarea,script,style")) return;
    const next = translate(n.nodeValue);
    if (next !== n.nodeValue) n.nodeValue = next;
  };
  const fixHint = (el) => {
    const old = el.getAttribute?.("placeholder");
    if (old && translate(old) !== old) el.setAttribute("placeholder", translate(old));
  };
  const walk = (root) => {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1) return;
    fixHint(root);
    root.querySelectorAll("[placeholder]").forEach(fixHint);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) fixText(w.currentNode);
  };
  walk(document.body);
  new MutationObserver((list) =>
    list.forEach((x) => {
      if (x.type === "characterData") fixText(x.target);
      else if (x.type === "attributes") fixHint(x.target);
      else x.addedNodes.forEach(walk);
    })
  ).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["placeholder"],
  });
}
