export const cargoFields = [
  { name: 'Commodity', label: 'Commodity', placeholder: 'e.g. Industrial pumps' },
  { name: 'GrossWeight', label: 'Gross weight', placeholder: 'e.g. 320 kg' },
  { name: 'VolumeWeight', label: 'Volume weight', placeholder: 'e.g. 240 kg' },
  { name: 'Dimenssion', label: 'Dimensions', placeholder: 'e.g. 120 × 80 × 85 cm' },
  { name: 'Temprature', label: 'Temperature control', placeholder: 'e.g. Ambient' },
  { name: 'HS', label: 'HS code', placeholder: 'e.g. 8413.70' },
];
export const deliveryFields = [
  { name: 'Special', label: 'Special conditions', placeholder: 'Handling instructions, or N/A' },
  { name: 'Note', label: 'Notes', placeholder: 'Anything else the forwarder should know, or N/A' },
];
export const modes = [
  { value: 'Air', label: 'Air freight' }, { value: 'Sea', label: 'Sea freight' },
  { value: 'Rail', label: 'Rail freight' }, { value: 'Overland', label: 'Road freight' },
];

function validIso(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000-')) return false;
  const d = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(d.valueOf()) && d.toISOString().slice(0, 10) === iso;
}

export function formatDateInput(value) {
  const text = value.trim();
  return /^\d{8}$/.test(text) ? text.replace(/^(\d{2})(\d{2})(\d{4})$/, '$1/$2/$3') : text;
}

export function parseDateInput(value) {
  const bits = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(formatDateInput(value));
  if (!bits) return null;
  const [, day, month, year] = bits;
  const iso = `${year}-${month}-${day}`;
  return validIso(iso) ? iso : null;
}

function dateLabel(iso) {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

function dateFromRecord(value) {
  if (typeof value === 'string') {
    if (validIso(value)) return dateLabel(value);
    const uk = parseDateInput(value);
    if (uk) return dateLabel(uk);
    // Accept ISO timestamps and the previous browser Date() representation.
    const isIsoTime = /^\d{4}-\d{2}-\d{2}T/.test(value);
    if ((!isIsoTime || !validIso(value.slice(0, 10))) && !/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s/.test(value)) return '';
    if (!Number.isFinite(Date.parse(value))) return '';
    return dateLabel(isIsoTime ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10));
  }
  try {
    const date = value instanceof Date ? value : typeof value?.toDate === 'function' ? value.toDate()
      : typeof value?.seconds === 'number' ? new Date(value.seconds * 1000) : null;
    return date && Number.isFinite(date.valueOf()) ? dateLabel(date.toISOString().slice(0, 10)) : '';
  } catch {
    return '';
  }
}

export function initialEnquiry(row) {
  const fields = Object.fromEntries([...cargoFields, ...deliveryFields].map(({ name }) => {
    const value = name === 'HS' ? row?.HsCode ?? row?.HS : row?.[name];
    return [name, typeof value === 'string' || typeof value === 'number' ? String(value) : ''];
  }));
  const today = new Date();
  const localToday = [today.getDate(), today.getMonth() + 1, today.getFullYear()]
    .map(part => String(part).padStart(2, '0')).join('/');
  return {
    ...fields, selectedCounty: row?.origin ?? row?.selectedCounty ?? null, destination: row?.destination ?? null,
    date: row ? dateFromRecord(row.date) : localToday, transportation: row ? row.transportation ?? '' : 'Air',
    Switch: row ? row.Switch ?? '' : 'No', transit: row ? row.transit ?? '' : 'No',
  };
}

function validRoute(value) {
  // Match Firestore's bounded, non-blank country text check.
  return typeof value === 'string' && [...value].length <= 100 && /[^\s\p{Z}\p{Cc}\p{Cf}]/u.test(value);
}

export function routeRequired(name, values, unchangedLegacy) {
  return !unchangedLegacy || validRoute(unchangedLegacy[name]) || values[name] !== unchangedLegacy[name];
}

export function formErrors(step, values, unchangedLegacy) {
  if (step === 0) {
    const routes = [['selectedCounty', 'origin'], ['destination', 'destination']];
    return Object.fromEntries(routes
      .filter(([name]) => routeRequired(name, values, unchangedLegacy) && !validRoute(values[name]))
      .map(([name, label]) => [name, `Choose the ${label} country.`]));
  }
  const fields = step === 1 ? cargoFields : step === 3 ? deliveryFields : [];
  const errors = Object.fromEntries(fields.filter(({ name }) => !values[name].trim() && (!unchangedLegacy || values[name] !== unchangedLegacy[name]))
    .map(({ name, label }) => [name, `Enter ${label.toLowerCase()}.`]));
  if (step === 3 && values.date.trim() && !parseDateInput(values.date)) errors.date = 'Enter a valid date as DD/MM/YYYY, or leave it blank.';
  return errors;
}

export function enquiryPayload(values, original, initial) {
  const payload = { ...values, date: parseDateInput(values.date) };
  if (original) {
    // Keep storage fields exactly as they were until changed. Undefined keys are
    // filtered by the update adapter so previously absent fields stay absent.
    for (const name of Object.keys(payload)) {
      const storageKey = name === 'HS' ? 'HsCode' : name === 'selectedCounty' ? 'origin' : name;
      if (values[name] === initial[name]) payload[name] = original[storageKey];
    }
  }
  return payload;
}

export function enquiryValueLabel(value) {
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return typeof value === 'string' && value.trim() ? value : 'Not specified';
}
