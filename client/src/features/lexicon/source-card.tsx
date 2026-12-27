import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import type { SourceListItem } from './types';

export function AuthorPhoto({
  sourceId,
  width = 72,
  height = 96,
  className = '',
}: {
  sourceId: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const shortId = sourceId.slice(0, 8);
  const [stage, setStage] = useState<'jpg' | 'png' | 'failed'>('jpg');
  if (stage === 'failed') {
    return (
      <div
        className={`flex items-center justify-center rounded-md bg-muted ${className}`}
        style={{ width, height }}
      >
        <BookOpen size={20} className="text-muted-foreground" />
      </div>
    );
  }
  return (
    <img
      src={`/source-authors/${shortId}.${stage}`}
      onError={() => setStage(stage === 'jpg' ? 'png' : 'failed')}
      alt=""
      className={`rounded-md object-cover ${className}`}
      style={{ width, height }}
    />
  );
}

export function SourceCard({ source, to }: { source: SourceListItem; to?: string }) {
  const href = to ?? `/tesoro/sources/${source.id}`;
  return (
    <Link
      to={href}
      className="group flex gap-4 rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md"
    >
      <div className="shrink-0">
        <AuthorPhoto sourceId={source.id} />
      </div>
      <div className="min-w-0 flex-1">
        <div
          className="font-serif text-lg font-semibold italic leading-snug group-hover:text-primary line-clamp-2"
          dangerouslySetInnerHTML={{ __html: source.title ?? source.fileName ?? 'Diccionario sin título' }}
        />
        {source.authorName && (
          <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
            {source.authorName}
          </div>
        )}
        {(source.publishingPlace || source.publishingDate || source.dictEdition) && (
          <div className="mt-1 text-xs text-muted-foreground">
            {[source.publishingPlace, source.publishingDate, source.dictEdition].filter(Boolean).join(' · ')}
          </div>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span><strong className="font-serif text-sm font-semibold text-foreground">{source.entryCount}</strong> entradas</span>
          <span><strong className="font-serif text-sm font-semibold text-foreground">{source.headwordCount}</strong> lemas</span>
          <span><strong className="font-serif text-sm font-semibold text-foreground">{source.senseCount}</strong> acepciones</span>
        </div>
      </div>
    </Link>
  );
}
