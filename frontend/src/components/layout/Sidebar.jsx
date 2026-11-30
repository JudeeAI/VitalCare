import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: GridIcon },
  { to: "/patients", label: "Patients", icon: UsersIcon },
  { to: "/vitals", label: "Vitals", icon: PulseIcon },
  { to: "/alerts", label: "Alerts", icon: BellIcon },
  { to: "/reports", label: "Reports", icon: DocIcon },
];

export default function Sidebar({ mobileOpen = false, onClose }) {
  const { user } = useAuth();

  const sidebarContent = (
    <div className="w-60 h-full flex flex-col bg-ink text-slate-300 shrink-0">
      <div className="h-16 flex items-center justify-between px-5 border-b border-ink-line">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-trace-pulse animate-pulse" />
          <span className="font-mono text-sm tracking-wide text-white">VitalCare</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="md:hidden text-slate-400 hover:text-white px-1.5 py-1 text-lg leading-none"
          >
            ✕
          </button>
        )}
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/dashboard"}
            onClick={() => onClose && onClose()}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-sm text-sm transition-colors ${
                isActive
                  ? "bg-ink-soft text-white border-l-2 border-trace-spo2 -ml-px"
                  : "hover:bg-ink-soft hover:text-white text-slate-400"
              }`
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-ink-line text-xs text-slate-500">
        <p className="text-slate-300 truncate">{user?.name}</p>
        <p className="uppercase tracking-wide font-mono text-[10px] text-slate-500 mt-0.5">
          {user?.role?.replace("_", " ")}
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}

function GridIcon(props) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
      <rect x="2.5" y="2.5" width="6" height="6" rx="1" />
      <rect x="11.5" y="2.5" width="6" height="6" rx="1" />
      <rect x="2.5" y="11.5" width="6" height="6" rx="1" />
      <rect x="11.5" y="11.5" width="6" height="6" rx="1" />
    </svg>
  );
}
function UsersIcon(props) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
      <circle cx="7" cy="6.5" r="2.5" />
      <path d="M2.5 17c0-2.8 2-4.5 4.5-4.5s4.5 1.7 4.5 4.5" />
      <circle cx="14.5" cy="7" r="2" />
      <path d="M12.5 12.7c2-.2 4 1.2 4.8 3.8" />
    </svg>
  );
}
function PulseIcon(props) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
      <path d="M2 10h3l1.5-4 3 8 1.5-4H18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function BellIcon(props) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
      <path
        d="M5 8a5 5 0 0110 0c0 3 1 4.5 1 4.5H4S5 11 5 8z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8 15a2 2 0 004 0" strokeLinecap="round" />
    </svg>
  );
}
function DocIcon(props) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
      <path d="M5 2.5h7l3 3V17a.5.5 0 01-.5.5h-9a.5.5 0 01-.5-.5v-14a.5.5 0 01.5-.5z" />
      <path d="M7.5 9h5M7.5 12h5" strokeLinecap="round" />
    </svg>
  );
}
