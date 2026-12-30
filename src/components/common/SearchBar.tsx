import { Clock, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import { useAppState } from '../../hooks/useAppState.tsx';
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
  filterAriaLabel,
  filterActive = false,
  placeholder,
  ariaLabel,
  surface = 'light',
  showSubmitButton = false,
  suggestions = [],
  inputRef,
  className = '',
}: SearchBarProps) {
  const { language } = useAppState();
  const isEn = language === 'en';
  const resolvedFilterAriaLabel =
    filterAriaLabel ?? (isEn ? 'Filters and sort order' : 'ফিল্টার ও সাজানোর ক্রম');
  const resolvedPlaceholder =
    placeholder ?? (isEn ? 'Search books or authors...' : 'বই বা লেখকের নাম খুঁজুন...');
  const resolvedAriaLabel = ariaLabel ?? (isEn ? 'Search books' : 'বই অনুসন্ধান');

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
      ? 'border border-white/20 bg-white shadow-[0_3px_12px_rgba(11,25,44,0.16)] focus-within:border-[#F4C542] focus-within:ring-2 focus-within:ring-[#F4C542]/25'
      : 'border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(17,36,64,0.04)] focus-within:border-[#233C5E] focus-within:ring-2 focus-within:ring-[#112440]/10 dark:border-[#24395A] dark:bg-[#13223A] dark:focus-within:border-[#F4C542]/75';

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
      <form
        onSubmit={handleFormSubmit}
        role="search"
        aria-label={resolvedAriaLabel}
        className={`flex h-[40px] w-full items-center gap-1.5 rounded-[12px] pl-3 pr-1 transition-all duration-200 ease-in-out sm:h-[50px] sm:gap-2.5 sm:rounded-[15px] sm:pl-4 sm:pr-2 ${formSurfaceClass}`}
      >
        <Search
          className="h-[16px] w-[16px] shrink-0 text-[#64748B] sm:h-[20px] sm:w-[20px] dark:text-[#94A3B8]"
          strokeWidth={1.9}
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
          placeholder={resolvedPlaceholder}
          aria-label={resolvedAriaLabel}
          aria-expanded={hasDropdownContent}
          aria-controls={hasDropdownContent ? listboxId : undefined}
          className={`h-full min-w-0 flex-1 appearance-none bg-transparent text-[12.5px] leading-[1.35] focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 sm:text-[15px] ${
            surface === 'navy'
              ? 'text-[#0B192C] placeholder:text-[#64748B]'
              : 'text-[#0B192C] placeholder:text-[#64748B] dark:text-white dark:placeholder:text-[#94A3B8]'
          }`}
        />

        {value.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={isEn ? 'Clear search' : 'খোঁজার লেখা মুছুন'}
            className={`inline-flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px] transition-all duration-150 active:scale-[0.95] sm:h-[40px] sm:w-[40px] sm:rounded-[10px] ${
              surface === 'navy'
                ? 'text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#101828]'
                : 'text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#101828] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white'
            }`}
          >
            <X className="h-[15px] w-[15px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.9} />
          </button>
        )}

        {onFilterClick && (
          <button
            type="button"
            onClick={() => {
              setFocused(false);
              onFilterClick();
            }}
            aria-label={resolvedFilterAriaLabel}
            className={`relative inline-flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px] transition-all duration-150 active:scale-[0.95] sm:h-[40px] sm:w-[40px] sm:rounded-[10px] ${
              filterActive
                ? 'bg-[#112440]/10 text-[#112440] dark:bg-[#F4C542]/20 dark:text-[#F4C542]'
                : surface === 'navy'
                  ? 'text-[#112440] hover:bg-[#F5F7FA]'
                  : 'text-[#112440] hover:bg-[#F5F7FA] dark:text-[#E2E8F0] dark:hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="h-[16px] w-[16px] sm:h-[19px] sm:w-[19px]" strokeWidth={1.9} />
            {filterActive && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#F4C542] sm:top-2 sm:right-2"
              />
            )}
          </button>
        )}

        {showSubmitButton && (
          <button
            type="submit"
            className="hidden h-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[#112440] px-4 text-[13px] font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97] sm:inline-flex"
          >
            {isEn ? 'Search' : 'খুঁজুন'}
          </button>
        )}
      </form>

      {/* Compact inline dropdown (Recent searches & Suggestions) */}
      {hasDropdownContent && (
        <div
          id={listboxId}
          role="region"
          aria-label={isEn ? 'Recent searches and suggestions' : 'সাম্প্রতিক অনুসন্ধান ও পরামর্শ'}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[min(52vh,320px)] overflow-y-auto overscroll-contain rounded-[14px] border border-[#E2E8F0] bg-white py-1.5 shadow-[0_10px_28px_rgba(17,36,64,0.12)] dark:border-[#24395A] dark:bg-[#13223A]"
        >
          {visibleRecent.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-3 py-1.5">
                <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {isEn ? 'Recent searches' : 'সাম্প্রতিক অনুসন্ধান'}
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setRecent(clearRecentSearches())}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#102447] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{isEn ? 'Clear' : 'মুছুন'}</span>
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
                      aria-label={isEn ? `Remove ${term}` : `${term} মুছুন`}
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
                  {isEn ? 'Suggested books' : 'পরামর্শিত বই'}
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
