import { useState, useEffect } from 'react';
import { Search, BookOpen, Filter, Plus, ChevronDown, ChevronUp, BookOpenCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MomentCard from '../components/MomentCard';

interface Moment {
  id: string;
  book: string;
  chapter: string;
  moment: string;
  title: string;
  content: string;
  timestamp?: string;
  created_at: string;
}

interface Chapter {
  title: string;
  momentCount: number;
  wordCount: number;
}

interface Book {
  id: string;
  title: string;
  description: string;
  progress: number;
  wordCount: number;
  chapters: Chapter[];
  isExpanded: boolean;
}

export default function Timeline() {
  const navigate = useNavigate();
  const [moments, setMoments] = useState<Moment[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [totalChapters, setTotalChapters] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMomentId, setSelectedMomentId] = useState<string | null>(null);
  const [isCreatingMoment, setIsCreatingMoment] = useState(false);

  useEffect(() => {
    fetchTimelineData();
  }, []);

  const fetchTimelineData = async () => {
    try {
      setLoading(true);

      // Fetch moments from the API
      const momentsRes = await fetch('/api/moments/all', {
        credentials: 'include',
      });

      if (momentsRes.ok) {
        const momentsData = await momentsRes.json();

        // Transform moments to include book/chapter/moment labels
        // For now, we'll use placeholder values since books/chapters don't exist yet
        const transformedMoments: Moment[] = (momentsData.moments || []).map((m: any, index: number) => ({
          id: m.id,
          book: `Book ${(index % 2) + 1}`,
          chapter: `Chapter ${((index % 3) + 1)}`,
          moment: `Moment ${index + 1}`,
          title: m.title,
          content: m.preview || m.summary || 'No content available',
          timestamp: m.timestamp,
          created_at: m.created_at,
        }));

        setMoments(transformedMoments);

        // Set placeholder data for books and chapters
        // TODO: Replace with real data when backend is ready
        setTotalBooks(2);
        setTotalChapters(14);

        setBooks([
          {
            id: '1',
            title: 'Book 1',
            description: "The start of Luke's journey with the mysterious force.",
            progress: 90,
            wordCount: 45000,
            chapters: [
              { title: 'The Man in the Goggles', momentCount: 15, wordCount: 512 },
              { title: 'The Robot from Tatooine', momentCount: 12, wordCount: 510 },
            ],
            isExpanded: true,
          },
          {
            id: '2',
            title: 'Book 2',
            description: "Luke's second journey to fight Darth Vader.",
            progress: 45,
            wordCount: 22000,
            chapters: [
              { title: 'Return to Hoth', momentCount: 8, wordCount: 320 },
            ],
            isExpanded: false,
          },
        ]);
      }
    } catch (error) {
      console.error('Error fetching timeline data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleBook = (bookId: string) => {
    setBooks(books.map(book =>
      book.id === bookId ? { ...book, isExpanded: !book.isExpanded } : book
    ));
  };

  const handleMomentClick = (momentId: string) => {
    setSelectedMomentId(momentId === selectedMomentId ? null : momentId);
  };

  const filteredMoments = moments.filter(moment =>
    moment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    moment.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateMoment = async () => {
    try {
      setIsCreatingMoment(true);

      // Create a new moment with minimal data
      const response = await fetch('/api/moments/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({}), // Empty body - backend will use defaults
      });

      if (!response.ok) {
        throw new Error('Failed to create moment');
      }

      const data = await response.json();
      const newMoment = data.moment;

      // Navigate to the write page with the new moment ID
      navigate(`/write?moment=${newMoment.id}`);
    } catch (error) {
      console.error('Error creating moment:', error);
      alert('Failed to create moment. Please try again.');
    } finally {
      setIsCreatingMoment(false);
    }
  };

  return (
    <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0">
      {/* Header */}
      <div className="border-b border-card-on-card bg-background sticky top-[57px] lg:top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white-text mb-2">Universe Timeline</h1>
              <p className="text-light-text text-sm sm:text-base">Organize your moments in a sequence.</p>
            </div>

            {/* Right side controls */}
            <div className="flex items-center gap-3">
              {/* Search bar */}
              <div className="relative w-full lg:w-80">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-light-text" />
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-card border border-card-on-card rounded-lg pl-10 pr-4 py-2.5 text-white-text placeholder-light-text focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <button className="flex items-center gap-2 px-4 py-2.5 bg-accent text-white-text rounded-lg text-sm font-medium hover:brightness-110 transition-all whitespace-nowrap">
                <BookOpen className="w-4 h-4" />
                Continue Writing
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Side - Timeline Moments */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold text-white-text">Timeline Moments</h2>
              </div>
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-2 px-4 py-2 bg-card border border-card-on-card rounded-lg text-white-text hover:border-accent transition-colors">
                  <Filter className="w-4 h-4" />
                  <span className="text-sm hidden sm:inline">Filter</span>
                </button>
                <button
                  onClick={handleCreateMoment}
                  disabled={isCreatingMoment}
                  className="flex items-center gap-2 px-4 py-2 bg-accent text-white-text rounded-lg text-sm font-medium hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreatingMoment ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span className="hidden sm:inline">Creating...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span className="hidden sm:inline">Create</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Timeline */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-light-text">Loading moments...</div>
              </div>
            ) : filteredMoments.length === 0 ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <p className="text-light-text">No moments found</p>
                </div>
              </div>
            ) : (
              <div className="relative">
                {/* Vertical timeline line */}
                <div className="absolute left-[17px] top-0 bottom-0 w-1 bg-card-on-card" />

                {/* Timeline items */}
                <div className="space-y-0">
                  {filteredMoments.map((moment) => (
                    <div key={moment.id} className="relative pl-12">
                      {/* Timeline dot */}
                      <div className={`absolute left-0 top-4 w-9 h-9 rounded-full flex items-center justify-center z-0 ${
                        selectedMomentId === moment.id
                          ? 'bg-accent'
                          : 'bg-card-on-card border-background'
                      }`}>
                        <div className={`w-3 h-3 rounded-full ${
                          selectedMomentId === moment.id ? 'bg-white' : 'bg-accent'
                        }`} />
                      </div>

                      {/* Moment card */}
                      <div
                        onClick={() => handleMomentClick(moment.id)}
                        className="cursor-pointer"
                      >
                        <MomentCard
                          id={moment.id}
                          book={moment.book}
                          chapter={moment.chapter}
                          moment={moment.moment}
                          content={moment.content}
                          isExpanded={selectedMomentId === moment.id}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Side */}
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              {/* Total Books */}
              <div className="bg-card border border-card-on-card rounded-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm text-light-text">Total Books</h3>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-white-text">{totalBooks}</span>
                  <span className="text-sm text-green-400">+1 this month</span>
                </div>
              </div>

              {/* Total Chapters */}
              <div className="bg-card border border-card-on-card rounded-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm text-light-text">Total Chapters</h3>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-white-text">{totalChapters}</span>
                  <span className="text-sm text-green-400">+2 this month</span>
                </div>
              </div>
            </div>

            {/* Books Section */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <BookOpenCheck className="w-5 h-5 text-white-text" />
                  <h2 className="text-xl font-semibold text-white-text">Books</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 bg-card border border-card-on-card rounded-lg text-white-text hover:border-accent transition-colors">
                    <Filter className="w-4 h-4" />
                  </button>
                  <button className="flex items-center gap-2 px-3 py-2 bg-accent text-white-text rounded-lg text-sm font-medium hover:brightness-110 transition-all">
                    <Plus className="w-4 h-4" />
                    Create
                  </button>
                </div>
              </div>

              {/* Books List */}
              <div className="space-y-4">
                {books.map((book) => (
                  <div key={book.id} className="bg-card border border-card-on-card rounded-lg overflow-hidden">
                    {/* Book Header */}
                    <button
                      onClick={() => toggleBook(book.id)}
                      className="w-full p-4 flex items-center justify-between hover:bg-card-on-card transition-colors"
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-white-text font-medium">{book.title}</h3>
                          {book.isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-light-text" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-light-text" />
                          )}
                        </div>
                        <p className="text-sm text-light-text">{book.description}</p>
                      </div>
                    </button>

                    {/* Book Content (when expanded) */}
                    {book.isExpanded && (
                      <div className="px-4 pb-4 space-y-4">
                        {/* Progress Bar */}
                        <div>
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="text-light-text">Progress</span>
                            <span className="text-white-text font-medium">{book.wordCount.toLocaleString()} words</span>
                          </div>
                          <div className="relative h-2 bg-card-on-card rounded-full overflow-hidden">
                            <div
                              className="absolute top-0 left-0 h-full bg-accent rounded-full transition-all"
                              style={{ width: `${book.progress}%` }}
                            />
                          </div>
                          <div className="text-xs text-light-text mt-1">
                            {book.progress}% complete
                          </div>
                        </div>

                        {/* Chapters */}
                        <div>
                          <h4 className="text-sm font-semibold text-white-text uppercase tracking-wider mb-3">
                            Chapters
                          </h4>
                          <div className="space-y-2">
                            {book.chapters.map((chapter, index) => (
                              <div
                                key={index}
                                className="flex items-center justify-between p-3 bg-card-on-card rounded-lg hover:bg-background transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-accent/20 text-accent flex items-center justify-center text-sm font-medium">
                                    {index + 1}
                                  </div>
                                  <span className="text-white-text text-sm font-medium">{chapter.title}</span>
                                </div>
                                <div className="text-xs text-light-text">
                                  {chapter.momentCount} Moments · {chapter.wordCount} Words
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Open Book Button */}
                        <button className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-accent text-white-text rounded-lg text-sm font-medium hover:brightness-110 transition-all">
                          <BookOpenCheck className="w-4 h-4" />
                          Open Book
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
