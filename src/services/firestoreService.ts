import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  ActivityLog,
  Announcement,
  AppNotification,
  ContactMessage,
  RepairHistoryEntry,
  RepairStatus,
  RepairTicket,
  SafeUser,
  SiteSettings,
  Technician,
  UserRole,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const BOOTSTRAP_ADMIN_EMAIL = 'lily451223@gmail.com';

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clamp(val: string, max: number): string {
  return val.trim().slice(0, max);
}

/**
 * Ensure the signed-in Google user has a Firestore `/users/{uid}` document
 * (and bootstrap `/admins/{uid}` marker for the designated admin email).
 */
export async function syncSignedInUserProfile(
  uid: string,
  email: string,
  displayName: string | null,
  emailVerified: boolean
): Promise<SafeUser> {
  const userPath = `users/${uid}`;
  const isBootstrapAdmin = emailVerified && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;

  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data();
      await updateDoc(userRef, {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (isBootstrapAdmin) {
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, { uid, grantedAt: serverTimestamp() });
        }
      }
      return {
        id: uid,
        fullName: String(data.fullName ?? displayName ?? email.split('@')[0]),
        username: String(data.username ?? email.split('@')[0]),
        email: String(data.email ?? email),
        phone: String(data.phone ?? ''),
        department: String(data.department ?? 'ฝ่ายเทคโนโลยีสารสนเทศ'),
        role: (data.role as UserRole) ?? (isBootstrapAdmin ? 'admin' : 'user'),
        status: (data.status as 'active' | 'suspended') ?? 'active',
        registeredAt: toIso(data.registeredAt),
        lastLoginAt: new Date().toISOString(),
      };
    }

    const baseUsername = email
      .split('@')[0]
      .replace(/[^a-zA-Z0-9_.-]/g, '')
      .slice(0, 32) || `user_${uid.slice(0, 6)}`;
    const role: UserRole = isBootstrapAdmin ? 'admin' : 'user';
    const fullName = clamp(displayName || baseUsername, 120);

    await setDoc(userRef, {
      uid,
      fullName,
      username: baseUsername.length >= 3 ? baseUsername : `${baseUsername}_usr`,
      email: clamp(email, 120),
      phone: '',
      department: 'ฝ่ายเทคโนโลยีสารสนเทศ',
      role,
      status: 'active',
      registeredAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });

    if (isBootstrapAdmin) {
      await setDoc(doc(db, 'admins', uid), { uid, grantedAt: serverTimestamp() });
    }

    return {
      id: uid,
      fullName,
      username: baseUsername.length >= 3 ? baseUsername : `${baseUsername}_usr`,
      email,
      phone: '',
      department: 'ฝ่ายเทคโนโลยีสารสนเทศ',
      role,
      status: 'active',
      registeredAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function fetchPublicSiteSettings(): Promise<SiteSettings | null> {
  const path = 'settings/site';
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      siteName:
        !d.siteName || d.siteName === 'FixFlow'
          ? 'Harry แจ้งซ่อมคอมพิวเตอร์ออนไลน์'
          : String(d.siteName),
      welcomeMessage: String(d.welcomeMessage ?? ''),
      defaultSeason: d.defaultSeason === 'summer' ? 'summer' : 'christmas',
      contactEmail: String(d.contactEmail ?? ''),
      contactPhone: String(d.contactPhone ?? ''),
      officeAddress: String(d.officeAddress ?? ''),
      workingHours: String(d.workingHours ?? ''),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePublicSiteSettings(settings: Omit<SiteSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      siteName: clamp(settings.siteName, 80) || 'Harry แจ้งซ่อมคอมพิวเตอร์ออนไลน์',
      welcomeMessage: clamp(settings.welcomeMessage, 240),
      defaultSeason: settings.defaultSeason,
      contactEmail: clamp(settings.contactEmail, 120),
      contactPhone: clamp(settings.contactPhone, 30),
      officeAddress: clamp(settings.officeAddress, 200),
      workingHours: clamp(settings.workingHours, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicAnnouncements(): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), orderBy('publishedAt', 'desc'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        content: String(data.content ?? ''),
        category: String(data.category ?? 'ประกาศทั่วไป'),
        pinned: Boolean(data.pinned),
        publishedAt: toIso(data.publishedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAnnouncementDoc(
  id: string,
  ann: Omit<Announcement, 'id' | 'publishedAt'>,
  isUpdate: boolean
): Promise<void> {
  const path = `announcements/${id}`;
  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'announcements', id), {
        title: clamp(ann.title, 160),
        content: clamp(ann.content, 800),
        category: clamp(ann.category, 60),
        pinned: Boolean(ann.pinned),
      });
    } else {
      await setDoc(doc(db, 'announcements', id), {
        title: clamp(ann.title, 160),
        content: clamp(ann.content, 800),
        category: clamp(ann.category, 60),
        pinned: Boolean(ann.pinned),
        publishedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAnnouncementDoc(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRepairsForUser(uid: string, isAdmin: boolean): Promise<RepairTicket[]> {
  const path = 'repairs';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      : query(collection(db, path), where('reporterId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const tickets: RepairTicket[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      let history: RepairHistoryEntry[] = [];
      try {
        const hSnap = await getDocs(
          query(collection(db, 'repairs', d.id, 'history'), orderBy('timestamp', 'asc'), limit(30))
        );
        history = hSnap.docs.map((h) => {
          const hd = h.data();
          return {
            id: h.id,
            timestamp: toIso(hd.timestamp),
            actorName: String(hd.actorName ?? ''),
            actorRole: hd.actorRole === 'admin' ? 'admin' : 'user',
            status: (hd.status as RepairStatus) ?? 'pending',
            note: String(hd.note ?? ''),
          };
        });
      } catch {
        history = [];
      }
      tickets.push({
        id: d.id,
        ticketCode: String(data.ticketCode ?? d.id),
        reporterId: String(data.reporterId ?? ''),
        reporterName: String(data.reporterName ?? ''),
        department: String(data.department ?? ''),
        phone: String(data.phone ?? ''),
        category: data.category,
        equipmentName: String(data.equipmentName ?? ''),
        assetNumber: data.assetNumber ? String(data.assetNumber) : undefined,
        location: String(data.location ?? ''),
        description: String(data.description ?? ''),
        urgency: data.urgency,
        status: data.status,
        technicianId: data.technicianId ? String(data.technicianId) : undefined,
        technicianName: data.technicianName ? String(data.technicianName) : undefined,
        repairResult: data.repairResult ? String(data.repairResult) : undefined,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
        completedAt: data.completedAt ? toIso(data.completedAt) : undefined,
        history,
      });
    }
    return tickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PublicRepairStatusRecord {
  ticketCode: string;
  category: RepairTicket['category'];
  equipmentName: string;
  department: string;
  status: RepairStatus;
  technicianName?: string;
  updatedAt: string;
}

export async function fetchPublicRepairStatus(ticketCode: string): Promise<PublicRepairStatusRecord | null> {
  const code = ticketCode.trim().toUpperCase();
  if (!/^[A-Z0-9-]+$/.test(code)) return null;
  const path = `public_repair_status/${code}`;
  try {
    const snap = await getDoc(doc(db, 'public_repair_status', code));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      ticketCode: String(d.ticketCode ?? code),
      category: d.category,
      equipmentName: String(d.equipmentName ?? ''),
      department: String(d.department ?? ''),
      status: (d.status as RepairStatus) ?? 'pending',
      technicianName: d.technicianName ? String(d.technicianName) : undefined,
      updatedAt: toIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createRepairAtomic(
  ticket: RepairTicket,
  actorId: string,
  actorName: string,
  actorRole: UserRole
): Promise<void> {
  const path = `repairs/${ticket.id}`;
  try {
    const batch = writeBatch(db);
    const repairPayload: Record<string, unknown> = {
      ticketCode: clamp(ticket.ticketCode, 32),
      reporterId: actorId,
      reporterName: clamp(ticket.reporterName, 120),
      department: clamp(ticket.department, 100),
      phone: clamp(ticket.phone, 24),
      category: ticket.category,
      equipmentName: clamp(ticket.equipmentName, 140),
      location: clamp(ticket.location, 160),
      description: clamp(ticket.description, 1000),
      urgency: ticket.urgency,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (ticket.assetNumber) {
      repairPayload.assetNumber = clamp(ticket.assetNumber, 60);
    }

    batch.set(doc(db, 'repairs', ticket.id), repairPayload);

    const historyId = `h-${Date.now()}`;
    batch.set(doc(db, 'repairs', ticket.id, 'history', historyId), {
      actorId,
      actorName: clamp(actorName, 120),
      actorRole,
      status: 'pending',
      note: 'ส่งคำขอแจ้งซ่อมออนไลน์',
      timestamp: serverTimestamp(),
    });

    batch.set(doc(db, 'public_repair_status', ticket.ticketCode), {
      ticketCode: clamp(ticket.ticketCode, 32),
      ownerId: actorId,
      category: ticket.category,
      equipmentName: clamp(ticket.equipmentName, 140),
      department: clamp(ticket.department, 100),
      status: 'pending',
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateRepairAtomic(
  ticket: RepairTicket,
  updates: {
    status: RepairStatus;
    technicianId?: string;
    technicianName?: string;
    repairResult?: string;
    note: string;
  },
  actorId: string,
  actorName: string,
  actorRole: UserRole
): Promise<void> {
  const path = `repairs/${ticket.id}`;
  try {
    const batch = writeBatch(db);
    const patch: Record<string, unknown> = {
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (actorRole === 'admin') {
      if (updates.technicianId) patch.technicianId = clamp(updates.technicianId, 128);
      if (updates.technicianName) patch.technicianName = clamp(updates.technicianName, 120);
      if (updates.repairResult) patch.repairResult = clamp(updates.repairResult, 800);
      if (updates.status === 'completed') patch.completedAt = serverTimestamp();
    }
    batch.update(doc(db, 'repairs', ticket.id), patch);

    batch.set(doc(db, 'repairs', ticket.id, 'history', `h-${Date.now()}`), {
      actorId,
      actorName: clamp(actorName, 120),
      actorRole,
      status: updates.status,
      note: clamp(updates.note, 500),
      timestamp: serverTimestamp(),
    });

    const publicPatch: Record<string, unknown> = {
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (actorRole === 'admin' && updates.technicianName) {
      publicPatch.technicianName = clamp(updates.technicianName, 120);
    }
    batch.update(doc(db, 'public_repair_status', ticket.ticketCode), publicPatch);

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<SafeUser[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fullName: String(data.fullName ?? ''),
        username: String(data.username ?? ''),
        email: String(data.email ?? ''),
        phone: String(data.phone ?? ''),
        department: String(data.department ?? ''),
        role: data.role === 'admin' ? 'admin' : 'user',
        status: data.status === 'suspended' ? 'suspended' : 'active',
        registeredAt: toIso(data.registeredAt),
        lastLoginAt: data.lastLoginAt ? toIso(data.lastLoginAt) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTechniciansAdmin(): Promise<Technician[]> {
  const path = 'technicians';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fullName: String(data.fullName ?? ''),
        specialty: data.specialty,
        phone: String(data.phone ?? ''),
        email: String(data.email ?? ''),
        status: data.status,
        joinedAt: toIso(data.joinedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTechnicianDoc(
  id: string,
  tech: Omit<Technician, 'id' | 'joinedAt'>,
  isUpdate: boolean
): Promise<void> {
  const path = `technicians/${id}`;
  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'technicians', id), {
        fullName: clamp(tech.fullName, 120),
        specialty: tech.specialty,
        phone: clamp(tech.phone, 24),
        email: clamp(tech.email, 120),
        status: tech.status,
      });
    } else {
      await setDoc(doc(db, 'technicians', id), {
        fullName: clamp(tech.fullName, 120),
        specialty: tech.specialty,
        phone: clamp(tech.phone, 24),
        email: clamp(tech.email, 120),
        status: tech.status,
        joinedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTechnicianDoc(id: string): Promise<void> {
  const path = `technicians/${id}`;
  try {
    await deleteDoc(doc(db, 'technicians', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createNotificationDoc(noti: AppNotification): Promise<void> {
  const path = `notifications/${noti.id}`;
  try {
    const payload: Record<string, unknown> = {
      recipientId: clamp(noti.recipientId, 128),
      title: clamp(noti.title, 140),
      message: clamp(noti.message, 500),
      type: noti.type,
      isRead: false,
      createdAt: serverTimestamp(),
    };
    if (noti.relatedTicketId) payload.relatedTicketId = clamp(noti.relatedTicketId, 128);
    await setDoc(doc(db, 'notifications', noti.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchNotificationsForUser(uid: string, isAdmin: boolean): Promise<AppNotification[]> {
  const path = 'notifications';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(60))
      : query(collection(db, path), where('recipientId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          recipientId: String(data.recipientId ?? ''),
          title: String(data.title ?? ''),
          message: String(data.message ?? ''),
          type: (data.type as AppNotification['type']) ?? 'status_update',
          relatedTicketId: data.relatedTicketId ? String(data.relatedTicketId) : undefined,
          isRead: Boolean(data.isRead),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationReadDoc(notiId: string): Promise<void> {
  const path = `notifications/${notiId}`;
  try {
    await updateDoc(doc(db, 'notifications', notiId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createActivityLogDoc(log: ActivityLog): Promise<void> {
  const path = `activity_logs/${log.id}`;
  try {
    await setDoc(doc(db, 'activity_logs', log.id), {
      actorId: clamp(log.actorId, 128),
      actorName: clamp(log.actorName, 120),
      actorRole: log.actorRole,
      action: clamp(log.action, 100),
      target: clamp(log.target, 120),
      details: clamp(log.details, 500),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchContactMessages(uid: string, isAdmin: boolean): Promise<ContactMessage[]> {
  const path = 'contact_messages';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, path), where('senderId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          senderId: String(data.senderId ?? ''),
          senderName: String(data.senderName ?? ''),
          email: String(data.email ?? ''),
          phone: String(data.phone ?? ''),
          topic: String(data.topic ?? ''),
          message: String(data.message ?? ''),
          status: (data.status === 'replied' ? 'replied' : 'open') as ContactMessage['status'],
          adminReply: data.adminReply ? String(data.adminReply) : undefined,
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createContactMessageDoc(msg: ContactMessage, uid: string): Promise<void> {
  const path = `contact_messages/${msg.id}`;
  try {
    await setDoc(doc(db, 'contact_messages', msg.id), {
      senderId: uid,
      senderName: clamp(msg.senderName, 120),
      email: clamp(msg.email, 120),
      phone: clamp(msg.phone, 24),
      topic: clamp(msg.topic, 140),
      message: clamp(msg.message, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyContactMessageDoc(messageId: string, reply: string): Promise<void> {
  const path = `contact_messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contact_messages', messageId), {
      status: 'replied',
      adminReply: clamp(reply, 800),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserProfileDoc(
  uid: string,
  data: { fullName: string; email: string; phone: string; department: string; role?: UserRole; status?: 'active' | 'suspended' },
  isAdminEdit: boolean
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const patch: Record<string, unknown> = {
      fullName: clamp(data.fullName, 120),
      email: clamp(data.email, 120),
      phone: clamp(data.phone, 24),
      department: clamp(data.department, 100),
      updatedAt: serverTimestamp(),
    };
    if (isAdminEdit && data.role) patch.role = data.role;
    if (isAdminEdit && data.status) patch.status = data.status;
    await updateDoc(doc(db, 'users', uid), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
