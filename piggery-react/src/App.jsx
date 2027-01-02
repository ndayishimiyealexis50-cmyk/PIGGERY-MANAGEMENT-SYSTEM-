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

import NotificationBell from './components/NotificationBell';
import SaveToast from './components/SaveToast';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Settings from './pages/Settings';
import MigrateData from './pages/MigrateData';
import FarmRequestAccess from './pages/FarmRequestAccess';
import SuperAdminFarms from './pages/SuperAdminFarms';
import FarmAdminWorkspace from './pages/FarmAdminWorkspace';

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
import { addRecord, subscribeCollection } from './lib/db';
import { setDoc, where } from 'firebase/firestore';
import { db } from './lib/firebase';
import { signOut } from 'firebase/auth';
import { auth } from './lib/firebase';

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
import KPIDashboard       from './pages/KPIDashboard';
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
import WorkerMyContract from './components/WorkerMyContract';
import MySalary from './pages/MySalary';
import ProfessionalPDFGenerator from './pages/ProfessionalPDFGenerator';
import AdvanceManager  from './pages/AdvanceManager';
import BonusRequestManager from './components/BonusRequestManager';
import Workers         from './pages/Workers';
import WorkerPerformance from './pages/WorkerPerformance';
import Fin             from './pages/Fin';
import AIPrediction       from './pages/AIPrediction';
import BigData            from './pages/BigData';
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

// ── Which pages each job position can see (names must match jobTitle in Firestore)
const JOB_PAGES = {
  farm_manager:   ['dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry', 'assessment', 'health', 'tasks'],
  sales_officer:  ['saleentry', 'buyentry'],
  feed_officer:   ['feedentry', 'buyentry'],
  pig_caretaker:  ['dailyentry', 'feedentry', 'pigentry', 'assessment'],
  health_officer: ['health', 'assessment', 'dailyentry'],
  data_entry:     ['dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry'],
};
const COMMON_PAGES = ['whome', 'advances', 'bonus', 'mycontract', 'mysalary'];
const DEFAULT_WORKER_PAGES = ['dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry', 'assessment'];

