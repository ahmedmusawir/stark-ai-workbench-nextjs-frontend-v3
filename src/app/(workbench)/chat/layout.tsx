import { protectPage } from '@/utils/supabase/actions';
import { AppRole } from '@/utils/app-role';
import { WorkbenchProvider } from '@/components/workbench/WorkbenchProvider';
export const metadata = { title: 'Projects · Stark Workbench V3' };
export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  const user = await protectPage([AppRole.MEMBER, AppRole.ADMIN, AppRole.SUPERADMIN]);
  return <WorkbenchProvider key={user.id} userId={user.id} mode="live">{children}</WorkbenchProvider>;
}
