import { randomBytes } from 'node:crypto';
import { CODE, REKAP, ROOTS, defRoot, rmSpecs, score } from '../public/frontend/audit-spec.js';
import { HttpError, checkPassword, createDemo, passwordHash, revokeUserSessions } from './security.js';

const roles = ['Verifikator', 'DPJP', 'Coder', 'Perawat'];
const isVerifier = actor => actor.role === 'Verifikator';
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta', dateStyle: 'short', timeStyle: 'short',
});

function requireValue(condition, message, status = 400) {
  if (!condition) throw new HttpError(status, message);
}

function text(value, max = 4000) {
  requireValue(typeof value === 'string' && value.length <= max, 'Isi kolom atau panjang data tidak valid.');
  return value.trim();
}

function requirePassword(value) {
  requireValue(typeof value === 'string' && value.length >= 6 && value.length <= 128,
    'Kata sandi harus berisi 6 sampai 128 karakter.');
  return value;
}

function requireVerifier(actor) {
  requireValue(isVerifier(actor), 'Aksi ini hanya untuk verifikator.', 403);
}

function publicUser(user) {
  const { id, nama, username, role, unit, email, aktif } = user;
  return { id, nama, username, role, unit, email, aktif };
}

export function viewFor(data, actor, revision) {
  const verifier = isVerifier(actor);
  const findings = verifier ? data.findings : data.findings.filter(f => f.assignee === actor.id);
  const recordIds = new Set(findings.map(f => f.recId));
  const records = verifier ? data.records : data.records
    .filter(record => recordIds.has(record.id))
    .map(({ rmAns, rmNote, rmCat, codeAns, codeNote, codeCat, ...record }) => record);
  return {
    revision, epoch: data.epoch, actor: publicUser(actor),
    users: (verifier ? data.users : [actor]).map(publicUser),
    records, findings, notifs: data.notifs.filter(notif => notif.to === actor.id),
  };
}

function pendingFindings(data, recordId) {
  return data.findings.filter(f => f.recId === recordId && f.status !== 'Selesai');
}

function refreshClaim(data, record) {
  if (!record.rmDone || !record.codeDone || pendingFindings(data, record.id).length) {
    record.claim = 'Belum Diajukan';
  }
}

function log(finding, actor, msg, ts) {
  finding.log.push({ ts, by: actor.nama, txt: msg });
}

function notify(data, to, type, title, msg, finding, ts) {
  data.notifs.push({ id: data.ctr.n++, to, type, title, msg, fid: finding.id, ts, read: false });
}

function auditAnswers(sections, payload) {
  const answers = {};
  const notes = {};
  for (const section of sections) {
    for (const [index] of section.items.entries()) {
      const key = section.k + index;
      const option = section.opts.find(opt => opt.v === payload.answers?.[key]);
      requireValue(option, 'Seluruh indikator wajib memiliki penilaian yang valid.');
      answers[key] = option.v;
      if (!option.pos) {
        const note = text(payload.notes?.[key] ?? '');
        requireValue(note, 'Keterangan wajib diisi untuk penilaian selain Lengkap/Benar/Ya.');
        notes[key] = note;
      }
    }
  }
  return { answers, notes };
}

function auditRecap(input) {
  const recap = {};
  for (const [key] of REKAP) {
    const value = input?.[key]?.v;
    requireValue(value === 'Ada' || value === 'Tidak', 'Lengkapi rekapitulasi temuan audit.');
    const note = text(input[key].t ?? '');
    requireValue(key === 'sesuai' || value === 'Tidak' || note, 'Kolom Temuan wajib diisi untuk kategori bernilai Ada.');
    recap[key] = { v: value, t: note };
  }
  requireValue(recap.sesuai.v !== 'Ada' || !REKAP.slice(1).some(([key]) => recap[key].v === 'Ada'),
    'Kategori Sesuai tidak dapat bernilai Ada bersamaan dengan temuan lain.');
  return recap;
}

