'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MemberSidebar from '@/frontend/components/members/MemberSidebar';
import MemberHeader from '@/frontend/components/members/MemberHeader';
import LoadingSpinner from '@/frontend/components/common/LoadingSpinner';
import { MemberCompanyProvider } from '@/frontend/components/company/MemberCompanyContext';

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    let redirecting = false;
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (!data.user || (data.user.role !== 'MEMBER' && data.user.role !== 'ADMIN')) {
        router.push('/auth?redirect=/member');
      } else if (data.user.mustChangePassword) {
        // Still on a temporary password: keep the portal hidden until it is changed.
        redirecting = true;
        router.replace('/auth/change-password');
      } else {
        setUser(data.user);
      }
    } catch {
      router.push('/auth?redirect=/member');
    } finally {
      if (!redirecting) setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <LoadingSpinner size="lg" label="Verifying member authorization..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      <MemberHeader
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />

      <MemberSidebar
        user={user}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <main className="flex-1 min-w-0 p-4 sm:p-8 overflow-y-auto">
        <MemberCompanyProvider companyId={user?.companyId}>{children}</MemberCompanyProvider>
      </main>
    </div>
  );
}
