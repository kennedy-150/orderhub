import { Outlet, ScrollRestoration } from 'react-router';
import { CartSheet } from './CartSheet';
import { Footer } from './Footer';
import { Header } from './Header';

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <CartSheet />
      <ScrollRestoration />
    </div>
  );
}
