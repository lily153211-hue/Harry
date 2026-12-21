import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type {
  ActivityLog,
  AdminTab,
  Announcement,
  AppNotification,
  AppPage,
  ColorMode,
  ContactMessage,
  EquipmentCategory,
  RepairStatus,
  RepairTicket,
  SafeUser,
  SeasonTheme,
  SiteSettings,
  Technician,
  UrgencyLevel,
  User,
  UserRole,
  UserTab,
} from '../types';
import { REPAIR_STATUS_META } from '../types';
import {
  getCsrfToken,
  hasRole,
  hashPassword,
  isValidEmail,
  isValidPhone,
  isValidUsername,
  rotateCsrfToken,
  sanitizeText,
  SESSION_TIMEOUT_MS,
  toSafeUser,
  verifyCsrfToken,
  verifyPassword,
} from '../services/security';
import { storageRepo } from '../services/storage';
import {
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CONTACT_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_REPAIRS,
  INITIAL_SITE_SETTINGS,
  INITIAL_TECHNICIANS,
  INITIAL_USERS,
} from '../services/seedData';
import { generateTicketCode } from '../utils/format';
import { auth, googleProvider } from '../services/firebase';
import {
  createActivityLogDoc,
  createContactMessageDoc,
  createNotificationDoc,
  createRepairAtomic,
  deleteAnnouncementDoc,
  deleteTechnicianDoc,
  fetchAllUsersAdmin,
  fetchContactMessages,
  fetchNotificationsForUser,
  fetchPublicAnnouncements,
  fetchPublicRepairStatus,
  fetchPublicSiteSettings,
  fetchRepairsForUser,
  fetchTechniciansAdmin,
  markNotificationReadDoc,
  type PublicRepairStatusRecord,
  replyContactMessageDoc,
  saveAnnouncementDoc,
  savePublicSiteSettings,
  saveTechnicianDoc,
  syncSignedInUserProfile,
  updateRepairAtomic,
  updateUserProfileDoc,
} from '../services/firestoreService';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface RegisterInput {
  fullName: string;
  username: string;
  password: string;
  confirmPassword: string;
  email: string;
  phone: string;
  department: string;
}

interface CreateRepairInput {
  reporterName: string;
  department: string;
  phone: string;
  category: EquipmentCategory;
  equipmentName: string;
  assetNumber?: string;
  location: string;
  description: string;
  urgency: UrgencyLevel;
  imageDataUrl?: string;
}

interface UpdateTicketInput {
  status: RepairStatus;
  technicianId?: string;
  note: string;
  repairResult?: string;
}

interface AppContextValue {
  // Navigation
  page: AppPage;
  setPage: (page: AppPage) => void;
  userTab: UserTab;
  setUserTab: (tab: UserTab) => void;
  adminTab: AdminTab;
  setAdminTab: (tab: AdminTab) => void;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;
  draftCategory: EquipmentCategory | null;
  setDraftCategory: (cat: EquipmentCategory | null) => void;

  // Appearance
  colorMode: ColorMode;
  toggleColorMode: () => void;
  activeSeason: SeasonTheme;
  setSeasonOverride: (season: SeasonTheme | null) => void;

  // Auth
  currentUser: SafeUser | null;
  authReady: boolean;
  isFirebaseSession: boolean;
  firebaseProjectId: string;
  csrfToken: string;
  login: (username: string, password: string) => Promise<ActionResult>;
  loginWithGoogle: () => Promise<ActionResult>;
  register: (input: RegisterInput) => Promise<ActionResult>;
  logout: (reason?: string) => void;
  logoutConfirmOpen: boolean;
  requestLogout: () => void;
  cancelLogout: () => void;
  lookupPublicTicket: (ticketCode: string) => Promise<PublicRepairStatusRecord | null>;

  // Data
  users: SafeUser[];
  technicians: Technician[];
  repairs: RepairTicket[];
  notifications: AppNotification[];
  myNotifications: AppNotification[];
  unreadCount: number;
  logs: ActivityLog[];
  announcements: Announcement[];
  messages: ContactMessage[];
  settings: SiteSettings;

  // Mutations
  createRepair: (input: CreateRepairInput) => ActionResult;
  cancelOwnRepair: (ticketId: string, reason: string) => ActionResult;
  adminUpdateTicket: (ticketId: string, input: UpdateTicketInput) => ActionResult;

  updateOwnProfile: (data: {
    fullName: string;
    email: string;
    phone: string;
    department: string;
  }) => ActionResult;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<ActionResult>;

  adminUpdateMember: (
    userId: string,
    data: {
      fullName: string;
      email: string;
      phone: string;
      department: string;
      role: UserRole;
      status: 'active' | 'suspended';
    }
  ) => ActionResult;

  adminSaveTechnician: (
    tech: Omit<Technician, 'id' | 'joinedAt'>,
    editingId?: string
  ) => ActionResult;
  adminDeleteTechnician: (techId: string) => ActionResult;

  adminUpdateSettings: (next: Omit<SiteSettings, 'updatedAt'>) => ActionResult;
  adminSaveAnnouncement: (
    ann: Omit<Announcement, 'id' | 'publishedAt'>,
    editingId?: string
  ) => ActionResult;
  adminDeleteAnnouncement: (annId: string) => ActionResult;

  sendContactMessage: (data: {
    senderName: string;
    email: string;
    phone: string;
    topic: string;
    message: string;
  }) => ActionResult;
  adminReplyMessage: (messageId: string, reply: string) => ActionResult;

  markNotificationRead: (notiId: string) => void;
  markAllNotificationsRead: () => void;
  adminResetDemoData: () => ActionResult;

