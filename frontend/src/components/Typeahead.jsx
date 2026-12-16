import { useEffect, useRef, useState } from 'react';
import { useDebouncedQuery } from '../hooks/useDebouncedQuery';

// Shared accessible typeahead powering BOTH sigla and instructor lookups --
// supports Escape, click-outside, and ArrowUp/ArrowDown/Enter without race bugs.
export function Typeahead({
  value,
  onChange,
  onSelect,
  fetcher,
  enabled = true,
  minLength = 2,
  delayMs = 250,
  placeholder,
  autoFocus = false,
  getKey = (item) => item.code,
  getLabel = (item) => item.description,
  ariaLabel,
}) {
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const { results, clear, suppressNext } = useDebouncedQuery({
    query: value,
    enabled,
    minLength,
    delayMs,
    fetcher,
  });

  useEffect(() => {
    setActiveIndex(-1);
  }, [results]);

  useEffect(() => {
    if (results.length === 0) return;

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        clear();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [results.length, clear]);

  function handlePick(item) {
    suppressNext();
    setActiveIndex(-1);
    onSelect(item);
  }

  function handleKeyDown(event) {
    if (results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      handlePick(results[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      clear();
    }
  }

  return (
    <div className="typeahead" ref={containerRef}>
      <input
        type="text"
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        aria-autocomplete="list"
        aria-expanded={results.length > 0}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          clear();
        }}
        onKeyDown={handleKeyDown}
        autoFocus={autoFocus}
      />
      {results.length > 0 && (
        <ul className="typeahead__results" role="listbox">
          {results.map((item, idx) => (
            <li
              key={getKey(item)}
              role="option"
              aria-selected={idx === activeIndex}
              className={idx === activeIndex ? 'typeahead__item--active' : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handlePick(item)}
            >
              {getLabel(item)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
