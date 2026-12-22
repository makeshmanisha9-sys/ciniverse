import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import ToastContainer from '../common/ToastContainer';
import CinematicBackground from '../common/CinematicBackground';

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const isHeroPage = pathname === '/' || /^\/movies\/[^/]+$/.test(pathname);

  return (
    <div className="relative min-h-screen flex flex-col text-white">
      <CinematicBackground />
      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar />
        <main className={`flex-1 ${isHeroPage ? '' : 'pt-[72px]'}`}>{children}</main>
        <Footer />
      </div>
      <ToastContainer />
    </div>
  );
}
