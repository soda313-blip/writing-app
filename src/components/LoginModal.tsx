import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { UserAccount } from '../types.ts';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (account: UserAccount) => void;
}

export function LoginModal({ open, onClose, onSuccess }: LoginModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function submitEmail(targetName: string, targetEmail: string) {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: targetName, email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not sign in. Please check your email.');
        return;
      }
      onSuccess({
        email: data.email,
        name: data.name,
        isTeacher: Boolean(data.isTeacher),
      });
      onClose();
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitEmail(name, email);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B211A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-md bg-[#F7F2EB] border border-[#D8CCBD] rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="login-modal-title" className="text-xl font-bold text-[#2B211A]">
              Sign in to Write on!
            </h2>
            <p className="text-sm text-[#5C4D42] mt-1">
              Use your Google email to save your drafts to My Records.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-2 text-[#7A6A5E] hover:text-[#2B211A] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-name" className="block text-sm font-medium text-[#3D3027] mb-1">
              Display nickname
            </label>
            <input
              id="login-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., SunnyWriter"
              maxLength={60}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-lg focus:outline-none focus:border-[#1D5B79] focus:ring-2 focus:ring-[#1D5B79]/15"
            />
          </div>

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#3D3027] mb-1">
              Google email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              maxLength={120}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] text-[#2B211A] border border-[#CBBBA8] rounded-lg focus:outline-none focus:border-[#1D5B79] focus:ring-2 focus:ring-[#1D5B79]/15"
            />
          </div>

          {error && (
            <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#FAF6F0] bg-[#1D5B79] hover:bg-[#16475F] disabled:opacity-60 rounded-lg transition-colors"
          >
            {loading ? 'Signing in...' : 'Continue with Google Email'}
          </button>
        </form>

        <div className="pt-3 border-t border-[#E2D6C8] space-y-2">
          <p className="text-xs text-[#6B5B4E]">
            Quick student demo login (sees only their own My Records):
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => submitEmail('Student A', 'student.a@writeon.edu')}
            className="w-full min-h-[40px] px-3 py-2 text-xs font-medium text-[#3D3027] bg-[#E8DDD0] hover:bg-[#DDD0BF] rounded-lg transition-colors"
          >
            Sign in as Student A (student.a@writeon.edu)
          </button>
        </div>
      </div>
    </div>
  );
}
