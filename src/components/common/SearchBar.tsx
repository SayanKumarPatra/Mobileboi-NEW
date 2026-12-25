import { Clock, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
} from '../../utils/recentSearches.ts';

export interface SearchSuggestion {
  label: string;
  sublabel?: string;
  query: string;
}

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
  onClear?: () => void;
  onFilterClick?: () => void;
  filterAriaLabel?: string;
  filterActive?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  surface?: 'light' | 'navy';
  showSubmitButton?: boolean;
  suggestions?: SearchSuggestion[];
  inputRef?: RefObject<HTMLInputElement | null>;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  onFilterClick,
  filterAriaLabel = 'ফিল্টার ও সাজানোর ক্রম',
  filterActive = false,
  placeholder = 'বই বা লেখকের নাম খুঁজুন...',
  ariaLabel = 'বই অনুসন্ধান',
  surface = 'light',
  showSubmitButton = false,
  suggestions = [],
  inputRef,
  className = '',
}: SearchBarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? internalInputRef;
  const listboxId = useId();

  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    setRecent(getRecentSearches());
  }, []);

  useEffect(() => {
    if (!focused) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [focused]);

  const trimmed = value.trim().toLocaleLowerCase();
  const filteredSuggestions = trimmed
    ? suggestions
        .filter(
          (item) =>
            item.label.toLocaleLowerCase().includes(trimmed) ||
            (item.sublabel?.toLocaleLowerCase().includes(trimmed) ?? false)
        )
        .slice(0, 5)
    : suggestions.slice(0, 4);

  const visibleRecent = trimmed
    ? recent.filter((term) => term.toLocaleLowerCase().includes(trimmed))
    : recent;

  const hasDropdownContent = focused && (visibleRecent.length > 0 || filteredSuggestions.length > 0);

  const runSearch = (query: string) => {
    const cleaned = query.trim();
    if (cleaned) {
      setRecent(addRecentSearch(cleaned));
    }
    setFocused(false);
    ref.current?.blur();
    onSubmit(cleaned);
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    runSearch(value);
  };

  const handleClear = () => {
    onChange('');
    onClear?.();
    ref.current?.focus();
  };

  const formSurfaceClass =
    surface === 'navy'
      ? 'border border-white/15 bg-white shadow-[0_2px_10px_rgba(11,25,44,0.14)] focus-within:border-[#C4A46B] focus-within:ring-2 focus-within:ring-[#C4A46B]/30'
      : 'border border-[#E2E8F0] bg-white focus-within:border-[#102447] focus-within:ring-2 focus-within:ring-[#102447]/12 dark:border-[#24395A] dark:bg-[#13223A] dark:focus-within:border-[#C4A46B] dark:focus-within:ring-[#C4A46B]/20';

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
      <form
        onSubmit={handleFormSubmit}
        role="search"
        aria-label={ariaLabel}
        className={`flex h-11 w-full items-center gap-1.5 rounded-xl px-2.5 transition-colors sm:h-12 sm:gap-2 sm:px-3 ${formSurfaceClass}`}
      >
        <Search
          className="h-[18px] w-[18px] shrink-0 text-[#64748B] dark:text-[#94A3B8]"
          strokeWidth={2}
          aria-hidden="true"
        />

        <input
          ref={ref}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            setRecent(getRecentSearches());
            setFocused(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setFocused(false);
              ref.current?.blur();
            }
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-expanded={hasDropdownContent}
          aria-controls={hasDropdownContent ? listboxId : undefined}
          className={`h-full min-w-0 flex-1 bg-transparent text-[14px] leading-[1.4] focus:outline-none sm:text-[15px] ${
            surface === 'navy'
              ? 'text-[#0B192C] placeholder:text-[#64748B]'
              : 'text-[#0B192C] placeholder:text-[#64748B] dark:text-white dark:placeholder:text-[#94A3B8]'
          }`}
        />

        {value.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="খোঁজার লেখা মুছুন"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors active:scale-95 ${
              surface === 'navy'
                ? 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B192C]'
                : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B192C] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {onFilterClick && (
          <button
            type="button"
            onClick={() => {
              setFocused(false);
              onFilterClick();
            }}
            aria-label={filterAriaLabel}
            className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors active:scale-95 ${
              filterActive
                ? 'bg-[#102447]/10 text-[#102447] dark:bg-[#C4A46B]/20 dark:text-[#C4A46B]'
                : surface === 'navy'
                  ? 'text-[#102447] hover:bg-[#F1F5F9]'
                  : 'text-[#102447] hover:bg-[#F1F5F9] dark:text-[#E2E8F0] dark:hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" strokeWidth={2} />
            {filterActive && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#C4A46B]"
              />
            )}
          </button>
        )}

        {showSubmitButton && (
          <button
            type="submit"
            className="hidden h-8 shrink-0 items-center justify-center rounded-lg bg-[#102447] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#17365D] active:scale-[0.98] sm:inline-flex"
          >
            খুঁজুন
          </button>
        )}
      </form>

      {/* Compact inline dropdown (Recent searches & Suggestions) */}
      {hasDropdownContent && (
        <div
          id={listboxId}
          role="region"
          aria-label="সাম্প্রতিক অনুসন্ধান ও পরামর্শ"
          className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[min(52vh,320px)] overflow-y-auto overscroll-contain rounded-xl border border-[#E2E8F0] bg-white py-1.5 shadow-[0_8px_24px_rgba(16,36,71,0.12)] dark:border-[#24395A] dark:bg-[#13223A]"
        >
          {visibleRecent.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-3 py-1.5">
                <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  সাম্প্রতিক অনুসন্ধান
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setRecent(clearRecentSearches())}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#102447] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>মুছুন</span>
                </button>
              </div>
              <ul>
                {visibleRecent.map((term) => (
                  <li key={term} className="flex items-center">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onChange(term);
                        runSearch(term);
                      }}
                      className="flex min-h-[40px] min-w-0 flex-1 items-center gap-2.5 px-3 py-1.5 text-left text-[13.5px] leading-[1.4] text-[#0B192C] transition-colors hover:bg-[#F7F8FA] dark:text-[#E2E8F0] dark:hover:bg-white/5"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                      <span className="truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`${term} মুছুন`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setRecent(removeRecentSearch(term))}
                      className="mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0B192C] dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {visibleRecent.length > 0 && filteredSuggestions.length > 0 && (
            <div className="my-1 border-t border-[#E2E8F0] dark:border-[#24395A]" />
          )}

          {filteredSuggestions.length > 0 && (
            <div>
              <div className="px-3 py-1.5">
                <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  পরামর্শিত বই
                </span>
              </div>
              <ul>
                {filteredSuggestions.map((item) => (
                  <li key={`${item.query}-${item.label}`}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onChange(item.query);
                        runSearch(item.query);
                      }}
                      className="flex min-h-[42px] w-full items-center gap-2.5 px-3 py-1.5 text-left transition-colors hover:bg-[#F7F8FA] dark:hover:bg-white/5"
                    >
                      <Search className="h-3.5 w-3.5 shrink-0 text-[#64748B] dark:text-[#94A3B8]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium leading-[1.4] text-[#0B192C] dark:text-white">
                          {item.label}
                        </span>
                        {item.sublabel && (
                          <span className="block truncate text-[11.5px] leading-[1.35] text-[#64748B] dark:text-[#94A3B8]">
                            {item.sublabel}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
