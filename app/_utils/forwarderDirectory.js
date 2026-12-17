// Deliberately exclude private contact details and other profile fields.
export function forwarderDirectoryEntry(profile, userId) {
  return {
    userId,
    name: String(profile.name ?? "").slice(0, 200),
    country: String(profile.country ?? "").slice(0, 100),
    transportationtype: Array.isArray(profile.transportationtype)
      ? profile.transportationtype.filter(value => typeof value === "string").slice(0, 20)
      : [],
    Experience: String(profile.Experience ?? "").slice(0, 25),
    description: String(profile.description ?? "").slice(0, 3000),
  };
}
