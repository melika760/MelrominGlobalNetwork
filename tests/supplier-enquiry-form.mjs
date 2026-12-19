import assert from 'node:assert/strict';
import test from 'node:test';
import { enquiryPayload, formErrors, initialEnquiry, parseDateInput } from '../app/(routes)/dashboard/Shipping/_components/enquiryFormData.js';

test('requested delivery accepts UK dates and rejects impossible dates', () => {
  assert.equal(parseDateInput('17012027'), '2027-01-17');
  assert.equal(parseDateInput('29/02/2028'), '2028-02-29');
  assert.equal(parseDateInput('29/02/2027'), null);
  assert.equal(parseDateInput('31/04/2028'), null);
});

test('new enquiries require both countries and retain existing cargo and delivery requirements', () => {
  const values = initialEnquiry();
  assert.deepEqual(formErrors(0, values), {
    selectedCounty: 'Choose the origin country.', destination: 'Choose the destination country.',
  });
  assert.deepEqual(formErrors(0, { ...values, selectedCounty: 'Germany' }), {
    destination: 'Choose the destination country.',
  });
  assert.deepEqual(formErrors(0, { ...values, selectedCounty: '\u200b', destination: 'A'.repeat(101) }), {
    selectedCounty: 'Choose the origin country.', destination: 'Choose the destination country.',
  });
  assert.deepEqual(formErrors(0, { ...values, selectedCounty: 'Côte d’Ivoire', destination: 'United Kingdom' }), {});
  assert.deepEqual(Object.keys(formErrors(1, values)).sort(),
    ['Commodity', 'Dimenssion', 'GrossWeight', 'HS', 'Temprature', 'VolumeWeight']);
  assert.deepEqual(Object.keys(formErrors(3, values)).sort(), ['Note', 'Special']);
  assert.equal(enquiryPayload({ ...values, date: '' }).date, null);
});

test('an edit preserves historical types and does not invent absent fields', () => {
  const recordedDate = { toDate: () => new Date('2027-01-23T00:00:00Z') };
  const row = {
    Commodity: 'Pump housings', HsCode: 841370, origin: 'Belgium', destination: 'United Kingdom',
    transportation: 'Overland', date: recordedDate, GrossWeight: '360 kg',
  };
  const initial = initialEnquiry(row);
  assert.equal(initial.date, '23/01/2027');
  assert.equal(initial.HS, '841370');
  assert.equal(initial.selectedCounty, 'Belgium');
  const values = { ...initial, GrossWeight: '365 kg' };
  assert.deepEqual(formErrors(1, values, initial), {});
  assert.deepEqual(formErrors(3, values, initial), {});
  assert.equal(formErrors(1, { ...values, GrossWeight: '' }, initial).GrossWeight, 'Enter gross weight.');
  const patch = enquiryPayload(values, row, initial);
  assert.equal(patch.GrossWeight, '365 kg');
  assert.equal(patch.HS, 841370);
  assert.equal(patch.date, recordedDate);
  assert.equal(patch.transportation, 'Overland');
  assert.equal(patch.Note, undefined);
});


test('a historical edit may leave an absent route unchanged but cannot clear an existing country', () => {
  const partial = { destination: 'United Kingdom', Commodity: 'Pumps' };
  const initial = initialEnquiry(partial);
  const touchedCargo = { ...initial, Commodity: 'Industrial pumps' };
  assert.deepEqual(formErrors(0, touchedCargo, initial), {});
  assert.equal(enquiryPayload(touchedCargo, partial, initial).selectedCounty, undefined);
  assert.deepEqual(formErrors(0, { ...touchedCargo, destination: null }, initial), {
    destination: 'Choose the destination country.',
  });
  const populatedRoute = { ...touchedCargo, selectedCounty: 'Netherlands' };
  assert.deepEqual(formErrors(0, populatedRoute, initial), {});
  assert.equal(enquiryPayload(populatedRoute, partial, initial).selectedCounty, 'Netherlands');
});
