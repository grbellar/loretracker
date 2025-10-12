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

  // Helper function to strip HTML tags
  const stripHtml = (html: string): string => {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  // Strip HTML and truncate content if not expanded
  const cleanedContent = stripHtml(content);
  const displayContent = isExpanded ? cleanedContent : cleanedContent.slice(0, 120) + (cleanedContent.length > 120 ? '...' : '');

  return (
    <div className="relative pb-6 group">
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
