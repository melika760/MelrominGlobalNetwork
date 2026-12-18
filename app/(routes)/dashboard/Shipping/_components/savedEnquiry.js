// Use the existing quote projection. Profile/account metadata and the saved
// ShippingData document ID are not included in the data sent to forwarders.
export function enquiryPayloadFromStored(row) {
  const allowed = ['Commodity','VolumeWeight','Dimenssion','Temprature','GrossWeight',
    'Special','Note','destination','date','transportation','Switch','transit'];
  const entries = allowed.map(key => [key,row[key]]);
  entries.push(['selectedCounty',row.origin ?? row.selectedCounty],['HS',row.HsCode ?? row.HS]);
  return Object.fromEntries(entries.filter(([, value]) => value !== undefined));
}

export function hasMatchingCriteria(row) {
  const modes = Array.isArray(row.transportation) ? row.transportation : [row.transportation];
  return typeof row.destination === 'string' && Boolean(row.destination.trim()) && modes.length > 0 &&
    modes.every(mode => typeof mode === 'string' && Boolean(mode.trim()));
}