function workerCanOpen(jobTitle, id) {
  return COMMON_PAGES.includes(id) || (JOB_PAGES[jobTitle] || DEFAULT_WORKER_PAGES).includes(id);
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
  const [page,           setPage]           = useState('home');
  const [activeRibbonTab, setActiveRibbonTab] = useState('Home');
  const [sideOpen,       setSideOpen]       = useState(false);
  const [expandedNavGroup, setExpandedNavGroup] = useState(null);
  const [isMobile,       setIsMobile]       = useState(window.innerWidth <= 768);
  const [pageKey,        setPageKey]        = useState(0);
  const [pageDir,        setPageDir]        = useState('right');
  const [globalRefreshing, setGlobalRefreshing] = useState(false);
  const [lastRefresh,    setLastRefresh]    = useState('');
  const [undoStack,      setUndoStack]      = useState([]);
  const [undoToast,      setUndoToast]      = useState(null);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const [showApiModal,   setShowApiModal]   = useState(false);
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);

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
    const fn = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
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
    setAuditLogs(prev => [entry, ...prev].slice(0, 500));
    addRecord('auditLogs', entry).catch(e => console.error('Audit log add error:', e));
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
      : ['whome', 'dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry', 'assessment']
          .filter(id => workerCanOpen(user?.jobTitle, id));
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
    if (Array.isArray(data.logs))          setLogs(data.logs);
    if (Array.isArray(data.messages))      setMessages(data.messages);
    if (Array.isArray(data.sessions))      setSessions(data.sessions);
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
    const unsubscribePigs = subscribeCollection('pigs', setPigs);
    const unsubscribeSales = subscribeCollection('sales', setSales);
    const unsubscribeFeeds = subscribeCollection('feeds', setFeeds);
    const unsubscribeExpenses = subscribeCollection('expenses', items => {
      setExpenses(items);
      setExpensesLoaded(true);
    });
    const unsubscribeIncomes = subscribeCollection('incomes', items => {
      setIncomes(items);
      setIncomesLoaded(true);
    });
    const unsubscribeStock = subscribeCollection('stock', items => {
      setStock(items);
      setStockLoaded(true);
    });
    const unsubscribeTasks = subscribeCollection('tasks', setTasks);
    const unsubscribeVaccinations = subscribeCollection('vaccinations', setVaccinations);
    const unsubscribeReproductions = subscribeCollection('reproductions', items => {
      setReproductions(items);
      setReproLoaded(true);
    });
    const unsubscribePendingPigs = subscribeCollection('pendingPigs', setPendingPigs);
    const unsubscribeAssessments = subscribeCollection('assessments', setAssessments);
    const isAdmin = isAdminEmail(user?.email) || user?.role?.toLowerCase() === 'admin';
    const workerUid = auth.currentUser?.uid || user?.uid || user?.id;
  const unsubscribeAdvances = subscribeCollection('advances', setAdvances,
      isAdmin || user?.jobTitle === 'hr_officer' ? [] : [where('workerId', '==', workerUid)]);
  const unsubscribeBonusRequests = subscribeCollection('bonusRequests', setBonusRequests,
      isAdmin || user?.jobTitle === 'hr_officer' ? [] : [where('workerId', '==', workerUid)]);
    const unsubscribeSalaries = isAdmin || user?.jobTitle === 'hr_officer'
      ? subscribeCollection('salaries', setSalaries)
      : workerUid
        ? subscribeCollection('salaries', setSalaries, [where('workerId', '==', workerUid)])
        : () => {};
    const unsubscribeSalaryConfigs = isAdmin|| user?.jobTitle === 'hr_officer'
      ? subscribeCollection('salaryConfigs', setSalaryConfigs)
      : workerUid
        ? subscribeCollection('salaryConfigs', setSalaryConfigs, [where('workerId', '==', workerUid)])
        : () => {};
    const unsubscribeAuditLogs = isAdmin
      ? subscribeCollection('auditLogs', setAuditLogs)
      : () => {};

    // Load all farm data once
    getOnlineFarmData()
      .then(async data => {
        applyFarmData({ ...data, __loadCapital: true });
        dataLoaded.current = true;
        setPigsLoaded(true); setFeedsLoaded(true); setSalesLoaded(true);
        setLogsLoaded(true); setExpensesLoaded(true); setIncomesLoaded(true);
        setMessagesLoaded(true); setReproLoaded(true); setStockLoaded(true);
        setCapitalLoaded(true); setSessionsLoaded(true);
      })
      .catch(e => {
        console.error('initial farm load error', e);
        dataLoaded.current = true;
        setPigsLoaded(true); setFeedsLoaded(true); setSalesLoaded(true);
        setLogsLoaded(true); setExpensesLoaded(true); setIncomesLoaded(true);
        setMessagesLoaded(true); setReproLoaded(true); setStockLoaded(true);
        setCapitalLoaded(true); setSessionsLoaded(true);
      });

    return () => {
      unsubscribe();
      unsubscribePigs();
      unsubscribeSales();
      unsubscribeFeeds();
      unsubscribeExpenses();
      unsubscribeIncomes();
      unsubscribeStock();
      unsubscribeTasks();
      unsubscribeVaccinations();
      unsubscribeReproductions();
      unsubscribePendingPigs();
      unsubscribeAssessments();
      unsubscribeAdvances();
      unsubscribeBonusRequests();
      unsubscribeSalaries();
      unsubscribeSalaryConfigs();
      unsubscribeAuditLogs();
    };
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
    { id: 'bonus',        l: '🎁 Bonuses' },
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
    { id: 'migrate',       l: '🔄 Migrate Data' },
    { id: 'audit',         l: '🔐 Audit Log' },
  ];

  const workerNav = [
    { id: 'whome',       l: '🏠 My Home' },
    { id: 'dailyentry',  l: '📋 Daily Report' },
    { id: 'feedentry',   l: '🌾 Feed Entry' },
    { id: 'saleentry',   l: '💵 Sale Entry' },
    { id: 'buyentry',    l: '🛒 Buy Entry' },
    { id: 'pigentry',    l: '🐷 Register Pig' },
    { id: 'assessment',  l: '📐 Assessment' },
    { id: 'advances',    l: '💰 Advance Request' },
    { id: 'bonus',       l: '🎁 Bonus Request' },
    { id: 'mycontract', l: 'My Contract' },
    { id: 'mysalary', l: 'My Salary' },
    { id: 'health', l: '🏥 Health' },
    { id: 'tasks',  l: '✅ Tasks' },
  ];

  const navItems = isAdmin ? adminNav : workerNav.filter(item => workerCanOpen(user?.jobTitle, item.id));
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
      { name: 'Requests', items: isAdmin
        ? [{ id: 'advances', icon: '🌱', label: 'Advances' }, { id: 'bonus', icon: '🎁', label: 'Bonuses' }]
        : [{ id: 'advances', icon: '🌱', label: 'Advance Request' }, { id: 'bonus', icon: '🎁', label: 'Bonus Request' }] },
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
      { name: 'Management', items: [{ id: 'tasks', icon: '✅', label: 'Tasks' }, { id: 'settings', icon: '⚙️', label: 'Settings' }, { id: 'migrate', icon: '🔄', label: 'Migrate Data' }, { id: 'audit', icon: '🔐', label: 'Audit Log' }] },
      { name: 'Market', items: [{ id: 'market', icon: '📈', label: 'RW Market' }] },
    ] },
  ].map(tab => ({
    ...tab,
    groups: tab.groups.map(group => ({
      ...group,
      items: group.items.filter(item => navItems.some(navItem => navItem.id === item.id) || item.id === 'migrate' && isAdmin || (!isAdmin && item.id === 'whome')),
    })),
  }));
  const pageRibbonTab = ribbonTabs.find(tab => tab.groups.some(group => group.items.some(item => item.id === page)))?.name;
  useEffect(() => {
    if (pageRibbonTab) setActiveRibbonTab(pageRibbonTab);
  }, [pageRibbonTab]);
  const activeRibbon = ribbonTabs.find(tab => tab.name === activeRibbonTab) || ribbonTabs[0];
  function navigateFromRibbon(id) {
    setPage(id);
    setPageKey(key => key + 1);
  }
  const navGroupDefinitions = isAdmin
    ? [
        { title: 'Overview & Insights', ids: ['home', 'alerts', 'profitinsight', 'feedefficiency', 'pigperformance', 'ai', 'bigdata', 'pnl', 'market', 'kpi'] },
        { title: 'Farm Operations', ids: ['reproduction', 'stock', 'pigs', 'feeding', 'sales', 'daylogs', 'health'] },
        { title: 'Approvals & Tasks', ids: ['approvals', 'tasks'] },
        { title: 'Finance', ids: ['ledger', 'capital', 'advances', 'financials', 'payroll'] },
        { title: 'People', ids: ['workers', 'performance'] },
        { title: 'Reports', ids: ['weeklyreport', 'pdfreports'] },
        { title: 'Administration', ids: ['settings', 'migrate', 'audit'] },
      ]
    : [
        { title: 'Overview', ids: ['whome'] },
        { title: 'Health & Tasks', ids: ['health', 'tasks'] },
        { title: 'Daily Work', ids: ['dailyentry', 'feedentry', 'pigentry', 'assessment'] },
        { title: 'Sales & Purchases', ids: ['saleentry', 'buyentry'] },
        { title: 'Requests', ids: ['advances', 'bonus'] },
        { title: 'My Account', ids: ['mycontract', 'mysalary'] },
      ];
  const navGroups = navGroupDefinitions.map(group => ({
    ...group,
    items: group.ids.map(id => navItems.find(item => item.id === id)).filter(Boolean),
  }));

  useEffect(() => {
    const activeGroup = navGroups.find(group => group.items.some(item => item.id === page));
    if (activeGroup) setExpandedNavGroup(activeGroup.title);
  }, [page, isAdmin]);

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
    users, setUsers, usersLoaded,
    pushUndo, clearUndo, syncStatus, lastRefresh,
    globalRefreshing, refreshAll, page, setPage,
    allData,
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div style={{
      fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif",
      background: 'var(--background)', minHeight: '100vh', display: 'flex', color: 'var(--text)',
      backgroundImage: 'none',
    }}>
      <SaveToast />

      {/* ── Session timeout warning ── */}
      {showTimeoutWarning && (
        <div style={{ position: 'fixed', bottom: 100, left: '50%', transform: 'translateX(-50%)', zIndex: 9997, background: 'rgba(245,158,11,.95)', color: '#fff', padding: '13px 22px', borderRadius: 14, fontWeight: 700, fontSize: 13, boxShadow: '0 8px 32px rgba(0,0,0,.25)', display: 'flex', alignItems: 'center', gap: 12 }}>
          ⏱️ Session expiring soon — tap anywhere to stay logged in
          <button onClick={resetInactivityTimer} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', background: '#fff', color: '#d97706', fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>Keep me in</button>
        </div>
      )}

      {/* ── Mobile hamburger ── */}
      <button className="mob-hamburger" onClick={() => setSideOpen(o => !o)}>☰</button>
      {sideOpen && <div className="mob-overlay mob-overlay-show" onClick={() => setSideOpen(false)} />}

      {/* ── Sidebar ── */}
      <div
        className={isMobile ? (sideOpen ? 'mob-side-open' : 'mob-side-closed') : ''}
        style={{
          width: 238, minHeight: '100vh',
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          padding: 0, display: 'flex', flexDirection: 'column', flexShrink: 0,
          boxShadow: '2px 0 10px rgba(0,0,0,.035)',
          overflowY: 'auto',
        }}
      >
        {/* Logo */}
        <div style={{ padding: '22px 20px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--primary-soft)', border: '1.5px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🐷</div>
            <div>
              <div style={{ color: 'var(--text)', fontWeight: 800, fontSize: 15, letterSpacing: -0.3 }}>Farm<span style={{ color: 'var(--primary)' }}>IQ</span></div>
              <div style={{ color: 'var(--text-muted)', fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700 }}>Rwanda</div>
            </div>
          </div>
          {/* Sync status dot */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: 10, color: syncStatus.online ? 'var(--success)' : '#dc2626' }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: syncStatus.online ? 'var(--primary)' : '#dc2626' }} />
            {syncStatus.online ? (syncStatus.lastSync ? `Synced ${syncStatus.lastSync}` : 'Online') : 'Offline — changes saved locally'}
          </div>
        </div>

    <div style={{ padding: '6px 14px' }}><NotificationBell user={user} onOpenApprovals={() => { setActiveRibbonTab('Approvals'); setPage('approvals'); setSideOpen(false); }} /></div>
{/* Nav items */}
        <nav style={{ flex: 1, padding: '8px 0' }}>
          {navGroups.map(({ title, items }) => {
            const expanded = expandedNavGroup === title;
            return (
              <div key={title}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpandedNavGroup(expanded ? null : title)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    width: '100%', padding: '10px 17px 7px 20px', border: 'none',
                    background: 'transparent', color: 'rgba(255,255,255,.48)',
                    fontSize: 9.5, fontWeight: 750, letterSpacing: 1.25,
                    textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  {title}
                  <span aria-hidden="true" style={{ fontSize: 14, lineHeight: 1, color: 'rgba(255,255,255,.55)' }}>
                    {expanded ? '⌄' : '›'}
                  </span>
                </button>
                {expanded && items.map(({ id, l }) => {
                  const active = page === id;
                  return (
                    <button
                      key={id}
                      className="side-nav-btn"
                      onClick={() => { setPage(id); setPageKey(k => k + 1); if (isMobile) setSideOpen(false); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left',
                        padding: '9px 16px 9px 20px',
                        background: active ? 'var(--primary-soft)' : 'transparent',
                        border: 'none',
                        color: active ? 'var(--primary)' : 'var(--text)',
                        fontSize: 12.5, cursor: 'pointer',
                        borderLeft: active ? '3px solid var(--primary)' : '3px solid transparent',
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
              </div>
            );
          })}
        </nav>

        {/* User info + sign out */}
        <div style={{ marginTop: 'auto', padding: '14px 16px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 9, background: 'var(--primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>
              {isAdmin ? '👑' : '👷'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: 'var(--text)', fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name || user?.email}</div>
              <div style={{ color: 'var(--primary)', fontSize: 9.5, textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 700 }}>{isAdmin ? 'Admin' : (user?.jobTitle?.replace(/_/g, ' ') || 'Worker')}</div>
            </div>
          </div>
          <button
            style={{ width: '100%', padding: '7px 12px', borderRadius: 8, border: '1px solid rgba(239,68,68,.28)', background: 'rgba(239,68,68,.07)', color: '#f87171', fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', transition: 'all .18s', letterSpacing: 0.1 }}
            onClick={handleSignOut}
          >
            Sign Out →
          </button>
        </div>
      </div>

      {/* ── Main content area ── */}
      <ErrorBoundary><main
        className={isMobile ? 'mob-main' : ''}
        style={{ flex: 1, padding: '22px 22px 22px 24px', overflowY: 'auto', background: 'transparent', minWidth: 0, maxWidth: 900 }}
      >

        <section className="app-ribbon" aria-label="Main navigation">
          <nav className="ribbon-tabs" aria-label="Ribbon tabs">
            {ribbonTabs.map(tab => (
              <button
                key={tab.name}
                type="button"
                className={`ribbon-tab${activeRibbonTab === tab.name ? ' ribbon-tab-active' : ''}`}
                aria-selected={activeRibbonTab === tab.name}
                onClick={() => setActiveRibbonTab(tab.name)}
              >
                <span aria-hidden="true">{tab.icon}</span>{tab.name}
              </button>
            ))}
          </nav>
          <div className="ribbon-tools" role="group" aria-label={`${activeRibbon.name} tools`}>
            {activeRibbon.groups.map(group => (
              <div className="ribbon-group" key={group.name}>
                <div className="ribbon-group-tools">
                  {group.items.map(item => (
                    <button
                      type="button"
                      key={item.id}
                      className={`ribbon-tool${page === item.id ? ' ribbon-tool-active' : ''}`}
                      onClick={() => navigateFromRibbon(item.id)}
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
          </div>
        </section>

        {/* Pull-to-refresh indicator */}
        {pullRefreshing && (
          <div style={{ textAlign: 'center', padding: '8px 0', color: 'var(--primary)', fontSize: 13, fontWeight: 600 }}>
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

          Wire each route to its page component with {...commonProps}.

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
          {page === 'bigdata'       && isAdmin && <BigData {...commonProps} />}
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
                {page === 'mycontract' && <WorkerMyContract {...commonProps} />}
                {page === 'mysalary' && <MySalary {...commonProps} />}
                {page === 'pdfreports' && <ProfessionalPDFGenerator {...commonProps} />}
              {page === 'kpi'         && isAdmin && <KPIDashboard {...commonProps} />}
          {page === 'sales'         && <SaleLog {...commonProps} />}
          {page === 'daylogs'       && <DLogs {...commonProps} />}
          {page === 'health'        && <VaccinationTracker {...commonProps} />}
          {page === 'payroll'       && isAdmin && <SalaryManager {...commonProps} />}
          {page === 'tasks'         && <TaskManager {...commonProps} />}
          {page === 'settings'      && <Settings {...commonProps} />}
          {page === 'migrate'       && isAdmin && <MigrateData users={users} usersLoaded={usersLoaded} isAdmin={isAdmin} />}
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

      {/* ── Mobile bottom nav ── */}
      <nav className="mob-bottom-nav">
        {(isAdmin
          ? [['home','📊','Home'],['alerts','🔔','Alerts'],['pigs','🐷','Pigs'],['feeding','🌾','Feed'],['sales','💵','Sales']]
          : [['whome','🏠','Home'],['dailyentry','📋','Report'],['feedentry','🌾','Feed'],['saleentry','💵','Sale'],['pigentry','🐷','Pig']]
        ).filter(([id]) => isAdmin || workerCanOpen(user?.jobTitle, id)).map(([id, icon, label]) => (
          <button key={id} className={`mob-nav-btn${page === id ? ' mob-active' : ''}`} onClick={() => { setPage(id); setPageKey(k => k + 1); }}>
            <span className="mob-icon">{icon}</span>
            {label}
          </button>
        ))}
      </nav>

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
  const { user, loading, logout } = useAuth();

  if (loading) return null;

  // Not logged in → show Login
  if (!user) return <Login />;

  if (user.isSuperAdmin) return <SuperAdminFarms user={user} logout={logout} />;

  if (user.role === 'farm_admin' && user.farmId) {
    return <FarmAdminWorkspace user={user} logout={logout} />;
  }

  if (
    user.role === 'farm_request_required' ||
    user.role === 'farm_requester' ||
    user.role === 'farm_admin' ||
    user.farmRequestStatus
  ) {
    return <FarmRequestAccess user={user} logout={logout} />;
  }

  if (user.removed && !isAdminEmail(user.email)) {
    return (
      <div style={{ padding: 30, textAlign: 'center' }}>
        <p>Your account has been removed. Contact the admin.</p>
        <button onClick={logout}>Sign out</button>
      </div>
    );
  }

  // Logged in → show full app shell
  return <AppShell />;}

