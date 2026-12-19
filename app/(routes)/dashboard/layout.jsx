'use client';

import { signOut } from 'firebase/auth';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/config/firebaseConfig';
import WorkspaceShell from '@/app/_components/workspace/WorkspaceShell';
import withAuth from '@/app/_utils/withAuth';
import withRole from '@/app/_utils/withRole';
import { accountLinks, operations } from './_components/workspaceRoutes';

const mobileItems = ['overview', 'enquiries', 'messages', 'contracts'];

function SupplierLayout({ children }) {
  const [user] = useAuthState(auth);
  return <WorkspaceShell label="Supplier" userLabel={user?.email} sections={operations} accountLinks={accountLinks}
    mobileItems={mobileItems} onSignOut={() => signOut(auth)}>
    {children}
  </WorkspaceShell>;
}

export default withAuth(withRole('Supplier')(SupplierLayout));
