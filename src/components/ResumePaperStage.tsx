import React, { useEffect, useRef, useState } from 'react';
import { Download, Pencil, RotateCcw, Save, Sparkles, Upload } from 'lucide-react';
import { RESUME_MOCK_DATA, ResumeData } from '../data/resumeMockData';
import { PdfDocumentCanvas } from './PdfDocumentCanvas';

interface ResumePaperStageProps {
  resume?: ResumeData;
  isOwner?: boolean;
  onSaveResume?: (next: ResumeData) => Promise<void>;
  onUploadPdf?: (file: File) => Promise<string | null>;
  onEnterWorld: () => void;
  onReplayIntro: () => void;
}

const CornerFiligree: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 40 40"
    aria-hidden="true"
    className={`w-7 h-7 sm:w-8 sm:h-8 pointer-events-none ${className}`}
    fill="none"
  >
    <path
      d="M4 36V12C4 7.58 7.58 4 12 4H36"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M10 28V14C10 11.79 11.79 10 14 10H28"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path
      d="M13 7L14.3 10.7L18 12L14.3 13.3L13 17L11.7 13.3L8 12L11.7 10.7L13 7Z"
      fill="currentColor"
    />
  </svg>
);

export const ResumePaperStage: React.FC<ResumePaperStageProps> = ({
  resume = RESUME_MOCK_DATA,
  isOwner = false,
  onSaveResume,
  onUploadPdf,
  onEnterWorld,
  onReplayIntro,
}) => {
  const hasUploadedPdf = Boolean(
    resume.pdfUrl && !resume.pdfUrl.includes('Resume_Mock.pdf')
  );
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ResumeData>(resume);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(resume);
  }, [resume]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveResume) return;
    await onSaveResume({ ...draft, isMock: false });
    setEditing(false);
    setStatusMsg('Saved Resume changes.');
    window.setTimeout(() => setStatusMsg(null), 2500);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadPdf || !onSaveResume) return;
    setStatusMsg('Uploading PDF…');
    const url = await onUploadPdf(file);
    if (!url) {
      setStatusMsg('PDF upload failed.');
      return;
    }
    const updated: ResumeData = {
      ...draft,
      isMock: false,
      pdfUrl: url,
      pdfFileName: file.name,
    };
    setDraft(updated);
    await onSaveResume(updated);
    setStatusMsg(`Uploaded ${file.name}`);
    window.setTimeout(() => setStatusMsg(null), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-castle-void/58 backdrop-blur-[2px] flex flex-col items-center justify-center px-4 pt-16 pb-5 sm:px-8"
      role="dialog"
      aria-modal="true"
      aria-label="Modern Resume"
    >
      {/* Top-Left: Discreet Replay Letter button + Owner Edit Controls */}
      <div className="fixed top-4 left-4 sm:left-7 z-50 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onReplayIntro}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-starlight-soft bg-castle-bg/80 hover:bg-castle-surface border border-castle-border/30 rounded-full backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <RotateCcw className="w-3.5 h-3.5 text-gold" />
          Replay Letter
        </button>

        {isOwner && (
          <>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-bright rounded-full shadow-lg cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              {editing ? 'Cancel Edit' : 'Edit Resume'}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-starlight bg-cta-violet hover:bg-cta-violet-hover rounded-full shadow-lg border border-gold/50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload PDF
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handlePdfUpload}
              className="hidden"
            />
          </>
        )}
      </div>

      {/* Top-Right: Enchanted Pill Download Button */}
      <a
        href={resume.pdfUrl}
        download={resume.pdfFileName}
        className="fixed top-4 right-4 sm:right-7 z-50 inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-paper-ink bg-paper/92 hover:bg-paper rounded-full shadow-lg border border-gold/55 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <Download className="w-3.5 h-3.5 text-cta-violet" />
        Download PDF
      </a>

      {/* Center: Ornate Fantasy Magic Frame around Modern Paper Resume */}
      <div className="relative w-full max-w-[680px] rounded-xl bg-gradient-to-br from-frame-gold-deep via-frame-gold to-frame-gold-deep p-[3px] animate-enchanted-glow">
        <div
          aria-hidden="true"
          className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3.5 py-0.5 rounded-full bg-castle-surface border border-gold/75 shadow-lg text-gold-bright"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="font-harry text-[10px] tracking-[0.2em] uppercase text-starlight">
            Kanlaya Folio
          </span>
          <Sparkles className="w-3.5 h-3.5" />
        </div>

        <div className="relative rounded-[10px] bg-castle-surface/95 p-2 sm:p-2.5 border border-gold/45">
          <CornerFiligree className="absolute top-1.5 left-1.5 text-gold-bright z-10" />
          <CornerFiligree className="absolute top-1.5 right-1.5 text-gold-bright z-10 rotate-90" />
          <CornerFiligree className="absolute bottom-1.5 left-1.5 text-gold-bright z-10 -rotate-90" />
          <CornerFiligree className="absolute bottom-1.5 right-1.5 text-gold-bright z-10 rotate-180" />

          <div className="p-[2px] rounded-sm bg-gradient-to-b from-gold/70 via-frame-gold/50 to-gold/70">
            <article
              className={`relative bg-paper text-paper-ink w-full max-h-[68dvh] sm:max-h-[72dvh] overflow-y-auto rounded-[2px] shadow-inner ${
                !editing && hasUploadedPdf ? 'p-0' : 'p-6 sm:p-8 space-y-5'
              }`}
            >
              {statusMsg && (
                <p
                  className={`text-xs font-medium text-cta-violet bg-pill-surface/90 rounded px-3 py-1.5 shadow ${
                    !editing && hasUploadedPdf ? 'sticky top-2 mx-3 mt-2 z-10' : ''
                  }`}
                >
                  {statusMsg}
                </p>
              )}

              {editing ? (
                <form onSubmit={handleSave} className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-paper-ink">
                    Edit Resume Details (Owner Mode)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block text-xs">
                      <span className="font-semibold text-paper-muted">Full Name</span>
                      <input
                        type="text"
                        value={draft.fullName}
                        onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded border border-paper-line bg-paper text-paper-ink"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-semibold text-paper-muted">Title</span>
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded border border-paper-line bg-paper text-paper-ink"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-semibold text-paper-muted">Email</span>
                      <input
                        type="text"
                        value={draft.contact.email}
                        onChange={(e) =>
                          setDraft({ ...draft, contact: { ...draft.contact, email: e.target.value } })
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded border border-paper-line bg-paper text-paper-ink"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-semibold text-paper-muted">GitHub</span>
                      <input
                        type="text"
                        value={draft.contact.github}
                        onChange={(e) =>
                          setDraft({ ...draft, contact: { ...draft.contact, github: e.target.value } })
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded border border-paper-line bg-paper text-paper-ink"
                      />
                    </label>
                  </div>
                  <label className="block text-xs">
                    <span className="font-semibold text-paper-muted">Profile Summary</span>
                    <textarea
                      rows={3}
                      value={draft.summary}
                      onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded border border-paper-line bg-paper text-paper-ink"
                    />
                  </label>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-starlight bg-cta-violet hover:bg-cta-violet-hover rounded cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Resume
                    </button>
                  </div>
                </form>
              ) : hasUploadedPdf ? (
                <PdfDocumentCanvas
                  url={resume.pdfUrl}
                  title={resume.pdfFileName || 'Uploaded Resume PDF'}
                />
              ) : (
                <>
                  {resume.isMock && (
                    <p className="text-[11px] font-mono-tabular text-paper-muted bg-pill-surface/65 border border-paper-line rounded px-2.5 py-1.5">
                      {resume.mockNotice}
                    </p>
                  )}

                  <header className="border-b border-paper-line pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-paper-ink tracking-tight">
                        {resume.fullName}{' '}
                        <span className="text-lg font-normal text-paper-muted">
                          ({resume.nickname})
                        </span>
                      </h1>
                      <p className="text-sm font-medium text-cta-violet mt-0.5">{resume.title}</p>
                      <p className="text-xs text-paper-muted mt-1">{resume.interests.join(' · ')}</p>
                    </div>
                    <div className="text-xs text-paper-muted sm:text-right space-y-0.5 shrink-0">
                      <p>{resume.contact.location}</p>
                      <p>{resume.contact.email}</p>
                      <p>{resume.contact.github}</p>
                    </div>
                  </header>

                  <section className="space-y-1.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-paper-muted">
                      Profile
                    </h2>
                    <p className="text-sm text-paper-ink leading-relaxed">{resume.summary}</p>
                  </section>

                  <section className="space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-paper-muted">
                      Education
                    </h2>
                    {resume.education.map((edu) => (
                      <div key={edu.institution} className="space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-sm font-semibold text-paper-ink">{edu.institution}</h3>
                          <span className="text-xs font-mono-tabular text-paper-muted">
                            {edu.period}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-paper-ink/85">{edu.degree}</p>
                        <ul className="space-y-1 pt-0.5">
                          {edu.details.map((line, i) => (
                            <li key={i} className="text-xs text-paper-muted leading-relaxed">
                              • {line}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </section>

                  <section className="space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-paper-muted">
                      Experience
                    </h2>
                    {resume.experience.map((exp) => (
                      <div key={exp.organization} className="space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-sm font-semibold text-paper-ink">
                            {exp.role} · {exp.organization}
                          </h3>
                          <span className="text-xs font-mono-tabular text-paper-muted">
                            {exp.period}
                          </span>
                        </div>
                        <ul className="space-y-1">
                          {exp.highlights.map((line, i) => (
                            <li key={i} className="text-xs text-paper-muted leading-relaxed">
                              • {line}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </section>

                  <section className="space-y-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-paper-muted">
                      Projects
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {resume.projects.map((proj) => (
                        <div
                          key={proj.name}
                          className="p-3 rounded border border-paper-line bg-paper space-y-1"
                        >
                          <h3 className="text-xs font-bold text-paper-ink">{proj.name}</h3>
                          <p className="text-[11px] font-medium text-cta-violet">{proj.role}</p>
                          <p className="text-xs text-paper-muted leading-snug">{proj.summary}</p>
                          <p className="text-[11px] text-paper-muted/85 pt-0.5">
                            {proj.tags.join(' · ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-paper-line">
                    <div className="space-y-1.5">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-paper-muted">
                        Skills
                      </h2>
                      {resume.skills.map((grp) => (
                        <p key={grp.group} className="text-xs text-paper-ink leading-relaxed">
                          <strong className="font-semibold">{grp.group}:</strong>{' '}
                          {grp.items.join(', ')}
                        </p>
                      ))}
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-paper-muted">
                        Activities
                      </h2>
                      {resume.activities.map((act, i) => (
                        <p key={i} className="text-xs text-paper-muted leading-relaxed">
                          • {act}
                        </p>
                      ))}
                    </div>
                  </section>
                </>
              )}
            </article>
          </div>
        </div>
      </div>

      {/* Bottom-Center: Ornate English Fantasy CTA Button */}
      <button
        type="button"
        onClick={onEnterWorld}
        className="group relative mt-5 inline-flex items-center gap-2.5 px-8 py-3 rounded-full bg-gradient-to-r from-castle-elevated via-cta-violet to-amethyst hover:from-cta-violet hover:via-cta-violet-hover hover:to-amethyst-glow text-starlight font-harry text-sm sm:text-base font-bold tracking-wider shadow-[0_0_28px_rgba(157,109,242,0.5)] border border-gold/75 hover:border-gold-bright hover:scale-[1.03] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <Sparkles className="w-4 h-4 text-gold-bright transition-transform duration-300 group-hover:rotate-12" />
        <span>Enter the Magical World</span>
        <Sparkles className="w-4 h-4 text-gold-bright transition-transform duration-300 group-hover:-rotate-12" />
      </button>
    </div>
  );
};
