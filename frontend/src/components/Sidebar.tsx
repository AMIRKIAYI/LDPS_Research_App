import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { can, type Permission } from '../auth/permissions';

interface NavItem {
  to: string;
  label: string;
  perm: Permission;
  showForCondition?: 'LDPS' | 'ROUTINE';
}

const ALL_ITEMS: NavItem[] = [
  { to: '/dashboard',                      label: 'Dashboard',          perm: 'VIEW_DASHBOARD' },
  { to: '/schools',                        label: 'Schools',            perm: 'VIEW_SCHOOLS' },
  { to: '/instruments/attendance',         label: 'A · Attendance',     perm: 'FILL_ATTENDANCE' },
  { to: '/instruments/attendance/verify',  label: 'Verify attendance',  perm: 'VERIFY_ATTENDANCE' },
  { to: '/instruments/assessment',         label: 'B · Assessment',     perm: 'FILL_ASSESSMENT' },
  { to: '/instruments/assessment/verify',  label: 'Verify assessment',  perm: 'VERIFY_ASSESSMENT' },
  { to: '/instruments/fidelity',           label: 'C · Fidelity',       perm: 'FILL_FIDELITY', showForCondition: 'LDPS' },
  { to: '/instruments/questionnaire',      label: 'D · Questionnaire',  perm: 'FILL_QUESTIONNAIRE' },
  { to: '/instruments/interview',          label: 'E · Interview',      perm: 'FILL_INTERVIEW' },
  { to: '/instruments/routine',            label: 'F · Routine',        perm: 'FILL_ROUTINE_PRACTICE', showForCondition: 'ROUTINE' },
  { to: '/reports',                        label: 'Reports',            perm: 'VIEW_REPORTS' },
  { to: '/admin/learners', label: 'Learners (admin)', perm: 'MANAGE_LEARNERS' },
];

export default function Sidebar({
  open, onClose,
}: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();

  const visibleItems = ALL_ITEMS.filter(item => {
    if (!can(user, item.perm)) return false;
    if (item.showForCondition && user?.role === 'HEADTEACHER') {
      return user.schoolCondition === item.showForCondition;
    }
    return true;
  });

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Green sidebar, sticky to viewport */}
      <aside
        className={`
          fixed md:sticky top-14 md:top-14 left-0 z-50
          w-64 md:w-60 shrink-0
          h-[calc(100vh-3.5rem)] md:h-[calc(100vh-3.5rem)]
          bg-brand-600 border-r border-brand-700
          transform transition-transform duration-200 md:transform-none
          flex flex-col
          ${open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Role + condition badge */}
        <div className="px-3 py-3 border-b border-white/15 shrink-0">
          <div className="text-[10px] font-semibold text-white/70 uppercase tracking-wider">
            {user?.role}
          </div>
          {user?.schoolCondition && (
            <div className={`mt-1 inline-block px-2 py-0.5 rounded text-xs font-semibold ${
              user.schoolCondition === 'LDPS'
                ? 'bg-white text-brand-700'
                : 'bg-white/20 text-white'
            }`}>
              {user.schoolCondition}
            </div>
          )}
        </div>

        {/* Scrollable nav (only scrolls internally if taller than viewport) */}
        <nav className="flex-1 overflow-y-auto p-3 flex flex-col gap-1 text-sm">
          {visibleItems.map(it => (
            <NavLink
              key={it.to}
              to={it.to}
              onClick={onClose}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded transition flex items-center ${
                  isActive
                    ? 'bg-white text-brand-700 font-semibold shadow-sm'
                    : 'text-white/85 hover:bg-brand-700 hover:text-white'
                }`
              }
            >{it.label}</NavLink>
          ))}
        </nav>

        {/* Footer — optional small tag */}
        <div className="px-3 py-2 border-t border-white/15 shrink-0">
          <div className="text-[10px] text-white/60">
            Garissa Township · 2026
          </div>
        </div>
      </aside>
    </>
  );
}