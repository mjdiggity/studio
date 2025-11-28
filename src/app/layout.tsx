'use client';

import './globals.css';
import { AppLayout } from '@/components/layout/app-layout';
import { Toaster } from '@/components/ui/toaster';
import { usePathname } from 'next/navigation';
import { FirebaseClientProvider } from '@/firebase/client-provider';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isPrintRoute = pathname.includes('/print/');
  const isAuthRoute = pathname === '/login' || pathname === '/signup';
  const showAppLayout = !isPrintRoute && !isAuthRoute;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
         <FirebaseClientProvider>
            {isPrintRoute ? (
              children
            ) : showAppLayout ? (
              <AppLayout>{children}</AppLayout>
            ) : (
              children
            )}
            <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
