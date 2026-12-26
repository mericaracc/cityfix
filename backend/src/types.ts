import type { Request } from 'express';
import type { createSessions, publicUser } from './auth/session.ts';

export type Role = 'resident' | 'admin';
export type Category = 'roads' | 'garbage' | 'streetlights' | 'accessibility' | 'icy_roads';
export type Status = 'open' | 'in_progress' | 'fixed';

// One type per table in database/schema.ts: a row from `SELECT *` has exactly these fields.
export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  salt: string;
  createdAt: string;
};

export type Report = {
  id: string;
  code: string;
  title: string;
  description: string;
  titleBs: string | null;
  descriptionBs: string | null;
  category: Category;
  status: Status;
  neighborhood: string;
  lat: number;
  lng: number;
  photo: string | null;
  photoStatus: string | null;
  afterPhoto: string | null;
  createdAt: string;
  fixedAt: string | null;
  requestId: string | null;
  authorId: string | null;
};

export type StatusChange = {
  id: number;
  reportId: string;
  status: Status;
  at: string;
  note: string;
  noteBs: string | null;
  byId: string | null;
  byName: string | null;
  byRole: Role | null;
};

export type Notification = {
  id: string;
  userId: string;
  code: string;
  title: string;
  titleBs: string | null;
  status: Status | 'alert';
  note: string;
  noteBs: string | null;
  at: string;
  read: number; // SQLite has no true/false: 1 means read, 0 means unread.
};

export type Language = 'en' | 'bs';
export type Sessions = ReturnType<typeof createSessions>;
export type PublicUser = ReturnType<typeof publicUser>;

export type ApiRequest = Request<Record<string, string>, unknown, Record<string, unknown>> & {
  language?: Language;
  user?: PublicUser;
};

// A report row plus what other tables say about it (see reportDetails in store.ts).
export type ReportImpact = {
  affectedGroups?: string;
  accessEffects?: string;
  severity?: string;
};

export type ReportDetails = Report & ReportImpact & {
  history: StatusChange[];
  supporters: number;
  stillBroken: number;
  supportedByMe: boolean;
  stillBrokenByMe: boolean;
};

export type NewReport = ReportImpact & {
  title: string;
  description: string;
  category: Category;
  lat: number;
  lng: number;
  neighborhood: string;
  authorId: string;
  photo: string | null;
  requestId?: string;
};

export type Change = { status: Status; note: string; afterPhoto?: string | null };
export type Actor = { id: string; name: string; role: Role };

// The committed seed and test snapshots keep the familiar JSON format.
export type StoredUser = PublicUser & { passwordHash: string; salt: string };
type StoredHistory = {
  status: Status;
  at: string;
  note: string;
  by?: Actor;
  translations?: { bs: { note: string } };
};
export type StoredReport = Omit<NewReport, 'authorId'> & {
  id: string;
  code: string;
  status: Status;
  authorId: string | null;
  createdAt: string;
  fixedAt?: string;
  photoStatus?: string;
  afterPhoto: string | null;
  translations?: { bs: { title: string; description: string } };
  history: StoredHistory[];
  supporterIds: string[];
  stillBrokenIds?: string[];
};
type StoredNotification = {
  id: string;
  userId: string;
  code: string;
  title: string;
  status: Status | 'alert';
  note: string;
  at: string;
  read: boolean;
  translations?: { bs: { title: string; note?: string } };
};
export type Snapshot = {
  users: StoredUser[];
  reports: StoredReport[];
  notifications: StoredNotification[];
};
