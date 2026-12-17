// A hosted preview must never silently fall back to production Firebase.
const staging = process.env.NEXT_PUBLIC_MELROMIN_CLOUD_STAGING === '1';
const netlify = process.env.NETLIFY === 'true';
const production = process.env.VERCEL_ENV === 'production' ||
  (netlify && process.env.CONTEXT === 'production');
const preview = process.env.VERCEL_ENV === 'preview' ||
  (netlify && process.env.CONTEXT !== 'production') ||
  process.env.NETLIFY_PREVIEW_SERVER === 'true';
if (preview && !staging) {
  throw new Error('A hosted preview requires the isolated Melromin Firebase staging project.');
}
if (staging) {
  if (production) {
    throw new Error('A production build cannot use the Melromin staging Firebase project.');
  }
  const config = [
    process.env.NEXT_PUBLIC_MELROMIN_STAGING_API_KEY,
    process.env.NEXT_PUBLIC_MELROMIN_STAGING_APP_ID,
  ];
  if (config.some(value => !value?.trim()) ||
      !['melromincheck.firebasestorage.app','melromincheck.appspot.com'].includes(
        process.env.NEXT_PUBLIC_MELROMIN_STAGING_BUCKET
      )) {
    throw new Error('Incomplete or invalid Melromin staging Firebase web configuration.');
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
    devIndicators: false,
    images: {
        remotePatterns: [{ protocol: 'https', hostname: 'firebasestorage.googleapis.com' }],
      },
};

export default nextConfig;
