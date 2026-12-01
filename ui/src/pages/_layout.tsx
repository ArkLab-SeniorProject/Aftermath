import { Suspense } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider';
import { useAuth } from '../auth/useAuth';
import { Loading } from '../components/molecules/loading/Loading';
import { AppLayout } from '../components/organisms/app-layout';

const NO_NAV_ROUTES = [
  '/',
  '/login',
  '/create-account',
  '/forgot-password',
  '/recovery/quiz',
  '/recovery/stay-safe',
  '/preparedness/quiz',
];
const GUEST_ONLY_ROUTES = ['/', '/login', '/create-account', '/forgot-password'];

function isNoNavRoute(pathname: string) {
  if (NO_NAV_ROUTES.includes(pathname)) return true;
  if (pathname.startsWith('/reset-password/')) return true;
  return false;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <LayoutShell />
    </AuthProvider>
  );
}

function LayoutShell() {
  const { pathname } = useLocation();
  const { user, initializing } = useAuth();

  if (initializing) {
    return <Loading text='Checking authentication...' />;
  }

  const isGuestOnly =
    GUEST_ONLY_ROUTES.includes(pathname) || pathname.startsWith('/reset-password/');
  if (user && isGuestOnly) {
    return <Navigate to='/resource-hub' replace />;
  }

  const showNav = !isNoNavRoute(pathname);

  if (isNoNavRoute(pathname)) {
    return (
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    );
  }

  return (
    <AppLayout showNav={showNav}>
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    </AppLayout>
  );
}
