import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { loginOwner } from '../services/portfolioApi';

interface OwnerLoginModalProps {
  onSuccess: () => void;
  onClose: () => void;
}

export const OwnerLoginModal: React.FC<OwnerLoginModalProps> = ({ onSuccess, onClose }) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await loginOwner(passcode);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Invalid passcode.');
      return;
    }
    onSuccess();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-castle-void/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Owner Edit Mode Login"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-castle-bg border border-gold/40 p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-gold" />
            <h2 className="font-display text-lg font-semibold text-starlight">
              Owner Edit Mode
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login"
            className="p-1.5 text-starlight-muted hover:text-starlight rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-starlight-soft leading-relaxed">
          Enter your owner passcode to unlock In-World editing, Resume PDF upload, and Tree of Knowledge milestones.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Owner passcode (dev: alderwood-pang)"
            aria-label="Owner passcode"
            autoFocus
            className="w-full px-3 py-2 text-sm rounded-md bg-castle-void border border-castle-border/30 text-starlight focus:outline-none focus:border-gold"
          />

          {error && <p className="text-xs text-rose">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Verifying…' : 'Unlock Owner Mode'}
          </button>
        </form>
      </div>
    </div>
  );
};
