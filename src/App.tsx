import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import Landing from '@/pages/Landing';
import AuthForm from '@/pages/AuthForm';
import Onboarding from '@/pages/Onboarding';
import WorldView from '@/pages/WorldView';
import ProductPage from '@/pages/ProductPage';
import SellerDashboard from '@/pages/SellerDashboard';
import OwnerDashboard from '@/pages/OwnerDashboard';
import Sellers from '@/pages/Sellers';
import SellerProfile from '@/pages/SellerProfile';
import Safety from '@/pages/Safety';
import Privacy from '@/pages/Privacy';
import Terms from '@/pages/Terms';
import Account from '@/pages/Account';
import NotFound from '@/pages/NotFound';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/signup" element={<AuthForm mode="signup" />} />
          <Route path="/signin" element={<AuthForm mode="signin" />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/enter" element={<Onboarding />} />
          <Route path="/world/:worldId" element={<WorldView />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/seller/:sellerId" element={<SellerProfile />} />
          <Route path="/seller" element={<SellerDashboard />} />
          <Route path="/sellers" element={<Sellers />} />
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/safety" element={<Safety />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