function saveAudit(data, actor, payload, ts) {
  requireVerifier(actor);
  const record = data.records.find(r => r.id === payload.id);
  requireValue(record, 'Data RME tidak ditemukan.', 404);
  const { scope } = payload;
  requireValue(scope === 'rme' || scope === 'code', 'Jenis audit tidak valid.');
  const isRme = scope === 'rme';
  requireValue(isRme || record.rmDone, 'Selesaikan Audit Dokumen RME terlebih dahulu.');
  const prefix = isRme ? 'rm' : 'code';
  const version = record[prefix + 'Revision'] || 0;
  requireValue(payload.version === version, 'Audit ini telah berubah. Pilih ulang data RME sebelum menyimpan.', 409);
  const sections = isRme ? rmSpecs(record) : CODE;
  const jenis = isRme ? 'Audit Dokumen' : 'Audit Coding';
  const { answers, notes } = auditAnswers(sections, payload);
  const sc = score(sections, answers);
  const previous = data.findings.filter(f => f.recId === record.id && f.scope === scope);
  const byKey = new Map(previous.map(f => [f.ansKey, f]));
  const updated = [];

  for (const section of sections) {
    for (const [index, item] of section.items.entries()) {
      const key = section.k + index;
      const option = section.opts.find(opt => opt.v === answers[key]);
      if (option.pos) continue;

      const old = byKey.get(key);
      const fields = {
        bagian: section.title, short: section.short, item: item.n, desc: item.d || '',
        nilai: option.l, nilaiV: option.v, ket: notes[key], temuan: section.short + ': ' + item.n,
      };
      if (old && old.status !== 'Selesai') {
        if (old.nilaiV !== fields.nilaiV || old.ket !== fields.ket) {
          log(old, actor, 'Penilaian atau keterangan temuan diperbarui.', ts);
          old.version = (old.version || 0) + 1;
        }
        updated.push(Object.assign(old, fields));
        continue;
      }

      const finding = {
        ...fields, id: data.ctr.f++, recId: record.id, jenis, kategori: section.cat,
        status: 'Belum', phase: '', assignee: 0, rootCause: defRoot(scope, section, option),
        catatan: '', tgl: ts.slice(0, 10), ansKey: key, scope, version: 0,
        posVal: section.opts.find(opt => opt.pos).v, log: [],
      };
      log(finding, actor, `Temuan dicatat dari ${jenis} (${option.l}).`, ts);
      updated.push(finding);
    }
  }

  const kept = new Set(updated.map(f => f.id));
  for (const old of previous) {
    if (!kept.has(old.id) && old.status !== 'Selesai') {
      old.status = 'Selesai';
      old.phase = '';
      old.version = (old.version || 0) + 1;
      log(old, actor, 'Ditutup setelah penilaian audit diperbarui.', ts);
    }
  }
  const oldIds = new Set(previous.map(f => f.id));
  data.findings.push(...updated.filter(f => !oldIds.has(f.id)));

  Object.assign(record, {
    [prefix + 'Ans']: answers, [prefix + 'Note']: notes, [prefix + 'Done']: true,
    [prefix + 'Pct']: sc.pct, [prefix + 'Revision']: version + 1,
    [prefix + 'Cat']: text(payload.comment ?? ''),
  });
  if (!isRme) record.codeRekap = auditRecap(payload.recap);
  refreshClaim(data, record);
  data.events.push({ type: jenis, recordId: record.id, actorId: actor.id, ts, score: sc.pct });
  return { sc, added: updated.length };
}

function updateFinding(data, actor, payload, ts) {
  const finding = data.findings.find(f => f.id === payload.id);
  requireValue(finding && (isVerifier(actor) || finding.assignee === actor.id),
    'Temuan tidak ditemukan.', 404);
  const { action } = payload;
  const stage = finding.status === 'Proses' ? finding.phase : finding.status;
  const allowed = isVerifier(actor)
    ? { Belum: ['tag'], diminta: ['ingat', 'simpan'], dikembalikan: ['ingat', 'simpan'], dilengkapi: ['kembali', 'sesuai'] }[stage]
    : { diminta: ['lengkap'], dikembalikan: ['lengkap'] }[stage];
  requireValue(allowed?.includes(action) && payload.version === (finding.version || 0),
    'Status temuan telah berubah atau aksinya tidak tersedia.', 409);

  const record = data.records.find(r => r.id === finding.recId);
  const note = text(payload.note ?? '');
  if (payload.root !== undefined && isVerifier(actor)) {
    requireValue(ROOTS.includes(payload.root), 'Akar masalah tidak valid.');
    finding.rootCause = payload.root;
  }
  const to = data.users.find(user => user.id === (action === 'tag' ? payload.to : finding.assignee));
  const send = (type, title, msg) => {
    if (to) notify(data, to.id, type, title, `RM ${record.rm} — ${finding.item}${msg}`, finding, ts);
  };

  switch (action) {
    case 'tag':
      requireValue(to?.aktif && to.id !== actor.id, 'Pilih petugas yang aktif.');
      Object.assign(finding, { assignee: to.id, status: 'Proses', phase: 'diminta', catatan: note });
      log(finding, actor, `Ditag dan diminta melengkapi: ${to.nama}. Pesan: ${note}`, ts);
      send('tag', 'Permintaan melengkapi dokumen', ': ' + note);
      break;
    case 'ingat':
      send('pengingat', 'Pengingat: dokumen belum dilengkapi', '');
      log(finding, actor, 'Pengingat dikirim.', ts);
      break;
    case 'simpan':
      log(finding, actor, 'Akar masalah diperbarui.', ts);
      break;
    case 'lengkap':
      finding.phase = 'dilengkapi';
      if (note) finding.catatan = note;
      log(finding, actor, 'Ditandai sudah dilengkapi' + (note ? '. Catatan: ' + note : '.'), ts);
      for (const verifier of data.users.filter(user => user.aktif && isVerifier(user))) {
        notify(data, verifier.id, 'diterima', 'Perbaikan diterima — perlu dicek',
          `${actor.nama} melengkapi RM ${record.rm}: ${finding.item}`, finding, ts);
      }
      break;
    case 'kembali':
      requireValue(note, 'Catatan verifikator wajib diisi untuk mengembalikan temuan.');
      Object.assign(finding, { phase: 'dikembalikan', catatan: note });
      log(finding, actor, `Dikembalikan ke ${to?.nama || 'petugas'}: belum sesuai. Catatan: ${note}`, ts);
      send('dikembalikan', 'Perbaikan dikembalikan', ': ' + note);
      break;
    case 'sesuai': {
      Object.assign(finding, { status: 'Selesai', phase: '' });
      log(finding, actor, 'Diverifikasi sesuai. Temuan selesai.' + (note ? ' Catatan: ' + note : ''), ts);
      const isRme = finding.scope === 'rme';
      const prefix = isRme ? 'rm' : 'code';
      const answers = record[prefix + 'Ans'];
      answers[finding.ansKey] = finding.posVal;
      record[prefix + 'Pct'] = score(isRme ? rmSpecs(record) : CODE, answers).pct;
      record[prefix + 'Revision'] = (record[prefix + 'Revision'] || 0) + 1;
      refreshClaim(data, record);
      send('selesai', 'Perbaikan terverifikasi', ' dinyatakan sesuai');
      break;
    }
  }
  finding.version = (finding.version || 0) + 1;
  return { assigneeName: to?.nama };
}

