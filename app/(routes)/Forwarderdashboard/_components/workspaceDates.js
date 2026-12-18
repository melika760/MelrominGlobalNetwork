const options = { day:'2-digit', month:'2-digit', year:'numeric' };
const utc = new Intl.DateTimeFormat('en-GB', { ...options, timeZone:'UTC' });
const local = new Intl.DateTimeFormat('en-GB', options);

export const dateLabel = time => Number.isFinite(time) ? utc.format(time) : 'Not specified';
export const localDateLabel = time => Number.isFinite(time) ? local.format(time) : 'Not specified';

export function formatUKDateInput(value) {
  // A numeric mobile keyboard may not have slash. Accept eight digits as an
  // alternative, then present the same unambiguous format used by every screen.
  return /^\d{8}$/.test(value) ? value.replace(/^(\d{2})(\d{2})(\d{4})$/, '$1/$2/$3') : value;
}

export function parseUKDate(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(formatUKDateInput(value.trim()));
  if (!match) return null;
  const [, day, month, year] = match;
  if (year < '0001') return null;
  const iso = `${year}-${month}-${day}`;
  const actual = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(actual.getTime()) && actual.toISOString().startsWith(iso+'T') ? iso : null;
}
