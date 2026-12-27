import React, { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import VoiceAssistant from './components/VoiceAssistant';
import { ProtectedRoute } from './components/UI';

import LandingPage from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import ProfileSetupPage from './pages/ProfileSetupPage';
import WelcomeNeedsPage from './pages/WelcomeNeedsPage';
import MarketplacePage from './pages/MarketplacePage';
import CartPage from './pages/CartPage';
import EquipmentPage from './pages/EquipmentPage';
import MySalesPage from './pages/MySalesPage';
import MyEquipmentPage from './pages/MyEquipmentPage';
import CommunityGardenPage from './pages/CommunityGardenPage';
import SeedExchangePage from './pages/SeedExchangePage';
import DiseaseDetectionPage from './pages/DiseaseDetectionPage';
import WeatherPage from './pages/WeatherPage';
import MarketPricesPage from './pages/MarketPricesPage';
import CropCalendarPage from './pages/CropCalendarPage';
import SoilHealthPage from './pages/SoilHealthPage';
import { ForumPage, SchemesPage } from './pages/ForumAndSchemesPages';
import { AboutFaqPage, LegalPage } from './pages/InfoPages';
import DashboardPage from './pages/dashboard/DashboardPage';

export default function App() {
  const [voiceOpen, setVoiceOpen] = useState(false);

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <div className="flex min-h-screen flex-col bg-cream">
              <Navbar onOpenVoice={() => setVoiceOpen(true)} />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/profile-setup"
                    element={
                      <ProtectedRoute>
                        <ProfileSetupPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/welcome"
                    element={
                      <ProtectedRoute>
                        <WelcomeNeedsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/marketplace" element={<MarketplacePage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/equipment" element={<EquipmentPage />} />
                  <Route
                    path="/my-sales"
                    element={
                      <ProtectedRoute>
                        <MySalesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-equipment"
                    element={
                      <ProtectedRoute>
                        <MyEquipmentPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/community-garden" element={<CommunityGardenPage />} />
                  <Route path="/seed-exchange" element={<SeedExchangePage />} />
                  <Route path="/disease-detection" element={<DiseaseDetectionPage />} />
                  <Route path="/weather" element={<WeatherPage />} />
                  <Route path="/market-prices" element={<MarketPricesPage />} />
                  <Route path="/crop-calendar" element={<CropCalendarPage />} />
                  <Route path="/soil-health" element={<SoilHealthPage />} />
                  <Route path="/forum" element={<ForumPage />} />
                  <Route path="/schemes" element={<SchemesPage />} />
                  <Route path="/about" element={<AboutFaqPage />} />
                  <Route path="/terms" element={<LegalPage mode="terms" />} />
                  <Route path="/privacy" element={<LegalPage mode="privacy" />} />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<LandingPage />} />
                </Routes>
              </main>
              <Footer />
              <VoiceAssistant open={voiceOpen} onClose={() => setVoiceOpen(false)} />
            </div>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
