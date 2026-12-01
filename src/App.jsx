import Settings from "./pages/Settings";
// src/App.jsx
// ─── Root application component ───────────────────────────────────────────────
// Responsibilities:
//   • Wrap everything in <AuthProvider>
//   • Load / poll all farm data from Firestore on mount
//   • Handle session timeout (6 min inactivity auto-logout)
//   • Expose window._addAuditLog globally (used by all child components)
//   • Render <Login> when unauthenticated, full shell when authenticated
//
// All auth state is managed by AuthContext — this file never calls
// signInWithEmailAndPassword or onAuthStateChanged directly.

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';

import {
  isAdminEmail,
  isAdminUser,
  getAllUserProfiles,
  ADMIN_EMAIL,
} from './lib/firebase';
import {
  getOnlineFarmData,
  subscribeToFarmData,
  setOnlineFarmData,
  getOnlineUsers,
  FS_FARM_DOC,
  _offlineStatus,
  _syncListeners,
  getLatestFarmData,
  setLatestFarmData,
} from './lib/firestore';
import { setDoc } from 'firebase/firestore';
import { db } from './lib/firebase';
import { sendPasswordResetEmail, signOut } from 'firebase/auth';
import { auth } from './lib/firebase';
import { Search, UserRound, KeyRound, LogOut, CalendarDays, Wifi, WifiOff, PanelLeft, PanelLeftClose, Pin, Link2, AlertTriangle, X, ChevronDown, ChevronUp, Download, Plus, ListFilter } from 'lucide-react';

// ── Page components ──────────────────────────────────
import AHome              from './pages/AHome';
import WHome from './pages/WHome';
import BuyEntry from './pages/BuyEntry';
import ErrorBoundary from './components/ErrorBoundary';
import RWMarket from './pages/RWMarket';
import SmartAlerts        from './pages/SmartAlerts';
import ProfitInsight      from './pages/ProfitInsight';
import FeedEfficiency     from './pages/FeedEfficiency';
import PigPerformance     from './pages/PigPerformance';
import AIAdvisor          from './pages/AIAdvisor';
import KPI                from './pages/KPI';
import ProfitLossAnalysis from './pages/ProfitLossAnalysis';
import ReproductionModule from './pages/ReproductionModule';
import StockManager       from './pages/StockManager';
import Ledger             from './pages/Ledger';
import CapitalManager     from './pages/CapitalManager';
import Pigs               from './pages/Pigs';
import FeedLog            from './pages/FeedLog';
import SaleLog            from './pages/SaleLog';
import DLogs              from './pages/DLogs';
import SalaryManager      from './pages/SalaryManager';
import AuditLog           from './pages/AuditLog';
import PigAssessmentHistory from './pages/PigAssessmentHistory';
import WeeklyReport       from './pages/WeeklyReport';
import ProfessionalPDFGenerator from './pages/ProfessionalPDFGenerator';
import AdvanceManager  from './pages/AdvanceManager';
import BonusRequestManager from './components/BonusRequestManager';
import Workers         from './pages/Workers';
import WorkerPerformance from './pages/WorkerPerformance';
import NotificationBell from './components/NotificationBell';
import Fin             from './pages/Fin';
import AIPrediction       from './pages/AIPrediction';
// ── Sub-components used as pages ──────────────────────
import ApprovalPanel      from './components/ApprovalPanel';
import TaskManager        from './components/TaskManager';
import VaccinationTracker from './components/VaccinationTracker';
import WorkerPigAssessment from './components/WorkerPigAssessment';

// ── Initial data shapes (keep consistent with HTML version) ──────────────────
const INIT_USERS = [];
const INIT_STOCK = [];

// ── Rwanda clock helper (UTC+2) ───────────────────────────────────────────────
function rwandaISO() {
  const d = new Date(Date.now() + 2 * 3600 * 1000);
  return d.toISOString().slice(0, 19).replace('Z', '') + '+02:00';
}

// ── useSyncStatus hook — kept here so it can be used by App shell ─────────────
function useSyncStatus() {
  const [status, setStatus] = useState({ ..._offlineStatus });
  useEffect(() => {
    const fn = s => setStatus({ ...s });
    _syncListeners.add(fn);
    return () => _syncListeners.delete(fn);
  }, []);
  return status;
}

