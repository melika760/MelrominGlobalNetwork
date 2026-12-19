import { Building2, FileCheck2, Inbox, LayoutDashboard, MessageSquare } from 'lucide-react';

const root = '/dashboard';

export const supplierRoutes = {
  overview: root,
  enquiries: root + '/Shipping',
  history: root + '/Shipping?view=history',
  messages: root + '/chat',
  contracts: root + '/contract',
  profile: root + '/profile',
};
export const operations = [
  { key: 'overview', name: 'Overview', href: supplierRoutes.overview, exact: true, icon: LayoutDashboard },
  { key: 'enquiries', name: 'Enquiries', href: supplierRoutes.enquiries, icon: Inbox },
  { key: 'messages', name: 'Messages', href: supplierRoutes.messages, icon: MessageSquare },
  { key: 'contracts', name: 'Contracts', href: supplierRoutes.contracts, icon: FileCheck2 },
];
export const accountLinks = [
  { key: 'profile', name: 'Company profile', href: supplierRoutes.profile, icon: Building2 },
];
export const supplierEnquiryHref = id => supplierRoutes.history + '&enquiryId=' + encodeURIComponent(id);
export const supplierChatHref = id => supplierRoutes.messages + '?chatroomId=' + encodeURIComponent(id);
export const supplierContractHref = id => supplierRoutes.contracts + '?contractId=' + encodeURIComponent(id);
