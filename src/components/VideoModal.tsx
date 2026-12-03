import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { VideoLectureItem } from '../types';

interface VideoModalProps {
  lecture: VideoLectureItem | null;
  fieldName?: string;
  onClose: () => void;
}

export default function VideoModal({ lecture, fieldName, onClose }: VideoModalProps) {
  useEffect(() => {
    if (!lecture) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lecture, onClose]);

  if (!lecture) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Video lecture: ${lecture.title}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            {fieldName && (
              <p className="text-xs font-medium text-blue-700">
                {fieldName} · {lecture.channel} · {lecture.duration}
              </p>
            )}
            <h3 className="mt-0.5 truncate font-display text-lg font-bold text-slate-900">
              {lecture.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="aspect-video w-full bg-slate-950">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${lecture.youtubeId}?autoplay=1&rel=0`}
            title={lecture.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 px-6 py-4">
          <p className="max-w-xl text-sm text-slate-600">{lecture.summary}</p>
          <a
            href={lecture.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            Open on YouTube
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