// ═════════════════════════════════════════════════════════════════════════════
// Inner shell — rendered only when the user is authenticated
// ═════════════════════════════════════════════════════════════════════════════
function AppShell() {
  const { user, setUser, logout } = useAuth();
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('farmiq_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('farmiq_theme', theme);
  }, [theme]);

  // ── All farm data states ──────────────────────────────────────────────────
  const [users,          setUsers]          = useState(INIT_USERS);
  const [usersLoaded,    setUsersLoaded]    = useState(false);
  const [pigs,           setPigs]           = useState([]);
  const [pigsLoaded,     setPigsLoaded]     = useState(false);
  const [feeds,          setFeeds]          = useState([]);
  const [feedsLoaded,    setFeedsLoaded]    = useState(false);
  const [sales,          setSales]          = useState([]);
  const [salesLoaded,    setSalesLoaded]    = useState(false);
  const [logs,           setLogs]           = useState([]);
  const [logsLoaded,     setLogsLoaded]     = useState(false);
  const [expenses,       setExpenses]       = useState([]);
  const [expensesLoaded, setExpensesLoaded] = useState(false);
  const [incomes,        setIncomes]        = useState([]);
  const [incomesLoaded,  setIncomesLoaded]  = useState(false);
  const [messages,       setMessages]       = useState([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [reproductions,  setReproductions]  = useState([]);
  const [reproLoaded,    setReproLoaded]    = useState(false);
  const [sessions,       setSessions]       = useState([]);
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const [stock,          setStock]          = useState(INIT_STOCK);
  const [stockLoaded,    setStockLoaded]    = useState(false);
  const [tasks,          setTasks]          = useState([]);
  const [vaccinations,   setVaccinations]   = useState([]);
  const [pendingPigs,    setPendingPigs]     = useState([]);
  const [assessments,    setAssessments]    = useState([]);
  const [capital,        setCapital]        = useState({ initial: 0, transactions: [], updatedAt: '' });
  const [capitalLoaded,  setCapitalLoaded]  = useState(false);
  const [salaries,       setSalaries]       = useState([]);
  const [advances,       setAdvances]       = useState([]);
  const [bonusRequests,  setBonusRequests]  = useState([]);
  const [salaryConfigs,  setSalaryConfigs]  = useState([]);
  const [auditLogs,      setAuditLogs]      = useState([]);

  // ── UI states ─────────────────────────────────────────────────────────────
  const [page,           setPage]           = useState(() => (
    isAdminEmail(user?.email) || user?.role?.toLowerCase() === 'admin' ? 'home' : 'whome'
  ));
  const [activeRibbonTab, setActiveRibbonTab] = useState(() => localStorage.getItem('farmiq_ribbon_tab') || 'Home');
  const [ribbonCollapsed, setRibbonCollapsed] = useState(() => localStorage.getItem('farmiq_ribbon_collapsed') === 'true');
  const [sideOpen,       setSideOpen]       = useState(false);
  const [isMobile,       setIsMobile]       = useState(window.innerWidth <= 768);
  const [isCompactLayout, setIsCompactLayout] = useState(window.innerWidth < 900);
  const [contentsOpen, setContentsOpen] = useState(() => {
    const saved = localStorage.getItem('farmiq_contents_open');
    return saved === 'true' ? true : saved === 'false' ? false : window.innerWidth >= 900;
  });
  const [contentsWidth, setContentsWidth] = useState(() => {
    const saved = Number(localStorage.getItem('farmiq_contents_width'));
    return Number.isFinite(saved) && saved >= 220 && saved <= 420 ? saved : 272;
  });
  const contentsResizing = useRef(false);
  const [pageKey,        setPageKey]        = useState(0);
  const [pageDir,        setPageDir]        = useState('right');
  const [globalRefreshing, setGlobalRefreshing] = useState(false);
  const [lastRefresh,    setLastRefresh]    = useState('');
  const [undoStack,      setUndoStack]      = useState([]);
  const [undoToast,      setUndoToast]      = useState(null);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const [showApiModal,   setShowApiModal]   = useState(false);
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const searchInputRef = useRef(null);
  const profileMenuRef = useRef(null);

  const syncStatus    = useSyncStatus();
  const dataLoaded    = useRef(false);
  const undoTimerRef  = useRef(null);
  const inactivityTimer   = useRef(null);
  const timeoutWarnTimer  = useRef(null);
  const INACTIVITY_MS = 6 * 60 * 1000; // 6 minutes

  // ── Navigate to home when user resolves ──────────────────────────────────
  useEffect(() => { if (user?.uid) { const admin = isAdminEmail(user.email) || user.role?.toLowerCase() === "admin"; setPage(admin ? "home" : "whome"); } }, [user?.uid]);

  // ── Mobile resize ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fn = () => {
      setIsMobile(window.innerWidth <= 768);
      setIsCompactLayout(window.innerWidth < 900);
    };
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

  useEffect(() => {
    localStorage.setItem('farmiq_contents_open', String(contentsOpen));
  }, [contentsOpen]);

  useEffect(() => {
    localStorage.setItem('farmiq_contents_width', String(contentsWidth));
  }, [contentsWidth]);

  useEffect(() => {
    localStorage.setItem('farmiq_ribbon_tab', activeRibbonTab);
  }, [activeRibbonTab]);

  useEffect(() => {
    localStorage.setItem('farmiq_ribbon_collapsed', String(ribbonCollapsed));
  }, [ribbonCollapsed]);

  useEffect(() => {
    const stopResizing = () => { contentsResizing.current = false; };
    const resizeContents = event => {
      if (!contentsResizing.current) return;
      setContentsWidth(Math.min(420, Math.max(220, event.clientX - 238)));
    };
    window.addEventListener('pointermove', resizeContents);
    window.addEventListener('pointerup', stopResizing);
    window.addEventListener('pointercancel', stopResizing);
    return () => {
      window.removeEventListener('pointermove', resizeContents);
      window.removeEventListener('pointerup', stopResizing);
      window.removeEventListener('pointercancel', stopResizing);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onPointerDown = event => {
      if (!profileMenuRef.current?.contains(event.target)) setProfileOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // ── Auto-delete messages older than 2 days ────────────────────────────────
  const toDay = () => new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10);
  useEffect(() => {
    if (!messages.length) return;
    const cutoff    = new Date();
    cutoff.setDate(cutoff.getDate() - 2);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    const fresh     = messages.filter(m => (m.date || '') >= cutoffStr);
    if (fresh.length < messages.length) {
      setMessages(fresh);
      setOnlineFarmData({ messages: fresh });
    }
  }, [messages.length]);

  // ── Audit log helper ──────────────────────────────────────────────────────
  function addAuditLog(action, detail, actor) {
    const entry = {
      id:     'al_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      ts:     rwandaISO(),
      action,
      detail: detail || '',
      actor:  actor || (user?.name || user?.email || 'unknown'),
    };
    setAuditLogs(prev => {
      const updated = [entry, ...prev].slice(0, 500);
      setOnlineFarmData({ auditLogs: updated });
      return updated;
    });
  }
  // Expose globally so all child components can log without prop-drilling
  window._addAuditLog = addAuditLog;

  // ── Session timeout ───────────────────────────────────────────────────────
  const resetInactivityTimer = useCallback(() => {
    if (!user) return;
    clearTimeout(inactivityTimer.current);
    clearTimeout(timeoutWarnTimer.current);
    setShowTimeoutWarning(false);
    timeoutWarnTimer.current = setTimeout(
      () => setShowTimeoutWarning(true),
      INACTIVITY_MS - 60000
    );
    inactivityTimer.current = setTimeout(async () => {
      setShowTimeoutWarning(false);
      addAuditLog('logout', 'Auto-logout: session timeout after 6 min inactivity', user?.name || user?.email);
      try { localStorage.removeItem('farmiq_user_cache'); } catch (e) { /* */ }
      await logout();
    }, INACTIVITY_MS);
  }, [user, logout]);

  useEffect(() => {
    if (!user) {
      clearTimeout(inactivityTimer.current);
      clearTimeout(timeoutWarnTimer.current);
      setShowTimeoutWarning(false);
      return;
    }
    const events  = ['mousemove', 'keydown', 'touchstart', 'click', 'scroll'];
    const handler = () => resetInactivityTimer();
    events.forEach(e => window.addEventListener(e, handler, { passive: true }));
    resetInactivityTimer();
    return () => {
      events.forEach(e => window.removeEventListener(e, handler));
      clearTimeout(inactivityTimer.current);
      clearTimeout(timeoutWarnTimer.current);
    };
  }, [user, resetInactivityTimer]);

  // ── Mobile swipe navigation ───────────────────────────────────────────────
  const swipeRef = useRef({ x: 0, y: 0, startY: 0 });
  const pageList = useCallback(() => {
    return isAdminEmail(user?.email) || user?.role?.toLowerCase() === 'admin'
      ? ['home', 'alerts', 'pigs', 'feeding', 'sales', 'daylogs', 'reproduction', 'stock', 'ledger', 'capital', 'pnl', 'bigdata', 'ai']
      : ['home', 'dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry', 'assessment'];
  }, [user]);

  useEffect(() => {
    if (!isMobile) return;
    const onStart = e => { swipeRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, startY: e.touches[0].clientY }; };
    const onEnd   = e => {
      const dx  = e.changedTouches[0].clientX - swipeRef.current.x;
      const dy  = e.changedTouches[0].clientY - swipeRef.current.y;
      const adx = Math.abs(dx), ady = Math.abs(dy);
      if (dy > 80 && ady > adx && swipeRef.current.startY < 60 && window.scrollY === 0) {
        setPullRefreshing(true);
        refreshAll().finally(() => setTimeout(() => setPullRefreshing(false), 600));
        return;
      }
      if (adx < 60 || ady > 50) return;
      const pages = pageList();
      const cur   = pages.indexOf(page);
      if (cur === -1) return;
      if (dx < -60 && cur < pages.length - 1) { setPageDir('left');  setPage(pages[cur + 1]); setPageKey(k => k + 1); }
      if (dx >  60 && cur > 0)                { setPageDir('right'); setPage(pages[cur - 1]); setPageKey(k => k + 1); }
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend',   onEnd,   { passive: true });
    return () => { window.removeEventListener('touchstart', onStart); window.removeEventListener('touchend', onEnd); };
  }, [isMobile, page, pageList]);

  // ── Undo helpers ──────────────────────────────────────────────────────────
  function clearUndo() { setUndoToast(null); if (undoTimerRef.current) clearTimeout(undoTimerRef.current); }
  function pushUndo(label, undoFn) {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({ label, onUndo: undoFn });
    undoTimerRef.current = setTimeout(() => setUndoToast(null), 5500);
  }

  // ── Apply farm data to state ──────────────────────────────────────────────
  const lastAppliedServerCapital = useRef(null);
  function applyFarmData(data) {
    if (!data) return;
    if (Array.isArray(data.pigs))          setPigs(data.pigs);
    if (Array.isArray(data.feeds))         setFeeds(data.feeds);
    if (Array.isArray(data.sales))         setSales(data.sales);
    if (Array.isArray(data.logs))          setLogs(data.logs);
    if (Array.isArray(data.expenses))      setExpenses(data.expenses);
    if (Array.isArray(data.incomes))       setIncomes(data.incomes);
    if (Array.isArray(data.messages))      setMessages(data.messages);
    if (Array.isArray(data.reproductions)) setReproductions(data.reproductions);
    if (Array.isArray(data.stock))         setStock(data.stock);
    else if (data.hasOwnProperty?.('stock')) setStock([]);
    if (Array.isArray(data.tasks))         setTasks(data.tasks);
    if (Array.isArray(data.vaccinations))  setVaccinations(data.vaccinations);
    if (Array.isArray(data.sessions))      setSessions(data.sessions);
    if (Array.isArray(data.pendingPigs))   setPendingPigs(data.pendingPigs);
    if (Array.isArray(data.assessments))   setAssessments(data.assessments);
    if (Array.isArray(data.salaries))      setSalaries(data.salaries);
    if (Array.isArray(data.advances))      setAdvances(data.advances);
    if (Array.isArray(data.bonusRequests)) setBonusRequests(data.bonusRequests);
    if (Array.isArray(data.salaryConfigs)) setSalaryConfigs(data.salaryConfigs);
    if (Array.isArray(data.auditLogs))     setAuditLogs(data.auditLogs);
    // Restore market surveys and biz profile from Firestore into localStorage
    if (Array.isArray(data.marketSurveys) && data.marketSurveys.length > 0) {
      try { localStorage.setItem('farmiq_market_surveys', JSON.stringify(data.marketSurveys)); } catch (e) { /* */ }
    }
    if (data.bizProfile?.farmName) {
      try { localStorage.setItem('farmiq_biz_profile', JSON.stringify(data.bizProfile)); } catch (e) { /* */ }
    }
    // Capital — only load if explicitly requested (avoids overwriting pending edits)
    if (data.capital && typeof data.capital === 'object' && data.__loadCapital === true) {
      const nextCapital = {
        ...data.capital,
        transactions: (data.capital.transactions || []).filter(t => !t.refId),
      };
      lastAppliedServerCapital.current = JSON.stringify(nextCapital);
      setCapital(prev => JSON.stringify(prev) === JSON.stringify(nextCapital) ? prev : nextCapital);
    }
  }

  // ── Refresh all data ──────────────────────────────────────────────────────
  async function refreshAll() {
    if (globalRefreshing) return;
    setGlobalRefreshing(true);
    try {
      const [freshUsers, freshFarm] = await Promise.all([getAllUserProfiles(), getOnlineFarmData()]);
      if (freshUsers?.length > 0) {
        const corrected = freshUsers.map(u =>
          isAdminEmail(u.email) ? { ...u, role: 'admin', approved: true } : u
        );
        setUsers(corrected);
      }
      if (freshFarm) applyFarmData({ ...freshFarm, __loadCapital: true });
      setLastRefresh(
        new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' })
      );
    } catch (e) { console.error('refresh error', e); }
    setGlobalRefreshing(false);
  }

  // ── Initial data load + polling ───────────────────────────────────────────
  useEffect(() => {
    // Load users
    getAllUserProfiles()
      .then(fresh => {
        if (fresh?.length > 0) {
          const corrected = fresh.map(u =>
            isAdminEmail(u.email) ? { ...u, role: 'admin', approved: true } : u
          );
          setUsers(corrected);
        }
        setUsersLoaded(true);
      })
      .catch(() => setUsersLoaded(true));

    // Subscribe to real-time Firestore updates
    const unsubscribe = subscribeToFarmData((data) => {
      applyFarmData({ ...data, __loadCapital: true });
    });

    // Load all farm data once
    getOnlineFarmData()
      .then(async data => {
        applyFarmData({ ...data, __loadCapital: true });
        dataLoaded.current = true;
        setPigsLoaded(true); setFeedsLoaded(true); setSalesLoaded(true);
        setLogsLoaded(true); setExpensesLoaded(true); setIncomesLoaded(true);
        setMessagesLoaded(true); setReproLoaded(true); setStockLoaded(true);
        setCapitalLoaded(true); setSessionsLoaded(true);

        // ── Bulletproof capital wipe on first load ──────────────────────────
        // Strips all refId transactions (orphan-prone) from Firestore.
        // Uses already-loaded data — no extra read needed.
        try {
          const oldTxs    = (data?.capital?.transactions) || [];
          const cleanTxs  = oldTxs.filter(t => !t.refId);
          const wipedCap  = { ...(data?.capital || { initial: 0 }), transactions: cleanTxs };
          const latestFarm = getLatestFarmData();
          await setDoc(FS_FARM_DOC, {
            ...(data || {}),
            capital:       wipedCap,
            _capitalFixed: true,
            updatedAt:     new Date().toISOString(),
          });
          setLatestFarmData({ ...(latestFarm || {}), capital: wipedCap });
          setCapital(prev => ({ ...prev, transactions: cleanTxs }));
        } catch (e) { console.error('capital wipe error', e); }
      })
      .catch(e => {
        console.error('initial farm load error', e);
        dataLoaded.current = true;
        setPigsLoaded(true); setFeedsLoaded(true); setSalesLoaded(true);
        setLogsLoaded(true); setExpensesLoaded(true); setIncomesLoaded(true);
        setMessagesLoaded(true); setReproLoaded(true); setStockLoaded(true);
        setCapitalLoaded(true); setSessionsLoaded(true);
      });

    // Poll users every 4 s (catches new worker registrations)
    const pollUsers = setInterval(async () => {
      if (document.hidden) return;
      try {
        const fresh = await getAllUserProfiles();
        if (fresh?.length > 0) {
          setUsers(fresh.map(u => isAdminEmail(u.email) ? { ...u, role: 'admin', approved: true } : u));
        }
      } catch (e) { /* network — silently ignore */ }
    }, 4000);

    // Poll farm data every 4 s
    const pollFarm = setInterval(async () => {
      if (document.hidden) return;
      if (window._farmResetting) return; // pause during SystemReset
      try {
        const serverData = await getOnlineFarmData();
        if (!serverData) return;
        const { capital: _cap, ...farmWithoutCapital } = serverData;
        applyFarmData(farmWithoutCapital);
      } catch (e) { /* offline — silently ignore */ }
    }, 4000);

    return () => { clearInterval(pollUsers); clearInterval(pollFarm); };
  }, []);

  // ── Persist capital to Firestore whenever it changes (after initial load) ─
  const capitalSynced = useRef(false);
  useEffect(() => {
    if (!capitalLoaded) return;
    if (!capitalSynced.current) { capitalSynced.current = true; return; }
    const capitalToSave = {
      ...capital,
      transactions: (capital.transactions || []).filter(t => !t.refId),
    };
    const serializedCapital = JSON.stringify(capitalToSave);
    const cameFromServer = lastAppliedServerCapital.current === serializedCapital;
    lastAppliedServerCapital.current = null;
    if (cameFromServer) return;
    setOnlineFarmData({ capital: capitalToSave });
  }, [capital, capitalLoaded]);

  // ── Persist sessions whenever they change ─────────────────────────────────
  const sessionsSynced = useRef(false);
  useEffect(() => {
    if (!sessionsLoaded) return;
    if (!sessionsSynced.current) { sessionsSynced.current = true; return; }
    setOnlineFarmData({ sessions });
  }, [sessions, sessionsLoaded]);

  // ── Fix admin role if stale cache has wrong role ──────────────────────────
  const emailIsAdmin = isAdminEmail(user?.email);
  useEffect(() => {
    if (user && emailIsAdmin && user.role?.toLowerCase() !== 'admin') {
      setUser(u => ({ ...u, role: 'admin', approved: true }));
    }
  }, [user?.uid, emailIsAdmin]);

  const isAdmin = emailIsAdmin || (user?.role?.toLowerCase() === 'admin');

  // ── Memoised allData passed to components that need it ───────────────────
  const allData = useMemo(
    () => ({ pigs, feeds, sales, logs, expenses, incomes, users, messages, reproductions, stock }),
    [pigs, feeds, sales, logs, expenses, incomes, users, messages, reproductions, stock]
  );

  // ── Sign-out helper (available to nav buttons) ────────────────────────────
  async function handleSignOut() {
    addAuditLog('logout', 'Manual sign-out', user?.name || user?.email);
    try { localStorage.removeItem('farmiq_user_cache'); } catch (e) { /* */ }
    await logout();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // IMPORTANT: all hooks must appear before any conditional return.
  // ─────────────────────────────────────────────────────────────────────────

  // Computed nav helpers
  const pending         = users.filter(u => u.role === 'worker' && !u.approved && !u.removed);
  const lowStockCount   = (stock || []).filter(s => s.quantity <= s.minLevel).length;
  const daysDiff        = dateStr => dateStr ? Math.round((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24)) : 999;
  const upcomingFarrows = reproductions.filter(r => r.status === 'pregnant' && daysDiff(r.expectedFarrow) >= 0 && daysDiff(r.expectedFarrow) <= 7).length;
  const pendingDataCount = (
    [...feeds, ...logs, ...sales, ...expenses].filter(x => x.approved === false && !x.rejected).length +
    (pendingPigs || []).filter(x => !x.approved && !x.rejected).length +
    (assessments || []).filter(x => x.approved === false).length
  );
  const alerts_overdue = (reproductions || []).filter(r => r.status === 'pregnant' && daysDiff(r.expectedFarrow) < 0).length;
  const alerts_sick    = logs.filter(l => l.date === toDay() && l.sick > 0).reduce((s, l) => s + (l.sick || 0), 0);
  const alerts_stock   = (stock || []).filter(s => s.quantity <= s.minLevel).length;
  const alerts_count   = alerts_overdue + Math.min(alerts_sick, 1) + Math.min(alerts_stock, 1) + Math.min(pendingDataCount, 1);

  // Admin nav items
  const adminNav = [
    { id: 'home',          l: '📊 Overview' },
    { id: 'alerts',        l: `🔔 Alerts${alerts_count > 0 ? ` (${alerts_count})` : ''}` },
    { id: 'profitinsight', l: '💡 Profit Insight' },
    { id: 'feedefficiency',l: '🌾 Feed Efficiency' },
    { id: 'pigperformance',l: '🧬 Herd Intelligence' },
    { id: 'approvals',     l: `✅ Approvals${pendingDataCount > 0 ? ` 🔴${pendingDataCount}` : ''}` },
    { id: 'ai',            l: '🤖 AI Advisor' },
    { id: 'bigdata',       l: '🧠 Big Data' },
    { id: 'pnl',           l: '💹 P&L Analysis' },
    { id: 'market',        l: '📈 RW Market' },
    { id: 'reproduction',  l: `🐖 Reproduction${upcomingFarrows > 0 ? ` (${upcomingFarrows})` : ''}` },
    { id: 'stock',         l: `📦 Stock${lowStockCount > 0 ? ` ⚠️${lowStockCount}` : ''}` },
    { id: 'ledger',        l: '📒 Ledger' },
    { id: 'capital',       l: '💰 Capital' },
    { id: 'advances',     l: '🌱 Advances' },
    { id: 'financials',   l: '💰 Financials' },
    { id: 'workers',      l: '👷 Workers' },
    { id: 'performance',  l: '📊 Performance' },
    { id: 'weeklyreport', l: '📋 Weekly Report' },
    { id: 'pdfreports', l: 'PDF Reports' },
    { id: 'kpi',          l: '📈 KPI' },
    { id: 'pigs',          l: '🐷 Pig Records' },
    { id: 'feeding',       l: '🌾 Feeding' },
    { id: 'sales',         l: '💵 Sales' },
    { id: 'daylogs',       l: '📋 Daily Logs' },
    { id: 'health',        l: '🏥 Health' },
    { id: 'payroll',       l: `👷 Payroll${pending.length > 0 ? ` 🔴${pending.length}` : ''}` },
    { id: 'tasks',         l: '✅ Tasks' },
    { id: 'settings',      l: '⚙️ Settings' },
    { id: 'audit',         l: '🔐 Audit Log' },
  ];

  const workerNav = [
    { id: 'home',        l: '🏠 My Home' },
    { id: 'dailyentry',  l: '📋 Daily Report' },
    { id: 'feedentry',   l: '🌾 Feed Entry' },
    { id: 'saleentry',   l: '💵 Sale Entry' },
    { id: 'buyentry',    l: '🛒 Buy Entry' },
    { id: 'pigentry',    l: '🐷 Register Pig' },
    { id: 'assessment',  l: '📐 Assessment' },
    { id: 'advances',    l: '💰 Advance Request' },
    { id: 'bonus',       l: '🎁 Bonus Request' },
  ];

  const navItems = isAdmin ? adminNav : workerNav;
  const quickLinks = isAdmin
    ? [{ id: 'home', label: 'Overview' }, { id: 'alerts', label: 'Alerts' }, { id: 'pigs', label: 'Pig records' }, { id: 'stock', label: 'Stock' }]
    : [{ id: 'home', label: 'My home' }, { id: 'dailyentry', label: 'Daily report' }, { id: 'feedentry', label: 'Feed entry' }, { id: 'saleentry', label: 'Sale entry' }];
  const pinnedPages = isAdmin
    ? [{ id: 'profitinsight', label: 'Profit insight' }, { id: 'feedefficiency', label: 'Feed efficiency' }, { id: 'weeklyreport', label: 'Weekly report' }, { id: 'settings', label: 'Settings' }]
    : [{ id: 'assessment', label: 'Assessment' }, { id: 'advances', label: 'Advance request' }, { id: 'bonus', label: 'Bonus request' }, { id: 'buyentry', label: 'Purchases' }];
  function navigateFromContents(id) {
    const targetPage = !isAdmin && id === 'home' ? 'whome' : id;
    setPage(targetPage);
    setPageKey(key => key + 1);
    if (isCompactLayout) setContentsOpen(false);
  }
  const searchPages = navItems.map(({ id, l }) => ({
    id: !isAdmin && id === 'home' ? 'whome' : id,
    label: l.replace(/^[^A-Za-z0-9]+/, '').replace(/\s*\([^)]*\)/g, '').trim(),
  }));
  const searchResults = searchQuery.trim()
    ? searchPages.filter(item => item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : [];
  function navigateFromSearch(id) {
    setPage(id);
    setPageKey(key => key + 1);
    setSearchQuery('');
    setSearchOpen(false);
  }
  function runRibbonAction(action) {
    if (action === 'export') {
      const records = page === 'pigs' || page === 'pigentry'
        ? pigs
        : page === 'sales' || page === 'saleentry'
          ? (isAdmin ? sales : sales.filter(item => item.worker === user?.name))
          : (isAdmin ? feeds : feeds.filter(item => item.worker === user?.name));
      if (!records.length) return;
      const columns = [...new Set(records.flatMap(record => Object.keys(record)))];
      const csv = [
        columns,
        ...records.map(record => columns.map(column => record[column])),
      ].map(row => row.map(value => {
        const cell = value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
        return `"${cell.replace(/"/g, '""')}"`;
      }).join(',')).join('\r\n');
      const blobUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${page.replace(/entry$/, '')}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(blobUrl);
      return;
    }
    window.dispatchEvent(new CustomEvent('farmiq:ribbon-action', { detail: { action } }));
  }
  async function requestPasswordReset() {
    setProfileMessage('');
    try {
      await sendPasswordResetEmail(auth, user.email);
      setProfileMessage(`Password reset link sent to ${user.email}.`);
    } catch (error) {
      setProfileMessage(`Could not send reset link: ${error.message}`);
    }
  }
  const ribbonTabs = [
    { name: 'Home', icon: '⌂', groups: [{ name: 'Workspace', items: [{ id: isAdmin ? 'home' : 'whome', icon: '🏠', label: isAdmin ? 'Overview' : 'My Home' }, { id: 'alerts', icon: '🔔', label: 'Alerts' }] }] },
    { name: 'Farm', icon: '🐖', groups: [
      { name: 'Pigs', items: isAdmin ? [{ id: 'reproduction', icon: '🐣', label: 'Reproduction' }, { id: 'pigs', icon: '🐷', label: 'Pig Records' }, { id: 'health', icon: '🩺', label: 'Health' }] : [{ id: 'pigentry', icon: '🐷', label: 'Register Pig' }, { id: 'assessment', icon: '📐', label: 'Assessment' }] },
      { name: 'Feed', items: [{ id: isAdmin ? 'feeding' : 'feedentry', icon: '🌾', label: 'Feeding' }, { id: 'stock', icon: '📦', label: 'Stock' }] },
      { name: 'Records', items: [{ id: isAdmin ? 'sales' : 'saleentry', icon: '💵', label: 'Sales' }, { id: isAdmin ? 'daylogs' : 'dailyentry', icon: '📋', label: 'Daily Logs' }, ...(!isAdmin ? [{ id: 'buyentry', icon: '🛒', label: 'Purchases' }] : [])] },
    ] },
    { name: 'Approvals', icon: '✅', groups: [{ name: 'Review', items: [{ id: 'approvals', icon: '✅', label: 'Approvals' }] }] },
    { name: 'Finance', icon: '💰', groups: [
      { name: 'Accounts', items: [{ id: 'ledger', icon: '📒', label: 'Ledger' }, { id: 'capital', icon: '💰', label: 'Capital' }, { id: 'financials', icon: '📊', label: 'Financials' }, { id: 'pnl', icon: '💹', label: 'Profit & Loss' }] },
      { name: 'Requests', items: [{ id: 'advances', icon: '🌱', label: isAdmin ? 'Advances' : 'Advance Request' }, ...(!isAdmin ? [{ id: 'bonus', icon: '🎁', label: 'Bonus Request' }] : [])] },
    ] },
    { name: 'People', icon: '👥', groups: [
      { name: 'Team', items: [{ id: 'workers', icon: '👷', label: 'Workers' }, { id: 'performance', icon: '📈', label: 'Performance' }, { id: 'payroll', icon: '💵', label: 'Payroll' }] },
      { name: 'My Account', items: [{ id: 'mycontract', icon: '📄', label: 'My Contract' }, { id: 'mysalary', icon: '💰', label: 'My Salary' }] },
    ] },
    { name: 'Reports', icon: '📊', groups: [
      { name: 'Reports', items: [{ id: 'weeklyreport', icon: '📅', label: 'Weekly Report' }, { id: 'pdfreports', icon: '📄', label: 'PDF Reports' }, { id: 'kpi', icon: '📈', label: 'KPI' }] },
      { name: 'Insights', items: [{ id: 'profitinsight', icon: '💡', label: 'Profit Insight' }, { id: 'feedefficiency', icon: '🌾', label: 'Feed Efficiency' }, { id: 'pigperformance', icon: '🧬', label: 'Herd Intelligence' }, { id: 'bigdata', icon: '🧠', label: 'Analytics' }] },
    ] },
    { name: 'Admin', icon: '⚙️', groups: [
      { name: 'Management', items: [{ id: 'tasks', icon: '✅', label: 'Tasks' }, { id: 'settings', icon: '⚙️', label: 'Settings' }, { id: 'audit', icon: '🔐', label: 'Audit Log' }] },
      { name: 'Market', items: [{ id: 'market', icon: '📈', label: 'RW Market' }] },
    ] },
  ].map(tab => ({
    ...tab,
    groups: tab.groups.map(group => ({
      ...group,
      items: group.items.filter(item => item.action || navItems.some(navItem => navItem.id === item.id) || (!isAdmin && item.id === 'whome')),
    })),
  }));
  const contextType = ['pigs', 'pigentry'].includes(page) ? 'pigs'
    : ['sales', 'saleentry'].includes(page) ? 'sales'
      : ['feeding', 'feedentry'].includes(page) ? 'feeding' : null;
  const contextualTabs = {
    pigs: {
      name: 'Pig Tools', icon: '🐷', groups: [{ name: 'Pig Records', items: [
        { id: 'pig-add', action: 'add', icon: '➕', label: 'Add Pig' },
        { id: 'pig-export', action: 'export', icon: '⬇️', label: 'Export CSV' },
        { id: 'pig-filter', action: 'filter', icon: '🔎', label: 'Filter' },
      ] }],
    },
    sales: {
      name: 'Sales Tools', icon: '💵', groups: [{ name: 'Sales Records', items: [
        ...(isAdmin ? [{ id: 'sales-add', action: 'add', icon: '➕', label: 'Add Sale' }] : []),
        { id: 'sales-export', action: 'export', icon: '⬇️', label: 'Export CSV' },
        { id: 'sales-filter', action: 'filter', icon: '🔎', label: 'Filter' },
      ] }],
    },
    feeding: {
      name: 'Feeding Tools', icon: '🌾', groups: [{ name: 'Feed Records', items: [
        { id: 'feeding-records', action: 'tab:records', icon: '📋', label: 'Records' },
        { id: 'feeding-bytype', action: 'tab:bytype', icon: '🌾', label: 'By Feed Type' },
        ...(isAdmin ? [{ id: 'feeding-byworker', action: 'tab:byworker', icon: '👷', label: 'By Worker' }] : []),
        { id: 'feeding-monthly', action: 'tab:monthly', icon: '📅', label: 'Monthly' },
        { id: 'feeding-export', action: 'export', icon: '⬇️', label: 'Export CSV' },
        { id: 'feeding-filter', action: 'filter', icon: '🔎', label: 'Filter' },
      ] }],
    },
  };
  const activeContextTab = contextType ? contextualTabs[contextType] : null;
  const visibleRibbonTabs = [...ribbonTabs, ...(activeContextTab ? [activeContextTab] : [])]
    .filter(tab => tab.groups.some(group => group.items.length > 0));
  const pageRibbonTab = activeContextTab?.name
    || ribbonTabs.find(tab => tab.groups.some(group => group.items.some(item => item.id === page)))?.name;
  const lastRibbonPage = useRef(page);
  useEffect(() => {
    if (lastRibbonPage.current === page) return;
    lastRibbonPage.current = page;
    if (pageRibbonTab) setActiveRibbonTab(pageRibbonTab);
  }, [page, pageRibbonTab]);
  const activeRibbon = visibleRibbonTabs.find(tab => tab.name === activeRibbonTab) || visibleRibbonTabs[0];
  function navigateFromRibbon(id) {
    setPage(id);
    setPageKey(key => key + 1);
  }

  // ── Common props passed to all page components ────────────────────────────
  const commonProps = {
    user, setUser, isAdmin,
    pigs, setPigs, feeds, setFeeds, sales, setSales, logs, setLogs,
    expenses, setExpenses, incomes, setIncomes, messages, setMessages,
    reproductions, setReproductions, stock, setStock, tasks, setTasks,
    vaccinations, setVaccinations, pendingPigs, setPendingPigs,
    assessments, setAssessments, capital, setCapital,
    salaries, setSalaries, advances, setAdvances, bonusRequests, setBonusRequests,
    salaryConfigs, setSalaryConfigs, auditLogs, setAuditLogs,
    users, setUsers,
    pushUndo, clearUndo, syncStatus, lastRefresh,
    globalRefreshing, refreshAll, page, setPage,
    allData,
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="app-shell" style={{
      fontFamily: "var(--font)",
      background: 'var(--background)', minHeight: '100vh', display: 'flex', flexDirection: 'column', color: 'var(--text)',
      backgroundImage: 'radial-gradient(ellipse 90% 50% at 50% -8%,rgba(34,197,94,.10) 0%,transparent 60%)',
    }}>

      {/* ── Session timeout warning ── */}
      {showTimeoutWarning && (
        <div style={{ position: 'fixed', bottom: 100, left: '50%', transform: 'translateX(-50%)', zIndex: 9997, background: 'rgba(245,158,11,.95)', color: '#fff', padding: '13px 22px', borderRadius: 14, fontWeight: 700, fontSize: 13, boxShadow: '0 8px 32px rgba(0,0,0,.25)', display: 'flex', alignItems: 'center', gap: 12 }}>
          ⏱️ Session expiring soon — tap anywhere to stay logged in
          <button onClick={resetInactivityTimer} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', background: '#fff', color: '#d97706', fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>Keep me in</button>
        </div>
      )}

      <header className="farmiq-toolbar">
        <div className="toolbar-brand" aria-label="FarmIQ Rwanda">
          <button
            type="button"
            className="toolbar-icon-button contents-toggle"
            onClick={() => setContentsOpen(open => !open)}
            aria-label={`${contentsOpen ? 'Close' : 'Open'} Contents pane`}
            aria-expanded={contentsOpen}
            title={`${contentsOpen ? 'Close' : 'Open'} Contents pane`}
          >
            {contentsOpen ? <PanelLeftClose size={19} /> : <PanelLeft size={19} />}
          </button>
          <span className="toolbar-brand-mark" aria-hidden="true">🐷</span>
          <span className="toolbar-brand-name">FarmIQ <span>Rwanda</span></span>
        </div>

        <div className={`toolbar-search-wrap${searchOpen ? ' mobile-search-open' : ''}`}>
          <Search className="toolbar-search-icon" size={18} aria-hidden="true" />
          <input
            ref={searchInputRef}
            className="toolbar-search-input"
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            onFocus={() => setSearchOpen(true)}
            placeholder="What do you want to do?"
            aria-label="Search pages"
            aria-keyshortcuts="Control+K"
          />
          <kbd className="toolbar-shortcut">Ctrl K</kbd>
          {searchQuery.trim() && searchOpen && (
            <div className="toolbar-search-results" role="listbox" aria-label="Matching pages">
              {searchResults.length ? searchResults.map(item => (
                <button
                  type="button"
                  key={item.id}
                  role="option"
                  aria-selected={page === item.id}
                  onClick={() => navigateFromSearch(item.id)}
                >
                  {item.label}
                </button>
              )) : <div className="toolbar-search-empty">No matching pages</div>}
            </div>
          )}
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className="toolbar-icon-button mobile-search-button"
            aria-label="Search pages"
            onClick={() => {
              setSearchOpen(open => !open);
              if (!searchOpen) requestAnimationFrame(() => searchInputRef.current?.focus());
            }}
          >
            <Search size={20} />
          </button>
          <div
            className="toolbar-sync-status"
            title={syncStatus.online ? (syncStatus.lastSync ? `Synced ${syncStatus.lastSync}` : 'Online') : 'Offline — changes saved locally'}
            aria-label={syncStatus.online ? 'Online' : 'Offline'}
          >
            <span className={`toolbar-sync-dot${syncStatus.syncing ? ' is-syncing' : ''}${!syncStatus.online ? ' is-offline' : ''}`} />
            <span className="toolbar-sync-label">{syncStatus.syncing ? 'Syncing' : syncStatus.online ? 'Synced' : 'Offline'}</span>
          </div>
          <NotificationBell user={user} />
          <div className="toolbar-profile" ref={profileMenuRef}>
            <button
              type="button"
              className="toolbar-profile-button"
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              onClick={() => {
                setProfileOpen(open => !open);
                setProfileMessage('');
              }}
            >
              <span className="toolbar-avatar">{(user?.name || user?.email || 'U').charAt(0).toUpperCase()}</span>
              <span className="toolbar-profile-name">{user?.name || user?.email}</span>
              <UserRound className="toolbar-profile-mobile-icon" size={20} />
            </button>
            {profileOpen && (
              <div className="toolbar-profile-menu">
                <div className="toolbar-profile-heading">
                  <strong>{user?.name || user?.email}</strong>
                  <span>{isAdmin ? 'Admin' : 'Worker'}</span>
                </div>
                <button type="button" onClick={requestPasswordReset}>
                  <KeyRound size={16} /> Change password
                </button>
                {profileMessage && <div className="toolbar-profile-message" role="status">{profileMessage}</div>}
                <button type="button" className="toolbar-logout-button" onClick={handleSignOut}>
                  <LogOut size={16} /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="app-workspace">
      {/* ── Mobile hamburger ── */}
      <button className="mob-hamburger" onClick={() => setSideOpen(o => !o)}>☰</button>
      {sideOpen && <div className="mob-overlay mob-overlay-show" onClick={() => setSideOpen(false)} />}
      {isCompactLayout && contentsOpen && (
        <button
          type="button"
          className="contents-overlay"
          aria-label="Close Contents pane"
          onClick={() => setContentsOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <div
        className={isMobile ? (sideOpen ? 'mob-side-open' : 'mob-side-closed') : ''}
        style={{
          width: 238, minHeight: 'calc(100vh - 68px)',
          background: 'linear-gradient(175deg,#071510 0%,#0c1f13 40%,#0f2516 100%)',
          borderRight: '1px solid rgba(74,222,128,.08)',
          padding: '0 0 30px', display: 'flex', flexDirection: 'column', flexShrink: 0,
          boxShadow: '6px 0 32px rgba(0,0,0,.28)',
          overflowY: 'auto',
        }}
      >
{/* Nav items */}
        <nav style={{ flex: 1, padding: '8px 0' }}>
          {navItems.map(({ id, l }) => {
            const active = page === id;
            return (
              <button
                key={id}
                className="side-nav-btn"
                onClick={() => { setPage(id); setPageKey(k => k + 1); if (isMobile) setSideOpen(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left',
                  padding: '9px 16px 9px 20px',
                  background: active ? 'rgba(74,222,128,.14)' : 'transparent',
                  border: 'none',
                  color: active ? '#c8f0d4' : 'rgba(255,255,255,.72)',
                  fontSize: 12.5, cursor: 'pointer',
                  borderLeft: active ? '3px solid #4ade80' : '3px solid transparent',
                  marginBottom: 1, fontFamily: 'inherit',
                  fontWeight: active ? 650 : 420, letterSpacing: active ? 0.1 : 0,
                  borderRadius: '0 10px 10px 0', transition: 'all .16s',
                  position: 'relative',
                }}
              >
                {active && <span className="nav-active-dot" style={{ marginRight: 2 }} />}
                {l}
              </button>
            );
          })}
        </nav>

        {/* User info + sign out */}
        <div style={{ marginTop: 'auto', padding: '14px 16px', borderTop: '1px solid rgba(255,255,255,.09)' }}>
          <button
            className="theme-toggle"
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            style={{ width: '100%', marginBottom: 10 }}
          >
            <span>{theme === 'dark' ? '🌙' : '☀️'}</span>
            <span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
            <span className="theme-toggle-track"><span /></span>
          </button>
        </div>
      </div>

      <aside
        className={`contents-pane${contentsOpen ? ' contents-pane-open' : ''}${isCompactLayout ? ' contents-pane-drawer' : ''}`}
        style={{ '--contents-width': `${contentsWidth}px` }}
        aria-label="Contents"
        aria-hidden={!contentsOpen}
      >
        <div className="contents-pane-header">
          <div>
            <span className="contents-eyebrow">Workspace</span>
            <h2>Contents</h2>
          </div>
          {isCompactLayout && (
            <button type="button" className="contents-close" onClick={() => setContentsOpen(false)} aria-label="Close Contents pane">
              <X size={18} />
            </button>
          )}
        </div>

        <section className="contents-section">
          <h3><Link2 size={14} /> Quick links</h3>
          <div className="contents-link-list">
            {quickLinks.map(item => (
              <button type="button" key={item.id} className={page === item.id || (!isAdmin && item.id === 'home' && page === 'whome') ? 'contents-link is-active' : 'contents-link'} onClick={() => navigateFromContents(item.id)}>
                <span className="contents-link-marker" />{item.label}
              </button>
            ))}
          </div>
        </section>

        <section className="contents-section">
          <h3><Pin size={14} /> Pinned pages</h3>
          <div className="contents-link-list">
            {pinnedPages.map(item => (
              <button type="button" key={item.id} className={page === item.id ? 'contents-link is-active' : 'contents-link'} onClick={() => navigateFromContents(item.id)}>
                <Pin size={12} className="contents-pin-icon" />{item.label}
              </button>
            ))}
          </div>
        </section>

        <section className="contents-section contents-alerts">
          <h3><AlertTriangle size={14} /> Alerts</h3>
          <button type="button" className="contents-alert" onClick={() => navigateFromContents(isAdmin ? 'stock' : 'feedentry')}>
            <span className={`contents-alert-dot${lowStockCount ? ' has-alert' : ''}`} />
            <span>Low stock</span><strong>{lowStockCount}</strong>
          </button>
          {isAdmin && (
            <button type="button" className="contents-alert" onClick={() => navigateFromContents('approvals')}>
              <span className={`contents-alert-dot${pendingDataCount ? ' has-alert' : ''}`} />
              <span>Pending approvals</span><strong>{pendingDataCount}</strong>
            </button>
          )}
        </section>
        {!isCompactLayout && (
          <div
            className="contents-resize-handle"
            role="separator"
            aria-label="Resize Contents pane"
            aria-orientation="vertical"
            aria-valuenow={contentsWidth}
            aria-valuemin={220}
            aria-valuemax={420}
            tabIndex={0}
            onPointerDown={event => {
              contentsResizing.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerUp={() => { contentsResizing.current = false; }}
            onKeyDown={event => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
              event.preventDefault();
              setContentsWidth(width => Math.min(420, Math.max(220, width + (event.key === 'ArrowRight' ? 12 : -12))));
            }}
          />
        )}
      </aside>

      {/* ── Main content area ── */}
      <ErrorBoundary><main
        className={`app-main${isMobile ? ' mob-main' : ''}`}
        style={{ flex: 1, padding: '22px 22px 52px 24px', overflowY: 'auto', background: 'transparent', minWidth: 0 }}
      >
        <section className={`app-ribbon${ribbonCollapsed ? ' app-ribbon-collapsed' : ''}`} aria-label="Main navigation">
          <div className="ribbon-tab-row">
            <nav className="ribbon-tabs" aria-label="Ribbon tabs">
            {visibleRibbonTabs.map(tab => (
              <button
                key={tab.name}
                type="button"
                className={`ribbon-tab${activeRibbon.name === tab.name ? ' ribbon-tab-active' : ''}`}
                aria-selected={activeRibbon.name === tab.name}
                onClick={() => setActiveRibbonTab(tab.name)}
              >
                <span aria-hidden="true">{tab.icon}</span>{tab.name}
              </button>
            ))}
            </nav>
            <button
              type="button"
              className="ribbon-collapse-button"
              aria-label={ribbonCollapsed ? 'Expand ribbon' : 'Collapse ribbon'}
              aria-expanded={!ribbonCollapsed}
              title={ribbonCollapsed ? 'Expand ribbon' : 'Collapse ribbon'}
              onClick={() => setRibbonCollapsed(collapsed => !collapsed)}
            >
              {ribbonCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>
          </div>
          {!ribbonCollapsed && <div className="ribbon-tools" role="group" aria-label={`${activeRibbon.name} tools`}>
            {activeRibbon.groups.map(group => (
              <div className="ribbon-group" key={group.name}>
                <div className="ribbon-group-tools">
                  {group.items.map(item => (
                    <button
                      type="button"
                      key={item.id}
                      className={`ribbon-tool${page === item.id ? ' ribbon-tool-active' : ''}${item.action ? ' ribbon-context-tool' : ''}`}
                      onClick={() => item.action ? runRibbonAction(item.action) : navigateFromRibbon(item.id)}
                      title={item.label}
                    >
                      <span className="ribbon-tool-icon" aria-hidden="true">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
                <span className="ribbon-group-name">{group.name}</span>
              </div>
            ))}
            {!activeRibbon.groups.some(group => group.items.length > 0) && (
              <div className="ribbon-empty">No tools available for this account.</div>
            )}
          </div>}
        </section>

        {/* Pull-to-refresh indicator */}
        {pullRefreshing && (
          <div style={{ textAlign: 'center', padding: '8px 0', color: '#16a34a', fontSize: 13, fontWeight: 600 }}>
            <span className="pull-refresh-icon">🔄</span> Refreshing…
          </div>
        )}

        {/*
          ── Page router ──────────────────────────────────────────────────────
          Each page component below receives commonProps spread in.
          Copy your existing page components from the HTML (§10–§28) and
          import them here — the props interface is identical to the HTML
          version, so no logic changes are needed.

          Example:
            import Dashboard    from './pages/Dashboard';
            import PigRecords   from './pages/PigRecords';
            ...

          Then in the router section below replace the <PlaceholderPage>
          tags with <Dashboard {...commonProps} />, etc.

          All the page components use these globals (still available via window):
            window._addAuditLog(action, detail, actor?)

          And these imported functions from firestore.js:
            setOnlineFarmData, getOnlineFarmData,
  subscribeToFarmData, fsSet, jbinAppend

          And these from firebase.js:
            isAdminUser, isAdminEmail, ADMIN_EMAIL

          No changes to component logic are needed — just imports.
        ────────────────────────────────────────────────────────────────────── */}

        <div key={pageKey} className={pageDir === 'left' ? 'fade-in' : 'fade-in'}>
          {page === 'home'          && isAdmin && <AHome {...commonProps} />}
{page === 'whome' && <WHome {...commonProps} logout={handleSignOut} />}
          {page === 'alerts'        && <SmartAlerts {...commonProps} />}
          {page === 'profitinsight' && <ProfitInsight {...commonProps} />}
          {page === 'feedefficiency'&& <FeedEfficiency {...commonProps} />}
          {page === 'pigperformance'&& <PigPerformance {...commonProps} />}
          {page === 'approvals'     && isAdmin && <ApprovalPanel {...commonProps} />}
          {page === 'ai'            && isAdmin && <AIAdvisor {...commonProps} />}
          {page === 'bigdata'       && isAdmin && <KPI {...commonProps} />}
          {page === 'market'        && <RWMarket {...commonProps} />}
          {page === 'reproduction'  && isAdmin && <ReproductionModule {...commonProps} />}
          {page === 'stock'         && isAdmin && <StockManager {...commonProps} />}
          {page === 'pigs'          && <Pigs {...commonProps} />}
          {page === 'feeding'       && <FeedLog {...commonProps} />}
              {page === 'ledger'      && isAdmin && <Ledger {...commonProps} />}
              {page === 'capital'     && isAdmin && <CapitalManager {...commonProps} />}
              {page === 'advances'    && <AdvanceManager {...commonProps} />}
            {page === 'bonus' && <BonusRequestManager {...commonProps} />}
              {page === 'financials'  && isAdmin && <Fin {...commonProps} />}
              {page === 'pnl'         && isAdmin && <ProfitLossAnalysis {...commonProps} />}
              {page === 'workers'     && isAdmin && <Workers {...commonProps} />}
              {page === 'performance' && isAdmin && <WorkerPerformance {...commonProps} />}
              {page === 'weeklyreport' && <WeeklyReport {...commonProps} />}
                {page === 'pdfreports' && <ProfessionalPDFGenerator {...commonProps} />}
              {page === 'kpi'         && isAdmin && <KPI {...commonProps} />}
          {page === 'sales'         && <SaleLog {...commonProps} />}
          {page === 'daylogs'       && <DLogs {...commonProps} />}
          {page === 'health'        && <VaccinationTracker {...commonProps} />}
          {page === 'payroll'       && isAdmin && <SalaryManager {...commonProps} />}
          {page === 'tasks'         && <TaskManager {...commonProps} />}
          {page === 'settings'      && <Settings {...commonProps} />}
          {page === 'audit'         && isAdmin && <AuditLog {...commonProps} />}
          {/* Worker-only routes */}
          {page === 'dailyentry'    && <DLogs {...commonProps} />}
          {page === 'feedentry'     && <FeedLog {...commonProps} />}
          {page === 'saleentry'     && <SaleLog {...commonProps} />}
          {page === 'buyentry' && <BuyEntry {...commonProps} />}
          {page === 'pigentry'      && <Pigs {...commonProps} />}
          {page === 'assessment'    && <WorkerPigAssessment {...commonProps} />}
        </div>
      </main></ErrorBoundary>
      </div>

      {/* ── Mobile bottom nav ── */}
      <nav className="mob-bottom-nav">
        {(isAdmin
          ? [['home','📊','Home'],['alerts','🔔','Alerts'],['pigs','🐷','Pigs'],['feeding','🌾','Feed'],['sales','💵','Sales']]
          : [['whome','🏠','Home'],['dailyentry','📋','Report'],['feedentry','🌾','Feed'],['saleentry','💵','Sale'],['pigentry','🐷','Pig']]
        ).map(([id, icon, label]) => (
          <button key={id} className={`mob-nav-btn${page === id ? ' mob-active' : ''}`} onClick={() => { setPage(id); setPageKey(k => k + 1); }}>
            <span className="mob-icon">{icon}</span>
            {label}
          </button>
        ))}
      </nav>

      <footer className="app-statusbar" aria-label="Application status">
        <span className="statusbar-item">
          <span className={`toolbar-sync-dot${syncStatus.syncing ? ' is-syncing' : ''}${!syncStatus.online ? ' is-offline' : ''}`} />
          <span>{syncStatus.syncing ? 'Syncing' : syncStatus.online ? 'Synced' : 'Saved locally'}</span>
        </span>
        <span className="statusbar-divider" aria-hidden="true" />
        <span className="statusbar-item"><UserRound size={13} />{isAdmin ? 'Admin' : 'Worker'}</span>
        <span className="statusbar-item">
          <CalendarDays size={13} />
          {new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeZone: 'Africa/Kigali' }).format(new Date())}
        </span>
        <span className="statusbar-item">
          {syncStatus.online ? <Wifi size={13} /> : <WifiOff size={13} />}
          {syncStatus.online ? 'Online' : 'Offline'}
        </span>
      </footer>

    </div>
  );
}

// ── Temporary placeholder shown until you wire in your page components ────────
function PlaceholderPage({ name }) {
  return (
    <div style={{ padding: 24, background: '#fff', borderRadius: 16, border: '1px solid #dde7dd', boxShadow: '0 1px 8px rgba(0,0,0,.05)' }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#111a11', marginBottom: 8 }}>{name}</div>
      <div style={{ color: '#526b58', fontSize: 14 }}>
        Import your existing <code>{name.replace(/\s/g, '')}</code> component from the HTML source and replace this placeholder in <code>App.jsx</code>.
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Root export — wraps everything in AuthProvider
// ═════════════════════════════════════════════════════════════════════════════
export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

/** Reads auth state from context and decides what to render. */
function AppContent() {
  const { user, loading, pendingApproval } = useAuth();

  useEffect(() => {
    const saved = localStorage.getItem('farmiq_theme');
    const theme = saved === 'dark' || saved === 'light'
      ? saved
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;
  }, []);

  // Show nothing while Firebase resolves initial auth state.
  // The splash screen (in index.html / main.jsx) handles the visual gap.
  if (loading && !user) return null;

  // Not logged in → show Login
  if (!user) return <Login />;

  // Logged in → show full app shell
  return <AppShell />;
}
