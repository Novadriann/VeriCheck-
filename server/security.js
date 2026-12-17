import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import demo from './demo-data.json' with { type: 'json' };

const deriveKey = promisify(scrypt);
const demoPasswords = {
  verifikator: 'VERICHECK_VERIFIKATOR_PASSWORD',
  'dpjp.rizki': 'VERICHECK_DPJP_PASSWORD',
  'coder.yuli': 'VERICHECK_CODER_PASSWORD',
  'perawat.anita': 'VERICHECK_PERAWAT_PASSWORD',
};

export const SESSION_SECONDS = 8 * 60 * 60;
const LOGIN_WINDOW = 15 * 60 * 1000;
const LOGIN_LIMIT = 8;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function passwordHash(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64);
  return salt + ':' + key.toString('hex');
}

export async function checkPassword(password, stored) {
  if (!stored) return false;
  const [salt, key] = stored.split(':');
  const actual = await deriveKey(password, salt, 64);
  return timingSafeEqual(actual, Buffer.from(key, 'hex'));
}

export async function createDemo() {
  const data = structuredClone(demo);
  data.epoch = randomBytes(16).toString('hex');
  data.sessions = {};
  data.events = [];
  await Promise.all(data.users.map(async user => {
    const envName = demoPasswords[user.username];
    if (!envName) return;
    const password = process.env[envName];
    if (!password || password.length < 6 || password.length > 128) {
      throw new Error(`Set a 6–128 character password in ${envName}`);
    }
    user.passwordHash = await passwordHash(password);
  }));
  return data;
}

const tokenKey = token => createHash('sha256').update(token).digest('hex');

export function getActor(data, token) {
  const session = token && data.sessions[tokenKey(token)];
  const actor = session && session.expires > Date.now() &&
    data.users.find(user => user.id === session.userId && user.aktif);
  if (!actor) throw new HttpError(401, 'Sesi berakhir. Silakan masuk kembali.');
  return actor;
}

export function revokeSession(data, token) {
  if (!token || !data.sessions[tokenKey(token)]) return false;
  delete data.sessions[tokenKey(token)];
  return true;
}

export function revokeUserSessions(data, userId, exceptToken) {
  const exceptKey = exceptToken && tokenKey(exceptToken);
  for (const [key, session] of Object.entries(data.sessions)) {
    if (session.userId === userId && key !== exceptKey) delete data.sessions[key];
  }
}

export async function login(data, username, password) {
  const user = data.users.find(candidate => candidate.username.toLowerCase() === username);
  const invalid = { status: 401, error: 'Username atau kata sandi salah.' };
  if (!user?.passwordHash) return { ...invalid, unchanged: true };

  const now = Date.now();
  const attempts = user.attempts?.until > now ? user.attempts : { count: 0, until: now + LOGIN_WINDOW };
  if (attempts.count >= LOGIN_LIMIT) {
    return { status: 429, error: 'Terlalu banyak percobaan. Coba kembali dalam 15 menit.', unchanged: true };
  }
  if (!(await checkPassword(password, user.passwordHash))) {
    attempts.count++;
    user.attempts = attempts;
    return invalid;
  }
  if (!user.aktif) {
    return { status: 403, error: 'Akun ini nonaktif. Hubungi verifikator untuk mengaktifkan kembali.', unchanged: true };
  }

  delete user.attempts;
  for (const [key, session] of Object.entries(data.sessions)) {
    if (session.expires <= now) delete data.sessions[key];
  }
  const token = randomBytes(32).toString('base64url');
  data.sessions[tokenKey(token)] = { userId: user.id, expires: now + SESSION_SECONDS * 1000 };
  return { actor: user, token };
}
