import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail, MapPin, X } from 'lucide-react';
import { ACADEMY_ROOMS, PortfolioProfile, RoomId, RoomRelic } from '../data/academyData';
import { soundEngine } from '../utils/soundEngine';

interface PortfolioMonographProps {
  profile: PortfolioProfile;
  onVisitRoom: (roomId: RoomId) => void;
  onClose: () => void;
}

type CategoryFilter = 'All' | RoomRelic['category'];

const FILTER_OPTIONS: CategoryFilter[] = [
  'All',
  'Growth',
  'Academics & Career',
  'Inventions',
  'Activities',
  'Personal',
  'Current Quests',
];

export const PortfolioMonograph: React.FC<PortfolioMonographProps> = ({
  profile,
  onVisitRoom,
  onClose,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [copied, setCopied] = useState(false);

  const entries = useMemo(() => {
    const list: Array<{ roomId: RoomId; roomName: string; wingLabel: string; relic: RoomRelic }> = [];
    for (const room of ACADEMY_ROOMS) {
      for (const relic of room.relics) {
        if (filter === 'All' || relic.category === filter) {
          list.push({
            roomId: room.id,
            roomName: room.shortName,
            wingLabel: room.wingLabel,
            relic,
          });
        }
      }
    }
    return list;
  }, [filter]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      soundEngine.playChime(659.25, 0.05);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-castle-void/88 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Complete Portfolio Monograph"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden rounded-lg bg-castle-bg border border-castle-border/25 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Editorial Monograph Header */}
        <div className="px-6 py-5 border-b border-castle-border/15 bg-castle-void/70 flex items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs text-starlight-muted">
              {profile.roleTitle} · {profile.location}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-starlight mt-1">
              {profile.ownerName}
            </h2>
            <p className="text-sm text-starlight-soft leading-relaxed mt-2">{profile.bio}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${profile.email}?subject=Inquiry%20via%20Kanlaya%20Academy`}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-starlight"
              >
                <Mail className="w-3.5 h-3.5" />
                Contact
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-starlight-soft bg-castle-surface hover:bg-castle-elevated border border-castle-border/25 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-gold" />
                    Email Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {profile.email}
                  </>
                )}
              </button>
              <span className="text-xs text-starlight-muted">{profile.availability}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close portfolio monograph"
            className="p-2 text-starlight-soft hover:text-starlight hover:bg-castle-surface rounded-md transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Functional Category Filter Tabs */}
        <div className="px-6 py-3 border-b border-castle-border/15 bg-castle-bg flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-1 p-1 rounded-md bg-castle-void border border-castle-border/15">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                  filter === opt
                    ? 'bg-castle-elevated text-starlight'
                    : 'text-starlight-muted hover:text-starlight'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono-tabular text-starlight-muted whitespace-nowrap shrink-0">
            {entries.length} entries
          </span>
        </div>

        {/* Entries List */}
        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-castle-border/15">
          {entries.map(({ roomId, roomName, relic }) => (
            <article key={relic.id} className="py-5 first:pt-1 last:pb-2 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3 space-y-1">
                <p className="text-xs font-mono-tabular text-starlight-muted">{relic.period}</p>
                <p className="text-xs text-starlight-muted">{relic.category}</p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onVisitRoom(roomId);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-gold hover:text-gold-bright transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Visit {roomName}
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>

              <div className="md:col-span-9">
                <h3 className="font-display text-lg font-semibold text-starlight">
                  {relic.subtitle}
                </h3>
                <p className="text-xs text-starlight-muted mt-0.5">
                  Housed in {roomName} · Artifact: {relic.title}
                </p>
                <p className="text-sm text-starlight-soft leading-relaxed mt-2.5">{relic.summary}</p>
                {relic.metrics && (
                  <p className="text-xs font-mono-tabular text-gold-bright mt-2">{relic.metrics}</p>
                )}
                <ul className="mt-3 space-y-1.5">
                  {relic.details.map((d, i) => (
                    <li key={i} className="text-xs text-starlight-soft leading-relaxed flex gap-2">
                      <span className="text-gold" aria-hidden="true">
                        —
                      </span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-starlight-muted mt-3">{relic.craftTags.join(' · ')}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
