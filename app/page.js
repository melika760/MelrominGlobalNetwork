import PublicSite from './_components/marketing/PublicSite';

// Refresh the server-rendered copyright year without a new deployment.
export const revalidate = 3600;

export const metadata = {
  title: 'Melromin Global Network | International Freight Marketplace',
  description: 'Send freight enquiries to forwarders for air, ocean and road shipments with Melromin Global Network.',
  alternates: { canonical: 'https://melromin.co.uk/' },
};

export default function Home() {
  return <PublicSite/>;
}
