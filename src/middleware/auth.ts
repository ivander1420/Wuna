import type {Request, Response, NextFunction} from 'express';
import type {DecodedIdToken} from 'firebase-admin/auth';
import {eq} from 'drizzle-orm';
import {adminAuth} from '../lib/firebase-admin.ts';
import {db} from '../db/index.ts';
import {profiles} from '../db/schema.ts';

export type UserRole =
  | 'super_admin'
  | 'content_admin'
  | 'cultural_editor'
  | 'research_contributor'
  | 'moderator'
  | 'user';

export interface ProfileRecord {
  id: number;
  uid: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  location: string;
  website: string;
  avatarUrl: string;
  isPrivate: boolean;
  role: string;
  messagePermission: string;
  replyPermission: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  profile?: ProfileRecord;
}

export const PROTECTED_ADMIN_EMAILS = new Set(
  [
    'ivander1420@gmail.com',
    'sgrinpil@gmail.com',
    (process.env['INITIAL_ADMIN_EMAIL'] || '').toLowerCase(),
  ].filter(Boolean)
);

export function isProtectedSuperAdminEmail(email: string): boolean {
  return PROTECTED_ADMIN_EMAILS.has(email.toLowerCase());
}

function makeUsername(email: string, uid: string): string {
  const base = (email.split('@')[0] || 'wuna')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18);
  const suffix = uid.slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, 'x');
  return `${base || 'wuna'}_${suffix}`;
}

export async function syncProfile(decoded: DecodedIdToken): Promise<ProfileRecord> {
  const email = (decoded.email || '').toLowerCase();
  const displayName = decoded.name || (email ? email.split('@')[0] : 'Anggota WUNA');
  const avatarUrl = decoded.picture || '';
  const initialRole = email && isProtectedSuperAdminEmail(email) ? 'super_admin' : 'user';

  const existing = await db.select().from(profiles).where(eq(profiles.uid, decoded.uid)).limit(1);
  if (existing[0]) {
    if (email && isProtectedSuperAdminEmail(email) && existing[0].role !== 'super_admin') {
      const promoted = await db
        .update(profiles)
        .set({role: 'super_admin', updatedAt: new Date()})
        .where(eq(profiles.id, existing[0].id))
        .returning();
      return promoted[0];
    }
    return existing[0];
  }

  let candidateUsername = makeUsername(email, decoded.uid);
  const clash = await db.select({id: profiles.id}).from(profiles).where(eq(profiles.username, candidateUsername)).limit(1);
  if (clash[0]) {
    candidateUsername = `${candidateUsername}${Math.floor(Math.random() * 900 + 100)}`;
  }

  const inserted = await db
    .insert(profiles)
    .values({
      uid: decoded.uid,
      email: email || `${decoded.uid}@wuna.local`,
      username: candidateUsername,
      displayName,
      avatarUrl,
      role: initialRole,
    })
    .onConflictDoUpdate({
      target: profiles.uid,
      set: {
        email: email || `${decoded.uid}@wuna.local`,
        updatedAt: new Date(),
      },
    })
    .returning();

  return inserted[0];
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.profile = await syncProfile(decoded);
  } catch {
    // Ignore invalid optional token and continue unauthenticated
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({error: 'Silakan masuk terlebih dahulu untuk melanjutkan.'});
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({error: 'Token sesi tidak valid.'});
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.profile = await syncProfile(decoded);
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({error: 'Sesi berakhir atau tidak valid. Silakan masuk kembali.'});
  }
};

export const requireRole = (allowed: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.profile) {
      res.status(401).json({error: 'Autentikasi diperlukan.'});
      return;
    }
    if (!allowed.includes(req.profile.role as UserRole)) {
      res.status(403).json({error: 'Anda tidak memiliki izin untuk mengakses tindakan ini.'});
      return;
    }
    next();
  };
};
