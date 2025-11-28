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
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '../ui/button';
import { useState, useEffect } from 'react';
import Image from 'next/image';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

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
          <div className="flex items-center gap-3 rounded-md p-2 hover:bg-sidebar-accent">
            <Avatar className="h-9 w-9">
              <AvatarImage
                src="https://picsum.photos/seed/user/100/100"
                alt="User"
              />
              <AvatarFallback>
                <User />
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col text-sm">
              <span className="font-semibold text-sidebar-foreground">
                Admin User
              </span>
              <span className="text-muted-foreground">admin@edifice.com</span>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <main className="min-h-screen p-4 sm:p-6 lg:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
