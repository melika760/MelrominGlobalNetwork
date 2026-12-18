import { Building2, FileCheck2, Inbox, LayoutDashboard, MessageSquare, Mail } from 'lucide-react';

import { companyUpdateHref, companyUpdateLabel } from '@/app/_utils/companyUpdateRequest';

const root = '/Forwarderdashboard';

export const forwarderRoutes = {
  overview:root,
  enquiries:root + '/qoutes', // Keep the existing URL.
  messages:root + '/chat',
  contracts:root + '/contract',
  profile:root + '/profile',
};

export const operations = [
  {key:'overview', name:'Overview', href:forwarderRoutes.overview, exact:true, icon:LayoutDashboard},
  {key:'enquiries', name:'Enquiries', href:forwarderRoutes.enquiries, icon:Inbox},
  {key:'messages', name:'Messages', href:forwarderRoutes.messages, icon:MessageSquare},
  {key:'contracts', name:'Contracts', href:forwarderRoutes.contracts, icon:FileCheck2},
];
export const accountLinks = [
  {key:'profile', name:'Company profile', href:forwarderRoutes.profile, icon:Building2},
  {key:'request-company-update', name:companyUpdateLabel, href:companyUpdateHref, icon:Mail, exact:true},
];

export const forwarderEnquiryHref = id => forwarderRoutes.enquiries + '?enquiryId=' + encodeURIComponent(id);
export const forwarderContractHref = id => forwarderRoutes.contracts + '?contractId=' + encodeURIComponent(id);
