import React, { useState, type ReactNode } from 'react';
import {
  PawPrint,
  SquaresFour,
  Handshake,
  ClipboardText,
  Dog,
  FirstAid,
  House,
  Users,
  SignOut,
  List,
  X,
  type Icon
} from '@phosphor-icons/react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { SidebarNav, type NavSection } from '@/components/sidebar-nav';
import ThemeToggle from './ThemeToggle';
import PageTransition from './PageTransition';
import type { Role } from '@/types';

type LinkDef = [string, string, Icon, Role[]];

/* ─── Link data ─── */
const links: LinkDef[] = [
  ['Overview', '/', SquaresFour, ['ADMIN']],
  ['Rescue reports', '/reports', ClipboardText, ['USER', 'ADMIN', 'VOLUNTEER']],
  ['Pet adoption', '/pets', Dog, ['USER', 'ADMIN', 'VOLUNTEER']],
  ['My operations', '/operations', Handshake, ['VOLUNTEER', 'ADMIN']],
  ['Adoption requests', '/applications', Users, ['USER', 'ADMIN']],
  ['Shelter network', '/shelters', House, ['ADMIN', 'VOLUNTEER']],
  ['Medical records', '/medical', FirstAid, ['ADMIN', 'VOLUNTEER']],
  ['User accounts', '/users', Users, ['ADMIN']]
];

/* ─── Build sections from flat links, filtered by role ─── */
function buildSections(role?: Role): NavSection[] {
  if (!role) return [];
  const allowed = links.filter(([, , , roles]) => roles.includes(role));

  // Split into logical groups
  const mainItems: NavSection['items'] = [];
  const manageItems: NavSection['items'] = [];

  allowed.forEach(([label, path, icon]) => {
    const item = { label, value: path, icon };
    if (['/shelters', '/medical', '/users'].includes(path)) {
      manageItems.push(item);
    } else {
      mainItems.push(item);
    }
  });

  const sections: NavSection[] = [];
  if (mainItems.length > 0) {
    sections.push({ label: 'Menu', items: mainItems });
  }
  if (manageItems.length > 0) {
    sections.push({ label: 'Management', items: manageItems });
  }
  return sections;
}

/* ─── Role badge color map ─── */
const roleVariants: Record<Role, 'purple' | 'info' | 'success'> = {
  ADMIN: 'purple',
  VOLUNTEER: 'info',
  USER: 'success'
};

interface LayoutProps {
  children: ReactNode;
  page: string;
  onNavigate: (path: string) => void;
}

export default function Layout({ children, page, onNavigate }: LayoutProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const sections = buildSections(user?.role);

  function handleNavigate(path: string) {
    onNavigate(path);
    setOpen(false);
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground antialiased">
      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 w-64 bg-card border-r z-30 flex flex-col p-4 transition-transform duration-200 md:translate-x-0 ${
          open ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 py-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md">
            <PawPrint className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-lg tracking-[-0.02em] leading-none" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Paw<span className="text-primary">Rescue</span>
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground mt-0.5">
              Community Hub
            </span>
          </div>
        </div>

        {/* SidebarNav component */}
        <SidebarNav
          sections={sections}
          value={page}
          onNavigate={handleNavigate}
          defaultOpen={['Menu', 'Management']}
        />

        {/* Sidebar Footer (User Profile) */}
        <div className="mt-auto flex flex-col gap-3 pt-3">
          <Separator />

          {/* User Profile */}
          <div className="flex items-center gap-3 px-1">
            <Avatar className="h-9 w-9 border">
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                {user?.name?.[0]?.toUpperCase() || 'P'}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-bold truncate text-foreground">
                {user?.name}
              </span>
              <Badge variant={user?.role ? roleVariants[user.role] : 'secondary'} className="w-fit text-[9px] px-1.5 py-0 h-4 mt-0.5">
                {user?.role?.toLowerCase()}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              title="Sign out"
              onClick={logout}
            >
              <SignOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-20 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-10 h-16 bg-background/80 backdrop-blur-md border-b flex items-center justify-between px-4 md:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-9 w-9"
              onClick={() => setOpen(!open)}
            >
              {open ? <X className="h-5 w-5" /> : <List className="h-5 w-5" />}
            </Button>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Workspace</span>
              <span>/</span>
              <span className="font-semibold text-foreground">
                {links.find((x) => x[1] === page)?.[0] || 'Home'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <ThemeToggle />

            {/* Authenticated User Status */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-muted/50 rounded-full border text-xs">
              <span className="text-muted-foreground">Logged in as:</span>
              <span className="font-semibold text-foreground">{user?.name}</span>
              <Badge variant={user?.role ? roleVariants[user.role] : 'secondary'} className="text-[10px] px-2 py-0 h-4">
                {user?.role}
              </Badge>
            </div>
          </div>
        </header>

        {/* Page Content with GSAP Smooth Transition */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          <PageTransition pageKey={page}>
            {children}
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
