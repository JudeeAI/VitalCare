import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-paper text-center px-6">
      <p className="font-mono text-sm text-slate-400">404</p>
      <h1 className="text-xl font-semibold text-ink mt-1">Page not found</h1>
      <p className="text-sm text-slate-500 mt-1">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-4 text-sm font-medium text-trace-spo2 hover:underline">
        Back to dashboard
      </Link>
    </div>
  );
}
