'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

type ProjectNavProps = {
  projectId: string;
};

export function ProjectNav({ projectId }: ProjectNavProps) {
  const pathname = usePathname();
  const basePath = `/projects/${projectId}`;

  const navItems = [
    { href: basePath, label: 'Contract' },
    { href: `${basePath}/claims`, label: 'Claims' },
    { href: `${basePath}/variations`, label: 'Variations' },
    { href: `${basePath}/schedule`, label: 'Schedule' },
    { href: `${basePath}/requests`, label: 'Requests' },
  ];

  return (
    <nav className="border-b">
      <ul className="-mb-px flex items-center gap-4 text-sm font-medium">
        {navItems.map((item) => {
          // Special case for the base path
          const isActive =
            item.href === basePath
              ? pathname === basePath
              : pathname.startsWith(item.href);
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 px-1 py-3',
                  isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:border-gray-300 hover:text-gray-700'
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
