import { createContext, useContext, useEffect, useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { api } from './lib/api';
import type { User } from './lib/types';
import Layout from './components/Layout';
import InstallBanner from './components/InstallBanner';
import Feed from './pages/Feed';
import Catalog from './pages/Catalog';
import CarPage from './pages/CarPage';
import Garage from './pages/Garage';
import PostEdit from './pages/PostEdit';
import Post from './pages/Post';
import Profile from './pages/Profile';
import Analytics from './pages/Analytics';
import Dealer from './pages/Dealer';
import Login from './pages/Login';

type AuthCtx = { user: User | null; setUser: (u: User | null) => void; ready: boolean };
const Ctx = createContext<AuthCtx>({ user: null, setUser: () => {}, ready: false });
export const useAuth = () => useContext(Ctx);

function Inner() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.me().then((u: any) => setUser(u)).catch(() => setUser(null)).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const h = () => navigate('/login');
    window.addEventListener('need-auth', h);
    return () => window.removeEventListener('need-auth', h);
  }, [navigate]);

  return (
    <Ctx.Provider value={{ user, setUser, ready }}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Feed />} />
          <Route path="/cars" element={<Catalog />} />
          <Route path="/cars/:id" element={<CarPage />} />
          <Route path="/garage" element={<Garage />} />
          <Route path="/garage/car/:carId/new" element={<PostEdit />} />
          <Route path="/garage/promo/new" element={<PostEdit />} />
          <Route path="/garage/draft/:postId" element={<PostEdit />} />
          <Route path="/posts/:id" element={<Post />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/dealer" element={<Dealer />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<div className="p-8 text-center text-slate-400">Страница не найдена</div>} />
        </Route>
      </Routes>
      <InstallBanner />
    </Ctx.Provider>
  );
}

export default function App() {
  return <Inner />;
}
