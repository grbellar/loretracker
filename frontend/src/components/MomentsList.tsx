'use client';

import { Filter, Search } from 'lucide-react';
import MomentCard from './MomentCard';
import { useState, useRef, useEffect } from 'react';

interface Moment {
  id: string;
  title: string;
  summary?: string;
  preview?: string;
  content: string;
  word_count?: number;
  timestamp?: string;
  created_at: string;
  updated_at: string;
}

interface MomentsListProps {
  moments: Moment[];
  entityName?: string;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

export default function MomentsList({ moments, entityName }: MomentsListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(moments.length > 1 ? moments[1]?.id : null);
  const [displayedMoments, setDisplayedMoments] = useState<Moment[]>(moments.slice(0, 10));
  const [loading, setLoading] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const observerTarget = useRef<HTMLDivElement>(null);

  // Update displayed moments when moments prop changes
  useEffect(() => {
    setDisplayedMoments(moments.slice(0, 10));
  }, [moments]);

  // Infinite scroll observer
  useEffect(() => {
    const loadMoreMoments = () => {
      const currentLength = displayedMoments.length;
      const hasMoreToLoad = currentLength < moments.length;

      if (hasMoreToLoad && !loading) {
        setLoading(true);

        // Simulate loading delay for smooth animation
        setTimeout(() => {
          const nextMoments = moments.slice(currentLength, currentLength + 5);
          setDisplayedMoments([...displayedMoments, ...nextMoments]);
          setLoading(false);
        }, 300);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading) {
          loadMoreMoments();
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [displayedMoments, loading, moments]);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white-text">Moments</h2>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-3 py-2 bg-card rounded-lg text-sm text-light-text hover:text-white-text hover:bg-card-on-card transition-colors">
            <Filter className="w-4 h-4" />
            Filter
          </button>
          <button className="flex items-center gap-2 px-3 py-2 bg-card rounded-lg text-sm text-light-text hover:text-white-text hover:bg-card-on-card transition-colors">
            <Search className="w-4 h-4" />
            Search
          </button>
        </div>
      </div>

      {/* Empty state */}
      {moments.length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <p className="text-light-text text-sm">
            {entityName
              ? `${entityName} doesn't exist in any moments yet.`
              : 'No moments found.'}
          </p>
        </div>
      ) : (
        /* Scrollable Moments with Timeline */
        <div
          ref={scrollContainerRef}
          className="max-h-[60vh] lg:max-h-[calc(100vh-300px)] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-card-on-card scrollbar-track-transparent hover:scrollbar-thumb-foreground"
          style={{
            scrollBehavior: 'smooth'
          }}
        >
          <div className="relative">
            {/* Vertical timeline line */}
            <div className="absolute left-[17px] top-0 bottom-0 w-1 bg-card-on-card" />

            {/* Timeline items */}
            <div className="space-y-0">
              {displayedMoments.map((moment) => (
                <div key={moment.id} className="relative pl-12">
                  {/* Timeline dot */}
                  <div className={`absolute left-0 top-4 w-9 h-9 rounded-full flex items-center justify-center z-10 ${
                    expandedId === moment.id
                      ? 'bg-accent'
                      : 'bg-card-on-card border-background'
                  }`}>
                    <div className={`w-3 h-3 rounded-full ${
                      expandedId === moment.id ? 'bg-white' : 'bg-accent'
                    }`} />
                  </div>

                  {/* Moment card */}
                  <div
                    onClick={() => setExpandedId(expandedId === moment.id ? null : moment.id)}
                    className="cursor-pointer"
                  >
                    <MomentCard
                      id={moment.id}
                      book="Book 1"
                      chapter="Chapter 1"
                      moment={moment.title}
                      content={moment.content || moment.preview || moment.summary || 'No content available'}
                      isExpanded={expandedId === moment.id}
                    />
                  </div>
                </div>
              ))}

              {/* Loading indicator / Intersection observer target */}
              {displayedMoments.length < moments.length && (
                <div ref={observerTarget} className="py-4 text-center pl-12">
                  {loading && (
                    <div className="flex items-center justify-center gap-2 text-light-text text-sm">
                      <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      Loading more moments...
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out;
        }

        /* Custom scrollbar styles */
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }

        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }

        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #202027;
          border-radius: 3px;
        }

        .scrollbar-thin:hover::-webkit-scrollbar-thumb {
          background: #292932;
        }
      `}</style>
    </div>
  );
}
