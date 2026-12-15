import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const demoAccounts = [
  { email: 'researcher@ldps.ke', role: 'Researcher' },
  { email: 'head.gar-t-01@ldps.ke', role: 'Headteacher · LDPS school (GAR-T-01)' },
  { email: 'head.gar-t-02@ldps.ke', role: 'Headteacher · Routine school (GAR-T-02)' },
  { email: 'teacher1@ldps.ke', role: 'Teacher (GAR-T-01)' },
];

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      await login(email, password);
      nav('/dashboard');
    } catch {
      setErr('Invalid email or password');
    } finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 p-4 py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 md:p-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-lg shadow">
            L
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-brand-800 leading-tight">
              LDPS Research Platform
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Garissa Township Sub-County
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-300 rounded focus:ring-2 focus:ring-brand-400 focus:border-brand-500 outline-none transition" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-300 rounded focus:ring-2 focus:ring-brand-400 focus:border-brand-500 outline-none transition" />
          </div>
          {err && <div className="text-sm text-red-600 bg-red-50 border border-red-200 p-2 rounded">{err}</div>}
          <button disabled={busy}
            className="w-full py-2.5 rounded bg-brand-600 text-white font-medium hover:bg-brand-700 transition shadow-sm disabled:opacity-50">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <div className="text-xs text-slate-500 mb-2">
            Demo accounts (password: <code className="bg-slate-100 px-1 rounded">demo</code>)
          </div>
          <ul className="text-xs space-y-1.5">
            {demoAccounts.map(a => (
              <li key={a.email}>
                <button type="button" onClick={() => { setEmail(a.email); setPassword('demo'); }}
                  className="text-brand-600 hover:underline font-medium">{a.email}</button>
                <span className="text-slate-400 ml-2">— {a.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}