  // Feedback
  toasts: ToastItem[];
  showToast: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [rawUsers, setRawUsers] = useState<User[]>(() => storageRepo.loadUsers());
  const [technicians, setTechnicians] = useState<Technician[]>(() => storageRepo.loadTechnicians());
  const [repairs, setRepairs] = useState<RepairTicket[]>(() => storageRepo.loadRepairs());
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    storageRepo.loadNotifications()
  );
  const [logs, setLogs] = useState<ActivityLog[]>(() => storageRepo.loadLogs());
  const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
    storageRepo.loadAnnouncements()
  );
  const [messages, setMessages] = useState<ContactMessage[]>(() => storageRepo.loadMessages());
  const [settings, setSettings] = useState<SiteSettings>(() => storageRepo.loadSettings());

  const initialPrefs = useMemo(() => storageRepo.loadPreferences(), []);
  const [colorMode, setColorMode] = useState<ColorMode>(initialPrefs.colorMode);
  const [seasonOverride, setSeasonOverrideState] = useState<SeasonTheme | null>(
    initialPrefs.seasonOverride
  );

  const [csrfToken, setCsrfToken] = useState<string>(() => getCsrfToken());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    const sess = storageRepo.loadSession();
    if (!sess) return null;
    if (Date.now() - sess.lastActiveAt > SESSION_TIMEOUT_MS) {
      storageRepo.saveSession(null);
      return null;
    }
    const found = storageRepo.loadUsers().find((u) => u.id === sess.userId && u.status === 'active');
    return found ? found.id : null;
  });

  const [page, setPageRaw] = useState<AppPage>(() => {
    const sess = storageRepo.loadSession();
    if (sess && Date.now() - sess.lastActiveAt <= SESSION_TIMEOUT_MS) {
      const found = storageRepo.loadUsers().find((u) => u.id === sess.userId && u.status === 'active');
      if (found) return found.role === 'admin' ? 'admin_dashboard' : 'user_dashboard';
    }
    return 'home';
  });

  const [userTab, setUserTab] = useState<UserTab>('overview');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [draftCategory, setDraftCategory] = useState<EquipmentCategory | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimers = useRef<Map<string, number>>(new Map());
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseSession, setIsFirebaseSession] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const firebaseProjectId = 'harry-15aad';

  const currentUser = useMemo<SafeUser | null>(() => {
    if (!currentUserId) return null;
    const found = rawUsers.find((u) => u.id === currentUserId && u.status === 'active');
    return found ? toSafeUser(found) : null;
  }, [currentUserId, rawUsers]);

  const users = useMemo<SafeUser[]>(() => rawUsers.map(toSafeUser), [rawUsers]);
  const activeSeason: SeasonTheme = seasonOverride ?? settings.defaultSeason;

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastItem['type'], message: string) => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      const timer = window.setTimeout(() => dismissToast(id), 4200);
      toastTimers.current.set(id, timer);
    },
    [dismissToast]
  );

  // Sync HTML dark class and seasonal data attribute
  useEffect(() => {
    const root = document.documentElement;
    if (colorMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-season', activeSeason);
    document.title = settings.siteName || 'Harry แจ้งซ่อมคอมพิวเตอร์ออนไลน์';
    storageRepo.savePreferences({ colorMode, seasonOverride });
  }, [colorMode, seasonOverride, activeSeason, settings.siteName]);

  // Persist repository data changes (only when not overriding with remote-only session cache)
  useEffect(() => storageRepo.saveUsers(rawUsers), [rawUsers]);
  useEffect(() => storageRepo.saveTechnicians(technicians), [technicians]);
  useEffect(() => storageRepo.saveRepairs(repairs), [repairs]);
  useEffect(() => storageRepo.saveNotifications(notifications), [notifications]);
  useEffect(() => storageRepo.saveLogs(logs), [logs]);
  useEffect(() => storageRepo.saveAnnouncements(announcements), [announcements]);
  useEffect(() => storageRepo.saveMessages(messages), [messages]);
  useEffect(() => storageRepo.saveSettings(settings), [settings]);

  // Load public Firestore settings & announcements once at boot
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [remoteSettings, remoteAnns] = await Promise.all([
          fetchPublicSiteSettings(),
          fetchPublicAnnouncements(),
        ]);
        if (!active) return;
        if (remoteSettings) setSettings(remoteSettings);
        if (remoteAnns.length > 0) setAnnouncements(remoteAnns);
      } catch (err) {
        console.warn('Public Firestore bootstrap skipped:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Listen to Firebase Google Auth state and hydrate scoped Firestore collections
  const hydrateFirebaseUser = useCallback(async (uid: string, isAdmin: boolean) => {
    try {
      const [remoteRepairs, remoteNotis, remoteMsgs] = await Promise.all([
        fetchRepairsForUser(uid, isAdmin),
        fetchNotificationsForUser(uid, isAdmin),
        fetchContactMessages(uid, isAdmin),
      ]);
      setRepairs(remoteRepairs);
      setNotifications(remoteNotis);
      setMessages(remoteMsgs);

      if (isAdmin) {
        const [remoteUsers, remoteTechs] = await Promise.all([
          fetchAllUsersAdmin(),
          fetchTechniciansAdmin(),
        ]);
        if (remoteUsers.length > 0) {
          setRawUsers(
            remoteUsers.map((u) => ({
              ...u,
              passwordHash: '__FIREBASE_GOOGLE_AUTH__',
            }))
          );
        }
        setTechnicians(remoteTechs);
      }
    } catch (err) {
      console.error('Firestore hydration failed:', err);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || !fbUser.email) {
        setIsFirebaseSession(false);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await syncSignedInUserProfile(
          fbUser.uid,
          fbUser.email,
          fbUser.displayName,
          fbUser.emailVerified
        );

        setRawUsers((prev) => {
          const exists = prev.some((u) => u.id === profile.id);
          const merged: User = { ...profile, passwordHash: '__FIREBASE_GOOGLE_AUTH__' };
          return exists
            ? prev.map((u) => (u.id === profile.id ? merged : u))
            : [merged, ...prev];
        });
        setCurrentUserId(profile.id);
        setIsFirebaseSession(true);
        storageRepo.saveSession({
          userId: profile.id,
          issuedAt: Date.now(),
          lastActiveAt: Date.now(),
        });
        setCsrfToken(rotateCsrfToken());

        await hydrateFirebaseUser(profile.id, profile.role === 'admin');
        setPageRaw(profile.role === 'admin' ? 'admin_dashboard' : 'user_dashboard');
      } catch (err) {
        console.error('Failed to sync Firebase Google user:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [hydrateFirebaseUser]);

  const appendLog = useCallback(
    (actor: Pick<SafeUser, 'id' | 'fullName' | 'role'>, action: string, target: string, details: string) => {
      const entry: ActivityLog = {
        id: makeId('log'),
        actorId: actor.id,
        actorName: actor.fullName,
        actorRole: actor.role,
        action,
        target,
        details,
        timestamp: new Date().toISOString(),
      };
      setLogs((prev) => [entry, ...prev].slice(0, 300));
      if (auth.currentUser && actor.id === auth.currentUser.uid) {
        void createActivityLogDoc(entry).catch((err) => console.warn('Log sync skipped:', err));
      }
    },
    []
  );

  const pushNotification = useCallback(
    (noti: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => {
      const next: AppNotification = {
        ...noti,
        id: makeId('noti'),
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [next, ...prev].slice(0, 150));
      if (auth.currentUser) {
        void createNotificationDoc(next).catch((err) => console.warn('Noti sync skipped:', err));
      }
    },
    []
  );

  const requestLogout = useCallback(() => {
    setLogoutConfirmOpen(true);
  }, []);

  const cancelLogout = useCallback(() => {
    setLogoutConfirmOpen(false);
  }, []);

  const logout = useCallback(
    (reason?: string) => {
      setLogoutConfirmOpen(false);
      if (currentUser) {
        appendLog(
          currentUser,
          'ออกจากระบบ',
          currentUser.role === 'admin' ? 'Admin Console' : 'User Portal',
          reason ?? 'ออกจากระบบโดยผู้ใช้งาน'
        );
      }
      if (auth.currentUser) {
        void signOut(auth).catch((err) => console.warn('Sign out error:', err));
      }
      setIsFirebaseSession(false);
      setCurrentUserId(null);
      storageRepo.saveSession(null);
      setCsrfToken(rotateCsrfToken());
      setPageRaw('home');
      setSelectedTicketId(null);
      showToast('info', reason ?? 'ออกจากระบบเรียบร้อยแล้ว');
    },
    [currentUser, appendLog, showToast]
  );

  // Strict RBAC navigation guard
  const setPage = useCallback(
    (target: AppPage) => {
      if (target === 'admin_dashboard') {
        if (!hasRole(currentUser, 'admin')) {
          showToast('error', 'คุณไม่มีสิทธิ์เข้าถึงหน้าผู้ดูแลระบบ');
          setPageRaw(currentUser ? 'user_dashboard' : 'login');
          return;
        }
      }
      if (target === 'user_dashboard') {
        if (!currentUser) {
          showToast('info', 'กรุณาเข้าสู่ระบบก่อนใช้งานหน้านี้');
          setPageRaw('login');
          return;
        }
        if (currentUser.role === 'admin') {
          setPageRaw('admin_dashboard');
          return;
        }
      }
      setPageRaw(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentUser, showToast]
  );

  // Session idle timeout tracking
  useEffect(() => {
    if (!currentUserId) return;

    const refreshActivity = () => {
      const sess = storageRepo.loadSession();
      if (sess && sess.userId === currentUserId) {
        storageRepo.saveSession({ ...sess, lastActiveAt: Date.now() });
      }
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, refreshActivity, { passive: true }));

    const interval = window.setInterval(() => {
      const sess = storageRepo.loadSession();
      if (!sess || Date.now() - sess.lastActiveAt > SESSION_TIMEOUT_MS) {
        logout('หมดเวลาการใช้งานอัตโนมัติ (Session Timeout) กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
      }
    }, 30000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, refreshActivity));
      window.clearInterval(interval);
    };
  }, [currentUserId, logout]);

  const toggleColorMode = useCallback(() => {
    setColorMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setSeasonOverride = useCallback((season: SeasonTheme | null) => {
    setSeasonOverrideState(season);
  }, []);

  // Auth: Login
  const login = useCallback(
    async (username: string, password: string): Promise<ActionResult> => {
      const cleanUser = sanitizeText(username, 64);
      if (!cleanUser || !password) {
        return { ok: false, error: 'กรุณากรอกชื่อผู้ใช้งานและรหัสผ่านให้ครบถ้วน' };
      }

      const found = rawUsers.find((u) => u.username.toLowerCase() === cleanUser.toLowerCase());
      if (!found) {
        return { ok: false, error: 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง' };
      }
      if (found.status !== 'active') {
        return { ok: false, error: 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' };
      }

      const valid = await verifyPassword(password, found.passwordHash);
      if (!valid) {
        return { ok: false, error: 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง' };
      }

      const now = new Date().toISOString();
      setRawUsers((prev) => prev.map((u) => (u.id === found.id ? { ...u, lastLoginAt: now } : u)));
      setCurrentUserId(found.id);
      storageRepo.saveSession({ userId: found.id, issuedAt: Date.now(), lastActiveAt: Date.now() });
      setCsrfToken(rotateCsrfToken());

      const safe = toSafeUser(found);
      appendLog(
        safe,
        'เข้าสู่ระบบ',
        safe.role === 'admin' ? 'Admin Console' : 'User Portal',
        'ตรวจสอบสิทธิ์และเข้าสู่ระบบสำเร็จ'
      );

      if (found.role === 'admin') {
        setAdminTab('overview');
        setPageRaw('admin_dashboard');
      } else {
        setUserTab('overview');
        setPageRaw('user_dashboard');
      }
      showToast('success', `ยินดีต้อนรับคุณ ${found.fullName}`);
      return { ok: true };
    },
    [rawUsers, appendLog, showToast]
  );

  // Auth: Firebase Google Sign-In
  const loginWithGoogle = useCallback(async (): Promise<ActionResult> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      if (!fbUser.email) {
        return { ok: false, error: 'บัญชี Google นี้ไม่มีข้อมูลอีเมลที่ยืนยันแล้ว' };
      }

      const profile = await syncSignedInUserProfile(
        fbUser.uid,
        fbUser.email,
        fbUser.displayName,
        fbUser.emailVerified
      );

      setRawUsers((prev) => {
        const exists = prev.some((u) => u.id === profile.id);
        const merged: User = { ...profile, passwordHash: '__FIREBASE_GOOGLE_AUTH__' };
        return exists
          ? prev.map((u) => (u.id === profile.id ? merged : u))
          : [merged, ...prev];
      });
      setCurrentUserId(profile.id);
      setIsFirebaseSession(true);
      storageRepo.saveSession({
        userId: profile.id,
        issuedAt: Date.now(),
        lastActiveAt: Date.now(),
      });
      setCsrfToken(rotateCsrfToken());

      await hydrateFirebaseUser(profile.id, profile.role === 'admin');
      appendLog(
        profile,
        'เข้าสู่ระบบด้วย Google (Firebase)',
        profile.role === 'admin' ? 'Admin Console' : 'User Portal',
        `เชื่อมต่อโปรเจกต์ ${firebaseProjectId} สำเร็จ`
      );

      if (profile.role === 'admin') {
        setAdminTab('overview');
        setPageRaw('admin_dashboard');
      } else {
        setUserTab('overview');
        setPageRaw('user_dashboard');
      }
      showToast('success', `เชื่อมต่อ Firebase สำเร็จ ยินดีต้อนรับคุณ ${profile.fullName}`);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        return { ok: false, error: 'ยกเลิกการเข้าสู่ระบบด้วย Google แล้ว' };
      }
      if (msg.includes('unauthorized-domain')) {
        return {
          ok: false,
          error: 'โดเมนปัจจุบันยังไม่ได้รับอนุญาตใน Firebase Authentication (Authorized domains)',
        };
      }
      if (msg.includes('operation-not-allowed')) {
        return {
          ok: false,
          error: 'ยังไม่ได้เปิดใช้งาน Google Sign-In ในโปรเจกต์ Firebase harry-15aad',
        };
      }
      return { ok: false, error: 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง' };
    }
  }, [appendLog, hydrateFirebaseUser, showToast]);

  const lookupPublicTicket = useCallback(
    async (ticketCode: string): Promise<PublicRepairStatusRecord | null> => {
      try {
        return await fetchPublicRepairStatus(ticketCode);
      } catch {
        return null;
      }
    },
    []
  );

  // Auth: Register
  const register = useCallback(
    async (input: RegisterInput): Promise<ActionResult> => {
      const fullName = sanitizeText(input.fullName, 120);
      const username = sanitizeText(input.username, 32);
      const email = sanitizeText(input.email, 120);
      const phone = sanitizeText(input.phone, 20);
      const department = sanitizeText(input.department, 100);

      if (!fullName || !username || !email || !phone || !department) {
        return { ok: false, error: 'กรุณากรอกข้อมูลให้ครบทุกช่อง' };
      }
      if (!isValidUsername(username)) {
        return {
          ok: false,
          error: 'ชื่อผู้ใช้งานต้องมีความยาว 3–32 ตัวอักษร (ภาษาอังกฤษ ตัวเลข หรือ _ . -)',
        };
      }
      if (rawUsers.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        return { ok: false, error: 'ชื่อผู้ใช้งานนี้ถูกใช้งานแล้ว กรุณาเลือกชื่ออื่น' };
      }
      if (!isValidEmail(email)) {
        return { ok: false, error: 'รูปแบบอีเมลไม่ถูกต้อง' };
      }
      if (!isValidPhone(phone)) {
        return { ok: false, error: 'รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง (เช่น 0812345678)' };
      }
      if (input.password.length < 6) {
        return { ok: false, error: 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร' };
      }
      if (input.password !== input.confirmPassword) {
        return { ok: false, error: 'รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน' };
      }

      const passwordHash = await hashPassword(input.password);
      const newUser: User = {
        id: makeId('usr'),
        fullName,
        username,
        passwordHash,
        email,
        phone,
        department,
        role: 'user', // Strictly enforce default lowest privilege on registration
        status: 'active',
        registeredAt: new Date().toISOString(),
      };

      setRawUsers((prev) => [...prev, newUser]);
      appendLog(toSafeUser(newUser), 'สมัครสมาชิกใหม่', username, `แผนก ${department}`);
      pushNotification({
        recipientId: 'ALL_ADMINS',
        title: 'มีสมาชิกสมัครใหม่',
        message: `${fullName} (${department}) ได้ลงทะเบียนใช้งานระบบ`,
        type: 'admin_message',
      });
      showToast('success', 'สมัครสมาชิกสำเร็จ สามารถเข้าสู่ระบบได้ทันที');
      return { ok: true };
    },
    [rawUsers, appendLog, pushNotification, showToast]
  );

  // Repair: Create (User)
  const createRepair = useCallback(
    (input: CreateRepairInput): ActionResult => {
      if (!currentUser) return { ok: false, error: 'กรุณาเข้าสู่ระบบก่อนส่งรายการแจ้งซ่อม' };
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง กรุณารีเฟรชหน้า' };

      const reporterName = sanitizeText(input.reporterName, 120);
      const department = sanitizeText(input.department, 100);
      const phone = sanitizeText(input.phone, 20);
      const equipmentName = sanitizeText(input.equipmentName, 140);
      const assetNumber = input.assetNumber ? sanitizeText(input.assetNumber, 60) : undefined;
      const location = sanitizeText(input.location, 160);
      const description = sanitizeText(input.description, 1000);

      if (!reporterName || !department || !phone || !equipmentName || !location || !description) {
        return { ok: false, error: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' };
      }
      if (!isValidPhone(phone)) {
        return { ok: false, error: 'รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง' };
      }
      if (input.imageDataUrl && !input.imageDataUrl.startsWith('data:image/')) {
        return { ok: false, error: 'ข้อมูลรูปภาพไม่ถูกต้อง' };
      }

      const now = new Date().toISOString();
      const ticketCode = generateTicketCode(repairs.length);
      const newTicket: RepairTicket = {
        id: makeId('rep'),
        ticketCode,
        reporterId: currentUser.id,
        reporterName,
        department,
        phone,
        category: input.category,
        equipmentName,
        assetNumber: assetNumber || undefined,
        location,
        description,
        urgency: input.urgency,
        imageDataUrl: input.imageDataUrl,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        history: [
          {
            id: makeId('h'),
            timestamp: now,
            actorName: currentUser.fullName,
            actorRole: currentUser.role,
            status: 'pending',
            note: 'ส่งคำขอแจ้งซ่อมออนไลน์',
          },
        ],
      };

      setRepairs((prev) => [newTicket, ...prev]);
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void createRepairAtomic(newTicket, currentUser.id, currentUser.fullName, currentUser.role).catch(
          (err) => {
            console.error('Failed to persist repair to Firestore:', err);
            showToast('error', 'ไม่สามารถบันทึกรายการลง Firebase Firestore ได้ กรุณาตรวจสอบสิทธิ์');
          }
        );
      }
      appendLog(currentUser, 'สร้างรายการแจ้งซ่อม', ticketCode, `แจ้งซ่อม ${equipmentName}`);
      pushNotification({
        recipientId: 'ALL_ADMINS',
        title: 'มีรายการแจ้งซ่อมใหม่',
        message: `${reporterName} แจ้งซ่อม ${equipmentName} (${ticketCode})`,
        type: 'new_ticket',
        relatedTicketId: newTicket.id,
      });
      showToast('success', `ส่งรายการแจ้งซ่อมสำเร็จ รหัส ${ticketCode}`);
      return { ok: true };
    },
    [currentUser, csrfToken, repairs.length, appendLog, pushNotification, showToast]
  );

  // Repair: Cancel own (only if pending/accepted)
  const cancelOwnRepair = useCallback(
    (ticketId: string, reason: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'กรุณาเข้าสู่ระบบ' };
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };
      const ticket = repairs.find((t) => t.id === ticketId);
      if (!ticket || ticket.reporterId !== currentUser.id) {
        return { ok: false, error: 'คุณไม่มีสิทธิ์ยกเลิกรายการนี้' };
      }
      if (ticket.status !== 'pending' && ticket.status !== 'accepted') {
        return { ok: false, error: 'ไม่สามารถยกเลิกรายการที่กำลังซ่อมหรือเสร็จสิ้นแล้วได้' };
      }
      const cleanReason = sanitizeText(reason || 'ผู้แจ้งขอยกเลิกรายการ', 300);
      const now = new Date().toISOString();
      setRepairs((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: 'cancelled',
                updatedAt: now,
                history: [
                  ...t.history,
                  {
                    id: makeId('h'),
                    timestamp: now,
                    actorName: currentUser.fullName,
                    actorRole: currentUser.role,
                    status: 'cancelled',
                    note: cleanReason,
                  },
                ],
              }
            : t
        )
      );
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void updateRepairAtomic(
          ticket,
          { status: 'cancelled', note: cleanReason },
          currentUser.id,
          currentUser.fullName,
          currentUser.role
        ).catch((err) => console.error('Failed to mirror cancel to Firestore:', err));
      }
      appendLog(currentUser, 'ยกเลิกรายการแจ้งซ่อม', ticket.ticketCode, cleanReason);
      pushNotification({
        recipientId: 'ALL_ADMINS',
        title: 'ผู้ใช้ยกเลิกรายการแจ้งซ่อม',
        message: `${currentUser.fullName} ยกเลิกรายการ ${ticket.ticketCode}`,
        type: 'status_update',
        relatedTicketId: ticket.id,
      });
      showToast('info', `ยกเลิกรายการ ${ticket.ticketCode} แล้ว`);
      return { ok: true };
    },
    [currentUser, csrfToken, repairs, appendLog, pushNotification, showToast]
  );

  // Repair: Admin update status / assign technician / add note / repair result
  const adminUpdateTicket = useCallback(
    (ticketId: string, input: UpdateTicketInput): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };

      const ticket = repairs.find((t) => t.id === ticketId);
      if (!ticket) return { ok: false, error: 'ไม่พบรายการแจ้งซ่อม' };

      const assignedTech = input.technicianId
        ? technicians.find((t) => t.id === input.technicianId)
        : undefined;
      const cleanNote = sanitizeText(
        input.note || `อัปเดตสถานะเป็น ${REPAIR_STATUS_META[input.status].label}`,
        500
      );
      const cleanResult = input.repairResult ? sanitizeText(input.repairResult, 800) : ticket.repairResult;
      const now = new Date().toISOString();

      setRepairs((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: input.status,
                technicianId: assignedTech ? assignedTech.id : input.technicianId === '' ? undefined : t.technicianId,
                technicianName: assignedTech
                  ? assignedTech.fullName
                  : input.technicianId === ''
                  ? undefined
                  : t.technicianName,
                repairResult: cleanResult,
                updatedAt: now,
                completedAt: input.status === 'completed' ? now : t.completedAt,
                history: [
                  ...t.history,
                  {
                    id: makeId('h'),
                    timestamp: now,
                    actorName: currentUser.fullName,
                    actorRole: 'admin',
                    status: input.status,
                    note: cleanNote,
                  },
                ],
              }
            : t
        )
      );

      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void updateRepairAtomic(
          ticket,
          {
            status: input.status,
            technicianId: assignedTech?.id,
            technicianName: assignedTech?.fullName,
            repairResult: cleanResult,
            note: cleanNote,
          },
          currentUser.id,
          currentUser.fullName,
          'admin'
        ).catch((err) => console.error('Failed to mirror ticket update to Firestore:', err));
      }

      appendLog(
        currentUser,
        'อัปเดตสถานะงานซ่อม',
        ticket.ticketCode,
        `เปลี่ยนเป็น "${REPAIR_STATUS_META[input.status].label}"${
          assignedTech ? ` · มอบหมาย ${assignedTech.fullName}` : ''
        }`
      );

      const notiType: AppNotification['type'] =
        input.status === 'accepted'
          ? 'accepted'
          : input.status === 'in_progress'
          ? 'in_progress'
          : input.status === 'completed'
          ? 'completed'
          : 'status_update';

      pushNotification({
        recipientId: ticket.reporterId,
        title: `อัปเดตสถานะ: ${REPAIR_STATUS_META[input.status].label}`,
        message: `รายการ ${ticket.ticketCode} (${ticket.equipmentName}) — ${cleanNote}`,
        type: notiType,
        relatedTicketId: ticket.id,
      });

      showToast('success', `บันทึกการอัปเดตรายการ ${ticket.ticketCode} แล้ว`);
      return { ok: true };
    },
    [currentUser, csrfToken, repairs, technicians, appendLog, pushNotification, showToast]
  );

  // Profile update (User cannot modify own role or status!)
  const updateOwnProfile = useCallback(
    (data: { fullName: string; email: string; phone: string; department: string }): ActionResult => {
      if (!currentUser) return { ok: false, error: 'กรุณาเข้าสู่ระบบ' };
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };

      const fullName = sanitizeText(data.fullName, 120);
      const email = sanitizeText(data.email, 120);
      const phone = sanitizeText(data.phone, 20);
      const department = sanitizeText(data.department, 100);

      if (!fullName || !email || !phone || !department) {
        return { ok: false, error: 'กรุณากรอกข้อมูลให้ครบทุกช่อง' };
      }
      if (!isValidEmail(email)) return { ok: false, error: 'รูปแบบอีเมลไม่ถูกต้อง' };
      if (!isValidPhone(phone)) return { ok: false, error: 'รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง' };

      setRawUsers((prev) =>
        prev.map((u) => (u.id === currentUser.id ? { ...u, fullName, email, phone, department } : u))
      );
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void updateUserProfileDoc(currentUser.id, { fullName, email, phone, department }, false).catch(
          (err) => console.error('Failed to sync profile to Firestore:', err)
        );
      }
      appendLog(currentUser, 'แก้ไขโปรไฟล์ส่วนตัว', currentUser.username, 'อัปเดตข้อมูลติดต่อ/แผนก');
      showToast('success', 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
      return { ok: true };
    },
    [currentUser, csrfToken, appendLog, showToast]
  );

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'กรุณาเข้าสู่ระบบ' };
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };

      const raw = rawUsers.find((u) => u.id === currentUser.id);
      if (!raw) return { ok: false, error: 'ไม่พบข้อมูลผู้ใช้' };

      const valid = await verifyPassword(currentPassword, raw.passwordHash);
      if (!valid) return { ok: false, error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' };
      if (newPassword.length < 6) return { ok: false, error: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' };

      const nextHash = await hashPassword(newPassword);
      setRawUsers((prev) => prev.map((u) => (u.id === raw.id ? { ...u, passwordHash: nextHash } : u)));
      appendLog(currentUser, 'เปลี่ยนรหัสผ่าน', currentUser.username, 'อัปเดตรหัสผ่านสำเร็จ');
      showToast('success', 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');
      return { ok: true };
    },
    [currentUser, csrfToken, rawUsers, appendLog, showToast]
  );

  // Admin: Member management
  const adminUpdateMember = useCallback(
    (
      userId: string,
      data: {
        fullName: string;
        email: string;
        phone: string;
        department: string;
        role: UserRole;
        status: 'active' | 'suspended';
      }
    ): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };
      if (userId === currentUser.id && (data.role !== 'admin' || data.status !== 'active')) {
        return { ok: false, error: 'ไม่สามารถลดสิทธิ์หรือระงับบัญชีผู้ดูแลระบบของตนเองได้' };
      }

      const fullName = sanitizeText(data.fullName, 120);
      const email = sanitizeText(data.email, 120);
      const phone = sanitizeText(data.phone, 20);
      const department = sanitizeText(data.department, 100);
      if (!isValidEmail(email)) return { ok: false, error: 'รูปแบบอีเมลไม่ถูกต้อง' };

      setRawUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, fullName, email, phone, department, role: data.role, status: data.status }
            : u
        )
      );
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void updateUserProfileDoc(
          userId,
          { fullName, email, phone, department, role: data.role, status: data.status },
          true
        ).catch((err) => console.error('Failed to sync member update to Firestore:', err));
      }
      appendLog(
        currentUser,
        'แก้ไขข้อมูลสมาชิก',
        fullName,
        `สิทธิ์: ${data.role} · สถานะ: ${data.status === 'active' ? 'ปกติ' : 'ระงับ'}`
      );
      showToast('success', `อัปเดตข้อมูลสมาชิก ${fullName} แล้ว`);
      return { ok: true };
    },
    [currentUser, csrfToken, appendLog, showToast]
  );

  // Admin: Technician management
  const adminSaveTechnician = useCallback(
    (tech: Omit<Technician, 'id' | 'joinedAt'>, editingId?: string): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };

      const fullName = sanitizeText(tech.fullName, 120);
      const phone = sanitizeText(tech.phone, 20);
      const email = sanitizeText(tech.email, 120);
      if (!fullName || !phone || !email) return { ok: false, error: 'กรุณากรอกข้อมูลช่างให้ครบถ้วน' };
      if (!isValidEmail(email)) return { ok: false, error: 'รูปแบบอีเมลไม่ถูกต้อง' };

      if (editingId) {
        setTechnicians((prev) =>
          prev.map((t) =>
            t.id === editingId ? { ...t, ...tech, fullName, phone, email } : t
          )
        );
        if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
          void saveTechnicianDoc(editingId, { ...tech, fullName, phone, email }, true).catch((err) =>
            console.error('Failed to update technician in Firestore:', err)
          );
        }
        appendLog(currentUser, 'แก้ไขข้อมูลช่างซ่อม', fullName, `ความเชี่ยวชาญ: ${tech.specialty}`);
        showToast('success', 'แก้ไขข้อมูลช่างซ่อมแล้ว');
      } else {
        const next: Technician = {
          ...tech,
          id: makeId('tech'),
          fullName,
          phone,
          email,
          joinedAt: new Date().toISOString(),
        };
        setTechnicians((prev) => [...prev, next]);
        if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
          void saveTechnicianDoc(next.id, { ...tech, fullName, phone, email }, false).catch((err) =>
            console.error('Failed to add technician in Firestore:', err)
          );
        }
        appendLog(currentUser, 'เพิ่มช่างซ่อมใหม่', fullName, `ความเชี่ยวชาญ: ${tech.specialty}`);
        showToast('success', 'เพิ่มช่างซ่อมเรียบร้อยแล้ว');
      }
      return { ok: true };
    },
    [currentUser, csrfToken, appendLog, showToast]
  );

  const adminDeleteTechnician = useCallback(
    (techId: string): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };
      const target = technicians.find((t) => t.id === techId);
      setTechnicians((prev) => prev.filter((t) => t.id !== techId));
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void deleteTechnicianDoc(techId).catch((err) =>
          console.error('Failed to delete technician in Firestore:', err)
        );
      }
      appendLog(currentUser, 'ลบรายชื่อช่างซ่อม', target?.fullName ?? techId, 'ลบออกจากระบบ');
      showToast('info', 'ลบข้อมูลช่างซ่อมเรียบร้อยแล้ว');
      return { ok: true };
    },
    [currentUser, csrfToken, technicians, appendLog, showToast]
  );

  // Admin: Website Settings
  const adminUpdateSettings = useCallback(
    (next: Omit<SiteSettings, 'updatedAt'>): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };

      const updated: SiteSettings = {
        siteName: sanitizeText(next.siteName, 80) || 'Harry แจ้งซ่อมคอมพิวเตอร์ออนไลน์',
        welcomeMessage: sanitizeText(next.welcomeMessage, 240),
        defaultSeason: next.defaultSeason,
        contactEmail: sanitizeText(next.contactEmail, 120),
        contactPhone: sanitizeText(next.contactPhone, 30),
        officeAddress: sanitizeText(next.officeAddress, 200),
        workingHours: sanitizeText(next.workingHours, 160),
        updatedAt: new Date().toISOString(),
      };
      setSettings(updated);
      setSeasonOverrideState(null); // reflect new site-wide default immediately
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void savePublicSiteSettings({
          siteName: updated.siteName,
          welcomeMessage: updated.welcomeMessage,
          defaultSeason: updated.defaultSeason,
          contactEmail: updated.contactEmail,
          contactPhone: updated.contactPhone,
          officeAddress: updated.officeAddress,
          workingHours: updated.workingHours,
        }).catch((err) => console.error('Failed to save settings in Firestore:', err));
      }
      appendLog(
        currentUser,
        'อัปเดตตั้งค่าเว็บไซต์',
        updated.siteName,
        `ธีมหลัก: ${updated.defaultSeason === 'christmas' ? 'Christmas' : 'Summer Festival'}`
      );
      showToast('success', 'บันทึกการตั้งค่าเว็บไซต์เรียบร้อยแล้ว');
      return { ok: true };
    },
    [currentUser, csrfToken, appendLog, showToast]
  );

  // Admin: Announcements
  const adminSaveAnnouncement = useCallback(
    (ann: Omit<Announcement, 'id' | 'publishedAt'>, editingId?: string): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };
      const title = sanitizeText(ann.title, 160);
      const content = sanitizeText(ann.content, 800);
      const category = sanitizeText(ann.category, 60) || 'ประกาศทั่วไป';
      if (!title || !content) return { ok: false, error: 'กรุณากรอกหัวข้อและเนื้อหาประกาศ' };

      if (editingId) {
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === editingId ? { ...a, title, content, category, pinned: ann.pinned } : a))
        );
        if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
          void saveAnnouncementDoc(editingId, { title, content, category, pinned: ann.pinned }, true).catch(
            (err) => console.error('Failed to update announcement in Firestore:', err)
          );
        }
        appendLog(currentUser, 'แก้ไขข่าวประกาศ', title, category);
        showToast('success', 'แก้ไขประกาศแล้ว');
      } else {
        const next: Announcement = {
          id: makeId('ann'),
          title,
          content,
          category,
          pinned: ann.pinned,
          publishedAt: new Date().toISOString(),
        };
        setAnnouncements((prev) => [next, ...prev]);
        if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
          void saveAnnouncementDoc(next.id, { title, content, category, pinned: ann.pinned }, false).catch(
            (err) => console.error('Failed to save announcement in Firestore:', err)
          );
        }
        appendLog(currentUser, 'เพิ่มข่าวประกาศ', title, category);
        showToast('success', 'เผยแพร่ข่าวประกาศแล้ว');
      }
      return { ok: true };
    },
    [currentUser, csrfToken, appendLog, showToast]
  );

  const adminDeleteAnnouncement = useCallback(
    (annId: string): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };
      const found = announcements.find((a) => a.id === annId);
      setAnnouncements((prev) => prev.filter((a) => a.id !== annId));
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void deleteAnnouncementDoc(annId).catch((err) =>
          console.error('Failed to delete announcement in Firestore:', err)
        );
      }
      appendLog(currentUser, 'ลบข่าวประกาศ', found?.title ?? annId, 'ลบออกจากหน้าแรก');
      showToast('info', 'ลบประกาศเรียบร้อยแล้ว');
      return { ok: true };
    },
    [currentUser, csrfToken, announcements, appendLog, showToast]
  );

  // Contact Messages
  const sendContactMessage = useCallback(
    (data: { senderName: string; email: string; phone: string; topic: string; message: string }): ActionResult => {
      const senderName = sanitizeText(data.senderName, 120);
      const email = sanitizeText(data.email, 120);
      const phone = sanitizeText(data.phone, 20);
      const topic = sanitizeText(data.topic, 140);
      const message = sanitizeText(data.message, 1000);
      if (!senderName || !email || !topic || !message) {
        return { ok: false, error: 'กรุณากรอกข้อมูลให้ครบถ้วน' };
      }
      if (!isValidEmail(email)) return { ok: false, error: 'รูปแบบอีเมลไม่ถูกต้อง' };

      const next: ContactMessage = {
        id: makeId('msg'),
        senderId: currentUser?.id,
        senderName,
        email,
        phone,
        topic,
        message,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [next, ...prev]);
      if (auth.currentUser && currentUser?.id === auth.currentUser.uid) {
        void createContactMessageDoc(next, auth.currentUser.uid).catch((err) =>
          console.error('Failed to persist contact message in Firestore:', err)
        );
      }
      pushNotification({
        recipientId: 'ALL_ADMINS',
        title: 'ข้อความติดต่อใหม่',
        message: `${senderName}: ${topic}`,
        type: 'admin_message',
      });
      showToast('success', 'ส่งข้อความถึงผู้ดูแลระบบเรียบร้อยแล้ว');
      return { ok: true };
    },
    [currentUser, pushNotification, showToast]
  );

  const adminReplyMessage = useCallback(
    (messageId: string, reply: string): ActionResult => {
      if (!hasRole(currentUser, 'admin') || !currentUser) {
        return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
      }
      if (!verifyCsrfToken(csrfToken)) return { ok: false, error: 'เซสชันไม่ถูกต้อง' };
      const cleanReply = sanitizeText(reply, 800);
      if (!cleanReply) return { ok: false, error: 'กรุณากรอกข้อความตอบกลับ' };

      const target = messages.find((m) => m.id === messageId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, status: 'replied', adminReply: cleanReply } : m
        )
      );
      if (auth.currentUser && currentUser.id === auth.currentUser.uid) {
        void replyContactMessageDoc(messageId, cleanReply).catch((err) =>
          console.error('Failed to sync contact reply in Firestore:', err)
        );
      }
      if (target?.senderId) {
        pushNotification({
          recipientId: target.senderId,
          title: 'ผู้ดูแลระบบตอบกลับข้อความแล้ว',
          message: `${target.topic}: ${cleanReply}`,
          type: 'admin_message',
        });
      }
      appendLog(currentUser, 'ตอบกลับข้อความติดต่อ', target?.senderName ?? messageId, cleanReply);
      showToast('success', 'ส่งข้อความตอบกลับเรียบร้อยแล้ว');
      return { ok: true };
    },
    [currentUser, csrfToken, messages, pushNotification, appendLog, showToast]
  );

  const myNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) =>
      currentUser.role === 'admin'
        ? n.recipientId === 'ALL_ADMINS' || n.recipientId === currentUser.id
        : n.recipientId === currentUser.id
    );
  }, [notifications, currentUser]);

  const unreadCount = useMemo(
    () => myNotifications.filter((n) => !n.isRead).length,
    [myNotifications]
  );

  const markNotificationRead = useCallback((notiId: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === notiId ? { ...n, isRead: true } : n)));
    if (auth.currentUser) {
      void markNotificationReadDoc(notiId).catch((err) => console.warn('Noti read sync skipped:', err));
    }
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    const toMark = notifications.filter((n) => {
      const isMine =
        currentUser.role === 'admin'
          ? n.recipientId === 'ALL_ADMINS' || n.recipientId === currentUser.id
          : n.recipientId === currentUser.id;
      return isMine && !n.isRead;
    });
    setNotifications((prev) =>
      prev.map((n) => {
        const isMine =
          currentUser.role === 'admin'
            ? n.recipientId === 'ALL_ADMINS' || n.recipientId === currentUser.id
            : n.recipientId === currentUser.id;
        return isMine ? { ...n, isRead: true } : n;
      })
    );
    if (auth.currentUser) {
      toMark.forEach((n) => {
        void markNotificationReadDoc(n.id).catch((err) => console.warn('Noti read sync skipped:', err));
      });
    }
  }, [currentUser, notifications]);

  const adminResetDemoData = useCallback((): ActionResult => {
    if (!hasRole(currentUser, 'admin') || !currentUser) {
      return { ok: false, error: 'ต้องมีสิทธิ์ผู้ดูแลระบบเท่านั้น' };
    }
    if (!verifyCsrfToken(csrfToken)) {
      return { ok: false, error: 'เซสชันไม่ถูกต้อง' };
    }
    setRawUsers(INITIAL_USERS);
    setTechnicians(INITIAL_TECHNICIANS);
    setRepairs(INITIAL_REPAIRS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setLogs(INITIAL_ACTIVITY_LOGS);
    setAnnouncements(INITIAL_ANNOUNCEMENTS);
    setMessages(INITIAL_CONTACT_MESSAGES);
    setSettings(INITIAL_SITE_SETTINGS);
    setSeasonOverrideState(null);
    showToast('success', 'รีเซ็ตข้อมูลตัวอย่างกลับสู่ค่าเริ่มต้นเรียบร้อยแล้ว');
    return { ok: true };
  }, [currentUser, csrfToken, showToast]);

  const value: AppContextValue = {
    page,
    setPage,
    userTab,
    setUserTab,
    adminTab,
    setAdminTab,
    selectedTicketId,
    setSelectedTicketId,
    draftCategory,
    setDraftCategory,
    colorMode,
    toggleColorMode,
    activeSeason,
    setSeasonOverride,
    currentUser,
    authReady,
    isFirebaseSession,
    firebaseProjectId,
    csrfToken,
    login,
    loginWithGoogle,
    register,
    logout,
    logoutConfirmOpen,
    requestLogout,
    cancelLogout,
    lookupPublicTicket,
    users,
    technicians,
    repairs,
    notifications,
    myNotifications,
    unreadCount,
    logs,
    announcements,
    messages,
    settings,
    createRepair,
    cancelOwnRepair,
    adminUpdateTicket,
    updateOwnProfile,
    changeOwnPassword,
    adminUpdateMember,
    adminSaveTechnician,
    adminDeleteTechnician,
    adminUpdateSettings,
    adminSaveAnnouncement,
    adminDeleteAnnouncement,
    sendContactMessage,
    adminReplyMessage,
    markNotificationRead,
    markAllNotificationsRead,
    adminResetDemoData,
    toasts,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
