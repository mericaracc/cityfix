import type { Request } from 'express';
import type { Category, Report, Role, Status, StatusChange } from './generated/prisma/client.ts';
import type { createSessions, publicUser } from './auth.ts';

export type Language = 'en' | 'bs';
export type Sessions = ReturnType<typeof createSessions>;
export type PublicUser = ReturnType<typeof publicUser>;

export type ApiRequest = Request<Record<string, string>, unknown, Record<string, unknown>> & {
  language?: Language;
  user?: PublicUser;
};

export type ReportDetails = Report & {
  history: StatusChange[];
  _count: { supports: number; stillBrokenVotes: number };
  supports: { userId: string }[];
  stillBrokenVotes: { userId: string }[];
};

export type NewReport = {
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
  status: Status;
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
