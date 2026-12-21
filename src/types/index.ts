export type SeasonTheme = 'christmas' | 'summer';
export type ColorMode = 'light' | 'dark';
export type UserRole = 'user' | 'admin';

export type RepairStatus =
  | 'pending'
  | 'accepted'
  | 'in_progress'
  | 'waiting_parts'
  | 'completed'
  | 'cancelled';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

export type EquipmentCategory =
  | 'computer'
  | 'network'
  | 'printer'
  | 'electrical'
  | 'air_conditioning'
  | 'furniture'
  | 'other';

export type AppPage =
  | 'home'
  | 'login'
  | 'register'
  | 'tutorial'
  | 'contact'
  | 'user_dashboard'
  | 'admin_dashboard';

export type UserTab =
  | 'overview'
  | 'create'
  | 'my_repairs'
  | 'track'
  | 'history'
  | 'profile'
  | 'tutorial'
  | 'contact';

export type AdminTab =
  | 'overview'
  | 'repairs'
  | 'members'
  | 'technicians'
  | 'reports'
  | 'website'
  | 'logs'
  | 'settings';

export interface User {
  id: string;
  fullName: string;
  username: string;
  /** Stored strictly as `salt:sha256hex` — replace with bcrypt/scrypt hash in backend API */
  passwordHash: string;
  email: string;
  phone: string;
  department: string;
  role: UserRole;
  status: 'active' | 'suspended';
  registeredAt: string;
  lastLoginAt?: string;
}

export type SafeUser = Omit<User, 'passwordHash'>;

export interface Technician {
  id: string;
  fullName: string;
  specialty: EquipmentCategory;
  phone: string;
  email: string;
  status: 'available' | 'busy' | 'off_duty';
  joinedAt: string;
}

export interface RepairHistoryEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  status: RepairStatus;
  note: string;
}

export interface RepairTicket {
  id: string;
  ticketCode: string;
  reporterId: string;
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
  status: RepairStatus;
  technicianId?: string;
  technicianName?: string;
  repairResult?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  history: RepairHistoryEntry[];
}

export interface AppNotification {
  id: string;
  recipientId: string; // user ID or 'ALL_ADMINS'
  title: string;
  message: string;
  type: 'new_ticket' | 'accepted' | 'in_progress' | 'completed' | 'admin_message' | 'status_update';
  relatedTicketId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
  timestamp: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  publishedAt: string;
  pinned?: boolean;
}

export interface ContactMessage {
  id: string;
  senderId?: string;
  senderName: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  status: 'open' | 'replied';
  adminReply?: string;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface SiteSettings {
  siteName: string;
  welcomeMessage: string;
  defaultSeason: SeasonTheme;
  contactEmail: string;
  contactPhone: string;
  officeAddress: string;
  workingHours: string;
  updatedAt: string;
}

export const ASSETS = {
  christmasHero: '/src/assets/images/hero_christmas_repair_1797831453542.jpg',
  summerHero: '/src/assets/images/hero_summer_repair_1797831454078.jpg',
  tutorialDesk: '/src/assets/images/tutorial_repair_desk_1797831455024.jpg',
  teamSupport: '/src/assets/images/home_team_support_1797831455506.jpg',
} as const;

export const REPAIR_STATUS_META: Record<
  RepairStatus,
  { label: string; colorClass: string; chartColor: string; step: number; description: string }
> = {
  pending: {
    label: 'รอรับเรื่อง',
    colorClass: 'text-amber-700 dark:text-amber-400',
    chartColor: '#d97706',
    step: 1,
    description: 'ระบบได้รับรายการแล้ว รอผู้ดูแลระบบตรวจสอบและรับเรื่อง',
  },
  accepted: {
    label: 'รับเรื่องแล้ว',
    colorClass: 'text-sky-700 dark:text-sky-400',
    chartColor: '#0284c7',
    step: 2,
    description: 'ผู้ดูแลระบบรับเรื่องแล้ว อยู่ระหว่างมอบหมายช่างผู้รับผิดชอบ',
  },
  in_progress: {
    label: 'กำลังดำเนินการ',
    colorClass: 'text-blue-700 dark:text-blue-400',
    chartColor: '#2563eb',
    step: 3,
    description: 'ช่างกำลังตรวจเช็กและดำเนินการซ่อมแซมอุปกรณ์',
  },
  waiting_parts: {
    label: 'รออะไหล่',
    colorClass: 'text-orange-700 dark:text-orange-400',
    chartColor: '#ea580c',
    step: 4,
    description: 'รอการจัดซื้อหรือจัดส่งอะไหล่สำหรับเปลี่ยนซ่อม',
  },
  completed: {
    label: 'ซ่อมเสร็จแล้ว',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    chartColor: '#16a34a',
    step: 5,
    description: 'ดำเนินการซ่อมแซมและตรวจสอบการใช้งานเรียบร้อยแล้ว',
  },
  cancelled: {
    label: 'ยกเลิก',
    colorClass: 'text-rose-700 dark:text-rose-400',
    chartColor: '#dc2626',
    step: 0,
    description: 'รายการแจ้งซ่อมถูกยกเลิก',
  },
};

export const REPAIR_STATUS_ORDER: RepairStatus[] = [
  'pending',
  'accepted',
  'in_progress',
  'waiting_parts',
  'completed',
  'cancelled',
];

export const URGENCY_META: Record<UrgencyLevel, { label: string; colorClass: string }> = {
  low: { label: 'ต่ำ (ไม่เร่งด่วน)', colorClass: 'text-slate-600 dark:text-slate-400' },
  medium: { label: 'ปานกลาง', colorClass: 'text-sky-700 dark:text-sky-400' },
  high: { label: 'สูง (ด่วน)', colorClass: 'text-amber-700 dark:text-amber-400' },
  critical: { label: 'วิกฤต (ด่วนที่สุด)', colorClass: 'text-rose-700 dark:text-rose-400' },
};

export const CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  computer: 'คอมพิวเตอร์และโน้ตบุ๊ก',
  network: 'ระบบเครือข่าย / Wi-Fi',
  printer: 'เครื่องพิมพ์และสแกนเนอร์',
  electrical: 'ระบบไฟฟ้าและแสงสว่าง',
  air_conditioning: 'เครื่องปรับอากาศ',
  furniture: 'เฟอร์นิเจอร์และอาคารสถานที่',
  other: 'อุปกรณ์อื่น ๆ',
};

export const DEPARTMENTS = [
  'ฝ่ายเทคโนโลยีสารสนเทศ',
  'ฝ่ายบัญชีและการเงิน',
  'ฝ่ายทรัพยากรบุคคล',
  'ฝ่ายบริหารงานทั่วไป',
  'ฝ่ายการตลาดและสื่อสาร',
  'ฝ่ายปฏิบัติการและอาคาร',
  'ฝ่ายบริการลูกค้า',
];
