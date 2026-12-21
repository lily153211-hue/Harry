import type {
  ActivityLog,
  Announcement,
  AppNotification,
  ColorMode,
  ContactMessage,
  RepairTicket,
  SeasonTheme,
  SiteSettings,
  Technician,
  User,
} from '../types';
import {
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CONTACT_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_REPAIRS,
  INITIAL_SITE_SETTINGS,
  INITIAL_TECHNICIANS,
  INITIAL_USERS,
} from './seedData';

/**
 * Storage Repository Layer
 *
 * All reads and writes are isolated here using LocalStorage for the prototype phase.
 * Future Backend / MySQL Integration Guide:
 * - Replace each load/save method with `fetch('/api/...')` REST calls.
 * - Use parameterized SQL queries on the backend (e.g., MySQL2 / Drizzle / Prisma).
 * - Enforce authentication, RBAC, and CSRF checks server-side on every endpoint.
 */

const STORAGE_KEYS = {
  users: 'fixflow_users_v1',
  technicians: 'fixflow_technicians_v1',
  repairs: 'fixflow_repairs_v1',
  notifications: 'fixflow_notifications_v1',
  logs: 'fixflow_logs_v1',
  announcements: 'fixflow_announcements_v1',
  messages: 'fixflow_messages_v1',
  settings: 'fixflow_settings_v1',
  preferences: 'fixflow_ui_prefs_v1',
  session: 'fixflow_session_v1',
} as const;

export interface UIPreferences {
  colorMode: ColorMode;
  seasonOverride: SeasonTheme | null;
}

export interface StoredSession {
  userId: string;
  lastActiveAt: number;
  issuedAt: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle quota errors silently in prototype mode
  }
}

export const storageRepo = {
  // TODO: GET /api/users | POST /api/users | PATCH /api/users/:id
  loadUsers(): User[] {
    const existing = readJson<User[] | null>(STORAGE_KEYS.users, null);
    if (!existing || existing.length === 0) {
      writeJson(STORAGE_KEYS.users, INITIAL_USERS);
      return INITIAL_USERS;
    }
    return existing;
  },
  saveUsers(users: User[]): void {
    writeJson(STORAGE_KEYS.users, users);
  },

  // TODO: GET /api/technicians | POST /api/technicians | DELETE /api/technicians/:id
  loadTechnicians(): Technician[] {
    const existing = readJson<Technician[] | null>(STORAGE_KEYS.technicians, null);
    if (!existing) {
      writeJson(STORAGE_KEYS.technicians, INITIAL_TECHNICIANS);
      return INITIAL_TECHNICIANS;
    }
    return existing;
  },
  saveTechnicians(technicians: Technician[]): void {
    writeJson(STORAGE_KEYS.technicians, technicians);
  },

  // TODO: GET /api/repairs | POST /api/repairs | PATCH /api/repairs/:id
  loadRepairs(): RepairTicket[] {
    const existing = readJson<RepairTicket[] | null>(STORAGE_KEYS.repairs, null);
    if (!existing) {
      writeJson(STORAGE_KEYS.repairs, INITIAL_REPAIRS);
      return INITIAL_REPAIRS;
    }
    return existing;
  },
  saveRepairs(repairs: RepairTicket[]): void {
    writeJson(STORAGE_KEYS.repairs, repairs);
  },

  // TODO: GET /api/notifications | PATCH /api/notifications/read
  loadNotifications(): AppNotification[] {
    const existing = readJson<AppNotification[] | null>(STORAGE_KEYS.notifications, null);
    if (!existing) {
      writeJson(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS);
      return INITIAL_NOTIFICATIONS;
    }
    return existing;
  },
  saveNotifications(notifications: AppNotification[]): void {
    writeJson(STORAGE_KEYS.notifications, notifications);
  },

  // TODO: GET /api/activity-logs | POST /api/activity-logs
  loadLogs(): ActivityLog[] {
    const existing = readJson<ActivityLog[] | null>(STORAGE_KEYS.logs, null);
    if (!existing) {
      writeJson(STORAGE_KEYS.logs, INITIAL_ACTIVITY_LOGS);
      return INITIAL_ACTIVITY_LOGS;
    }
    return existing;
  },
  saveLogs(logs: ActivityLog[]): void {
    writeJson(STORAGE_KEYS.logs, logs);
  },

  // TODO: GET /api/announcements | POST /api/announcements | DELETE /api/announcements/:id
  loadAnnouncements(): Announcement[] {
    const existing = readJson<Announcement[] | null>(STORAGE_KEYS.announcements, null);
    if (!existing) {
      writeJson(STORAGE_KEYS.announcements, INITIAL_ANNOUNCEMENTS);
      return INITIAL_ANNOUNCEMENTS;
    }
    return existing;
  },
  saveAnnouncements(announcements: Announcement[]): void {
    writeJson(STORAGE_KEYS.announcements, announcements);
  },

  // TODO: GET /api/messages | POST /api/messages | PATCH /api/messages/:id
  loadMessages(): ContactMessage[] {
    const existing = readJson<ContactMessage[] | null>(STORAGE_KEYS.messages, null);
    if (!existing) {
      writeJson(STORAGE_KEYS.messages, INITIAL_CONTACT_MESSAGES);
      return INITIAL_CONTACT_MESSAGES;
    }
    return existing;
  },
  saveMessages(messages: ContactMessage[]): void {
    writeJson(STORAGE_KEYS.messages, messages);
  },

  // TODO: GET /api/settings | PUT /api/settings
  loadSettings(): SiteSettings {
    const existing = readJson<SiteSettings | null>(STORAGE_KEYS.settings, null);
    if (!existing) {
      writeJson(STORAGE_KEYS.settings, INITIAL_SITE_SETTINGS);
      return INITIAL_SITE_SETTINGS;
    }
    if (existing.siteName === 'FixFlow') {
      const migrated: SiteSettings = {
        ...existing,
        siteName: INITIAL_SITE_SETTINGS.siteName,
      };
      writeJson(STORAGE_KEYS.settings, migrated);
      return migrated;
    }
    return existing;
  },
  saveSettings(settings: SiteSettings): void {
    writeJson(STORAGE_KEYS.settings, settings);
  },

  loadPreferences(): UIPreferences {
    return readJson<UIPreferences>(STORAGE_KEYS.preferences, {
      colorMode: 'light',
      seasonOverride: null,
    });
  },
  savePreferences(prefs: UIPreferences): void {
    writeJson(STORAGE_KEYS.preferences, prefs);
  },

  // Note: Production MUST replace this with HttpOnly Secure server session cookies or memory-held JWTs
  loadSession(): StoredSession | null {
    return readJson<StoredSession | null>(STORAGE_KEYS.session, null);
  },
  saveSession(session: StoredSession | null): void {
    if (!session) {
      localStorage.removeItem(STORAGE_KEYS.session);
      return;
    }
    writeJson(STORAGE_KEYS.session, session);
  },
};
