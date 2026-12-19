import { Plane, Ship, TrainFront, Truck, Waypoints } from 'lucide-react';
import { parseDateInput } from './enquiryFormData';

export const shown = (value, fallback = 'Not recorded') =>
  typeof value === 'string' && value.trim() ? value.trim() :
    typeof value === 'number' && Number.isFinite(value) ? String(value) : fallback;

const modes = {
  air: ['Air freight', Plane], 'air freight': ['Air freight', Plane],
  sea: ['Sea freight', Ship], 'sea freight': ['Sea freight', Ship],
  rail: ['Rail freight', TrainFront], 'rail freight': ['Rail freight', TrainFront],
  road: ['Road freight', Truck], 'road freight': ['Road freight', Truck],
  overland: ['Road freight', Truck], 'overland freight': ['Road freight', Truck],
};

export function modePresentation(value) {
  const name = shown(value, '');
  return modes[name.toLowerCase()] || [name || 'Not recorded', Waypoints];
}

const calendar = new Intl.DateTimeFormat('en-GB', { day:'2-digit', month:'2-digit', year:'numeric', timeZone:'UTC' });

export function deliveryTime(value) {
  const time = typeof value?.toMillis === 'function' ? value.toMillis() :
    value instanceof Date ? value.getTime() :
    typeof value === 'string' && value.trim()
      ? Date.parse(parseDateInput(value) || (/^\d{4}-\d{2}-\d{2}T/.test(value) ? value.slice(0, 10) : value)) : NaN;
  return Number.isFinite(time) ? time : null;
}

export function requestedDelivery(value) {
  const time = deliveryTime(value);
  return time === null ? 'Not recorded' : calendar.format(time);
}
