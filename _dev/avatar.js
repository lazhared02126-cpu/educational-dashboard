// shared/avatar.js — avatar + sign-up profile helpers (no dependency on auth).
//   An avatar is { type: 'emoji', value: '🦊' } or { type: 'photo', value: 'data:image/jpeg;base64,…' } or null.
//   Photos are cropped to a square and shrunk to 160 px in the browser (about 10–20 KB) and stay on the device.
//   Any picture the browser can open is accepted (JPG, PNG, WebP, GIF, BMP, AVIF, ...); it is always saved as a small JPEG.
import { html } from './dom.js';

export const AVATARS = [
  { id: '🦊', en: 'Fox',    fr: 'Renard',     ar: 'ثعلب' },
  { id: '🐼', en: 'Panda',  fr: 'Panda',      ar: 'باندا' },
  { id: '🦉', en: 'Owl',    fr: 'Hibou',      ar: 'بومة' },
  { id: '🐨', en: 'Koala',  fr: 'Koala',      ar: 'كوالا' },
  { id: '🦁', en: 'Lion',   fr: 'Lion',       ar: 'أسد' },
  { id: '🐱', en: 'Cat',    fr: 'Chat',       ar: 'قطة' },
  { id: '🐸', en: 'Frog',   fr: 'Grenouille', ar: 'ضفدع' },
  { id: '🐢', en: 'Turtle', fr: 'Tortue',     ar: 'سلحفاة' }
];
export const ROLES   = ['student', 'teacher', 'parent', 'other'];
export const LEVELS  = ['primary', 'middle', 'secondary', 'university', 'other'];
export const SOURCES = ['friend', 'school', 'social', 'search', 'other'];

export const MAX_FILE = 20 * 1024 * 1024;    // refuse files above 20 MB before reading them (phone photos are big; we shrink them)
/** For <input type="file" accept>: every image type, plus extensions some systems leave without a MIME type. */
export const PHOTO_ACCEPT = 'image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif,.heic,.heif,.tif,.tiff';
const IMG_EXT_RE = /\.(jpe?g|jfif|png|webp|gif|bmp|avif|heic|heif|tiff?|ico)$/i;
const MAX_PHOTO_CHARS = 100000;              // stored photo (data URL) must stay small
const PHOTO_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const pad2 = (n) => String(n).padStart(2, '0');
/** Today as YYYY-MM-DD in the visitor's own time zone. */
export function todayISO() { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
/** A real calendar date between 1900-01-01 and today, as YYYY-MM-DD; otherwise ''. */
export function cleanBirthday(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v == null ? '' : v));
  if (!m) return '';
  const y = +m[1], mo = +m[2], d = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
  return (y < 1900 || m[0] > todayISO()) ? '' : m[0];
}
/** Age in whole years from a YYYY-MM-DD birthday, or null. */
export function ageFrom(iso) {
  const b = cleanBirthday(iso);
  if (!b) return null;
  const t = todayISO();
  let age = +t.slice(0, 4) - +b.slice(0, 4);
  if (t.slice(5) < b.slice(5)) age--;
  return age;
}

/** Return a safe avatar object or null. Used on write (sign-up) and on read (welcome bar). */
export function cleanAvatar(a) {
  if (!a || typeof a !== 'object') return null;
  if (a.type === 'emoji' && AVATARS.some((x) => x.id === a.value)) return { type: 'emoji', value: a.value };
  if (a.type === 'photo' && typeof a.value === 'string' && a.value.length <= MAX_PHOTO_CHARS && PHOTO_RE.test(a.value)) {
    return { type: 'photo', value: a.value };
  }
  return null;
}

/** Keep only the known sign-up answers (avatar, role, level, source, birthday), each checked. */
export function cleanProfile(x) {
  const o = {};
  if (!x || typeof x !== 'object') return o;
  const av = cleanAvatar(x.avatar);
  if (av) o.avatar = av;
  if (ROLES.includes(x.role)) o.role = x.role;
  if (o.role === 'student' && LEVELS.includes(x.level)) o.level = x.level;
  if (SOURCES.includes(x.source)) o.source = x.source;
  const bd = cleanBirthday(x.birthday);
  if (bd) o.birthday = bd;
  return o;
}

export const avatarName = (id, lang) => {
  const a = AVATARS.find((x) => x.id === id);
  return a ? (a[lang] || a.en) : id;
};

/** Picture file → square 160 px JPEG data URL. Rejects with Error('type' | 'size' | 'read').
 *  'read' = the browser cannot open that format (e.g. HEIC outside Safari). */
export function fileToAvatar(file) {
  return new Promise((resolve, reject) => {
    // Any image/* type is accepted; some systems give HEIC/AVIF files an empty type, so the extension counts too.
    if (!file || !(/^image\//.test(file.type) || IMG_EXT_RE.test(file.name || ''))) { reject(new Error('type')); return; }
    if (file.size > MAX_FILE) { reject(new Error('size')); return; }
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('read'));
      img.onload = () => {
        const S = 160;
        const c = document.createElement('canvas');
        c.width = S; c.height = S;
        const g = c.getContext('2d');
        const w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
        if (!g || !side) { reject(new Error('read')); return; }
        g.fillStyle = '#ffffff';            // transparent PNGs get a white background
        g.fillRect(0, 0, S, S);
        g.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, S, S);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(fr.result);          // a data: URL (allowed by the CSP img-src)
    };
    fr.readAsDataURL(file);
  });
}

/** Markup for an avatar. `fallback` = name used for the initial when there is no avatar. */
export function avatarView(avatar, fallback, large = false) {
  const av = cleanAvatar(avatar);
  const size = large ? 'edu-avatar edu-avatar--lg' : 'edu-avatar';
  const px = large ? 72 : 44;
  if (av && av.type === 'photo') return html`<img class="${size}" src="${av.value}" alt="" width="${px}" height="${px}">`;
  if (av && av.type === 'emoji') return html`<span class="${size}" aria-hidden="true">${av.value}</span>`;
  return html`<span class="${size}" aria-hidden="true">${String(fallback || '?').trim().charAt(0).toUpperCase() || '?'}</span>`;
}