function profile(payload) {
  const nama = text(payload.nama, 160);
  requireValue(nama, 'Nama tidak boleh kosong.');
  return { nama, unit: text(payload.unit, 160), email: text(payload.email, 254) };
}

async function updateUser(data, actor, payload) {
  requireVerifier(actor);
  if (payload.action === 'save') {
    const fields = profile(payload);
    requireValue(roles.includes(payload.role), 'Peran tidak valid.');
    fields.role = payload.role;
    if (payload.id === 0) {
      const username = text(payload.username, 80);
      requireValue(username, 'Username wajib diisi.');
      requireValue(!data.users.some(u => u.username.toLowerCase() === username.toLowerCase()),
        'Username sudah digunakan.', 409);
      const hash = await passwordHash(requirePassword(payload.password));
      data.users.push({ ...fields, id: data.ctr.u++, username, passwordHash: hash, aktif: true });
      return {};
    }
    const target = data.users.find(user => user.id === payload.id);
    requireValue(target, 'Pengguna tidak ditemukan.', 404);
    requireValue(target.id !== actor.id || target.role === fields.role, 'Peran akun sendiri tidak dapat diubah.', 403);
    if (target.role !== fields.role) revokeUserSessions(data, target.id);
    Object.assign(target, fields);
    return {};
  }
  const target = data.users.find(user => user.id === payload.id);
  requireValue(target, 'Pengguna tidak ditemukan.', 404);
  if (payload.action === 'toggle') {
    requireValue(target.id !== actor.id, 'Akun sendiri tidak dapat dinonaktifkan.', 403);
    requireValue(payload.active === target.aktif, 'Status pengguna telah diperbarui.', 409);
    target.aktif = !target.aktif;
    if (!target.aktif) revokeUserSessions(data, target.id);
    return { name: target.nama, active: target.aktif };
  }
  requireValue(payload.action === 'reset-password', 'Aksi pengguna tidak valid.');
  const password = randomBytes(12).toString('base64url');
  target.passwordHash = await passwordHash(password);
  delete target.attempts;
  revokeUserSessions(data, target.id, target.id === actor.id ? payload.token : undefined);
  return { name: target.nama, password };
}

export async function mutate(data, actor, endpoint, payload, token) {
  requireValue(payload.epoch === data.epoch, 'Data simulasi sudah diatur ulang. Muat ulang halaman.', 409);
  const ts = clock.format(new Date());
  switch (endpoint) {
    case 'audit':
      return saveAudit(data, actor, payload, ts);
    case 'finding':
      return updateFinding(data, actor, payload, ts);
    case 'notifications': {
      const found = data.notifs.filter(n => n.to === actor.id && (payload.id === 'all' || payload.id === n.id));
      requireValue(payload.id === 'all' || found.length, 'Notifikasi tidak ditemukan.', 404);
      for (const notif of found) notif.read = true;
      return {};
    }
    case 'profile':
      Object.assign(actor, profile(payload));
      return {};
    case 'password':
      requireValue(typeof payload.old === 'string' && payload.old.length <= 128 &&
        await checkPassword(payload.old, actor.passwordHash), 'Kata sandi saat ini salah.');
      actor.passwordHash = await passwordHash(requirePassword(payload.password));
      revokeUserSessions(data, actor.id, token);
      return {};
    case 'users':
      return updateUser(data, actor, { ...payload, token });
    case 'reset-demo': {
      requireVerifier(actor);
      const fresh = await createDemo();
      const replacement = fresh.users.find(user => user.id === actor.id && user.username === actor.username && user.aktif && isVerifier(user));
      if (replacement) {
        for (const [key, value] of Object.entries(data.sessions)) {
          if (value.userId === actor.id) fresh.sessions[key] = value;
        }
      }
      Object.assign(data, fresh);
      return { signedOut: !replacement };
    }
    default:
      throw new HttpError(404, 'Aksi tidak ditemukan.');
  }
}
