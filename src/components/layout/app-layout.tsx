'use client';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
} from '@/components/ui/sidebar';
import {
  Home,
  Settings,
  User,
  Archive,
  LogOut,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '../ui/button';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useUser, useAuth } from '@/firebase/provider';
import { signOutUser } from '@/firebase/auth';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const { user } = useUser();
  const auth = useAuth();

  useEffect(() => {
    // This effect runs on the client, where localStorage is available.
    try {
      const savedSettings = localStorage.getItem('companySettings');
      if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        setLogoUrl(settings.logoPreview || null);
      }
    } catch (error) {
      console.error("Failed to parse settings from localStorage", error);
    }
  }, []); // Empty dependency array ensures this runs once on mount

  const handleSignOut = async () => {
    if (auth) {
      await signOutUser(auth);
      router.push('/login');
    }
  };

  const navItems = [
    { href: '/', icon: <Home />, label: 'Dashboard' },
    { href: '/archive', icon: <Archive />, label: 'Archive' },
    { href: '/settings', icon: <Settings />, label: 'Settings' },
  ];

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-6 pb-4 pt-8">
          {logoUrl ? (
             <div className="relative h-24 w-48">
                <Image
                    src={logoUrl}
                    alt="Company Logo"
                    fill
                    className="object-contain"
                />
            </div>
          ) : (
            <Logo />
          )}
        </SidebarHeader>
        <SidebarContent className="pt-8">
          <div className="px-2">
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <Link href={item.href}>
                    <SidebarMenuButton
                      isActive={
                        item.href === '/'
                          ? pathname === '/'
                          : pathname.startsWith(item.href)
                      }
                      icon={item.icon}
                    >
                      {item.label}
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </div>
        </SidebarContent>
        <SidebarFooter>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex h-auto w-full items-center justify-start gap-3 rounded-md p-2 text-left hover:bg-sidebar-accent">
                <Avatar className="h-9 w-9">
                  <AvatarImage
                    src={user?.photoURL || "https://picsum.photos/seed/user/100/100"}
                    alt="User"
                  />
                  <AvatarFallback>
                    <User />
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col text-sm truncate">
                  <span className="font-semibold text-sidebar-foreground">
                    {user?.displayName || 'Admin User'}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {user?.email || 'admin@edifice.com'}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 mb-2" side="top" align="start">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <main className="min-h-screen p-4 sm:p-6 lg:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
