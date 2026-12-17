import PublicSite from '@/app/_components/marketing/PublicSite';

// Refresh the server-rendered copyright year without a new deployment.
export const revalidate = 3600;

export const metadata = {
  title: 'About | Melromin Global Network',
  description: 'Meet Melromin, the London-based freight marketplace for shippers and forwarders.',
  alternates: { canonical: 'https://melromin.co.uk/About' },
};

export default function About() {
  return <PublicSite page="about"/>;
}
