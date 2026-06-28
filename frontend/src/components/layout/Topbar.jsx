import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useSocket } from "../../context/SocketContext";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

export default function Topbar({ title }) {
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lastAlert } = useSocket();
  const navigate = useNavigate();
  const [seenAlertId, setSeenAlertId] = useState(null);

  useEffect(() => {
    if (lastAlert && lastAlert._id !== seenAlertId) {
      setSeenAlertId(lastAlert._id);
      toast.warn(`${lastAlert.alertType}: ${lastAlert.message}`, {
        position: "top-right",
      });
    }
  }, [lastAlert, seenAlertId]);

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-slate-200 bg-white dark:bg-ink-soft dark:border-ink-line">
      <h1 className="text-base font-semibold text-ink dark:text-white">{title}</h1>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          className="w-8 h-8 flex items-center justify-center rounded-sm border border-slate-200 dark:border-ink-line text-slate-500 hover:text-trace-spo2"
        >
          {theme === "dark" ? "☾" : "☀"}
        </button>
        <button
          onClick={async () => {
            await logout();
            navigate("/login");
          }}
          className="text-sm font-medium text-slate-500 hover:text-rose-600"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
