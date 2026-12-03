import React from 'react';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { ComparePricesPage } from './pages/ComparePricesPage.tsx';
import { CropDetailPage } from './pages/CropDetailPage.tsx';
import { CropsPage } from './pages/CropsPage.tsx';
import { FarmerDashboardPage } from './pages/FarmerDashboardPage.tsx';
import { FavouritesPage } from './pages/FavouritesPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { MarketsPage } from './pages/MarketsPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';

const MainRouter: React.FC = () => {
  const { view } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#2A211B]">
      <Navbar />
      <main className="flex-1">
        {view === 'home' && <HomePage />}
        {view === 'crops' && <CropsPage />}
        {view === 'crop-detail' && <CropDetailPage />}
        {view === 'compare' && <ComparePricesPage />}
        {view === 'markets' && <MarketsPage />}
        {view === 'favourites' && <FavouritesPage />}
        {view === 'farmer-dashboard' && <FarmerDashboardPage />}
        {view === 'admin-dashboard' && <AdminDashboardPage />}
        {view === 'login' && <LoginPage />}
        {view === 'register' && <RegisterPage />}
      </main>
      <Footer />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
}
