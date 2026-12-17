import PublicSite from '@/app/_components/marketing/PublicSite';

// Refresh the server-rendered copyright year without a new deployment.
export const revalidate = 3600;

export const metadata = {
  title: 'Services | Melromin Global Network',
  description: 'Explore how shippers and freight forwarders use Melromin for air, sea, rail and overland freight.',
  alternates: { canonical: 'https://melromin.co.uk/Services' },
};

export default function Services() {
  return <PublicSite page="services"/>;
}
