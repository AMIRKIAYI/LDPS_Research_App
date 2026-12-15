import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Navbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="h-14 bg-brand-700 text-white flex items-center justify-between px-3 md:px-6 shadow-md sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="md:hidden p-2 -ml-2 rounded hover:bg-brand-700 transition"
          aria-label="Toggle menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center font-bold text-sm">
            L
          </div>
          <div className="font-semibold tracking-wide text-sm md:text-base">
            LDPS Research
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4 text-sm">
        <span className="hidden sm:inline opacity-90">
          {user?.name} <span className="opacity-70">({user?.role})</span>
        </span>
        <button
          onClick={() => { logout(); nav('/login'); }}
          className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 transition text-xs md:text-sm font-medium"
        >Logout</button>
      </div>
    </header>
  );
}