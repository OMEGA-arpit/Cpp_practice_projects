'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, LayoutDashboard, PlusCircle, User } from 'lucide-react';
import { formatLocalDate } from '@/lib/nutrition';

interface BottomNavProps {
  activeDate?: string;
}

export function BottomNav({ activeDate }: BottomNavProps) {
  const pathname = usePathname();
  const dateParam = activeDate || formatLocalDate();

  const items = [
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      isActive: pathname === '/dashboard',
    },
    {
      href: `/log-food?date=${dateParam}`,
      label: 'Log Food',
      icon: PlusCircle,
      isActive: pathname.startsWith('/log-food'),
    },
    {
      href: '/progress',
      label: 'Progress',
      icon: BarChart3,
      isActive: pathname.startsWith('/progress'),
    },
    {
      href: '/profile',
      label: 'Profile',
      icon: User,
      isActive: pathname.startsWith('/profile'),
    },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-30 bg-white/95 border-t border-neutral-200 pb-safe"
    >
      <div className="max-w-lg mx-auto h-16 px-2 grid grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={item.isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                item.isActive
                  ? 'text-emerald-700'
                  : 'text-neutral-500 hover:text-zinc-900'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={1.75} />
              <span className="text-[11px] font-medium tracking-tight">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
