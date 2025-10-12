'use client';

import { Edit } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface MomentCardProps {
  id: string;
  book: string;
  chapter: string;
  moment: string;
  content: string;
  isExpanded?: boolean;
  onEditClick?: () => void;
}

export default function MomentCard({
  id,
  book,
  chapter,
  moment,
  content,
  isExpanded = false,
  onEditClick
}: MomentCardProps) {
  const navigate = useNavigate();

  const handleEditClick = () => {
    if (onEditClick) {
      onEditClick();
    } else {
      navigate(`/write?moment=${id}`);
    }
  };

  // Truncate content if not expanded
  const displayContent = isExpanded ? content : content.slice(0, 120) + (content.length > 120 ? '...' : '');

  return (
    <div className="relative pl-8 pb-6 group">
      {/* Timeline line */}
      <div className="absolute left-[6px] top-0 bottom-0 w-1 bg-accent/40 rounded-full" />

      {/* Timeline dot */}
      {isExpanded ? (
        // Larger active dot - hollow with thicker ring
        <div className="absolute left-[0px] top-2 w-5 h-5 rounded-full bg-card-on-card border-[3px] border-accent z-10" />
      ) : (
        // Smaller inactive dot
        <div className="absolute left-[3px] top-2 w-3 h-3 rounded-full bg-card-on-card border-2 border-accent/60 z-10" />
      )}

      <div className={`
        rounded-lg p-4 transition-all
        ${isExpanded
          ? 'bg-card-on-card border-2 border-accent'
          : 'bg-card hover:bg-card-on-card cursor-pointer'
        }
      `}>
        {/* Badges */}
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span className="px-2 py-1 bg-accent/20 text-accent rounded text-xs font-medium">
            {book}
          </span>
          <span className="px-2 py-1 bg-accent/20 text-accent rounded text-xs font-medium">
            {chapter}
          </span>
          <span className="px-2 py-1 bg-accent/20 text-accent rounded text-xs font-medium">
            {moment}
          </span>
        </div>

        {/* Content preview */}
        <p className={`text-sm leading-relaxed mb-3 ${isExpanded ? 'text-white' : 'text-light-text'}`}>
          {displayContent || 'No content yet...'}
        </p>

        {/* Edit button (only show when expanded) */}
        {isExpanded && (
          <button
            onClick={handleEditClick}
            className="flex items-center gap-2 px-4 py-2 bg-accent text-white-text rounded-lg text-sm font-medium hover:brightness-110 transition-all w-fit"
          >
            <Edit className="w-4 h-4" />
            Edit Moment
          </button>
        )}
      </div>
    </div>
  );
}
