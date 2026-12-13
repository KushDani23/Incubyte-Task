import { useState } from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { SearchFilters } from '../types';

interface SearchFilterBarProps {
  onSearch: (filters: SearchFilters) => void;
  onReset: () => void;
}

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export function SearchFilterBar({ onSearch, onReset }: SearchFilterBarProps) {
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      name: name.trim() || undefined,
      venue: venue.trim() || undefined,
      category: category || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
      startDate: startDate ? new Date(startDate).toISOString() : undefined,
      endDate: endDate ? new Date(endDate).toISOString() : undefined,
    });
  };

  const handleClear = () => {
    setName('');
    setVenue('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    setEndDate('');
    onReset();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white/90 dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800 rounded-2xl p-4 mb-6 space-y-3 shadow-sm"
    >
      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-4 h-4 text-stone-400 dark:text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Search by event name..."
            className="w-full pl-10 pr-3 py-2 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-xl text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-zinc-500 focus:outline-none focus:border-teal-500"
          />
        </div>

        <input
          type="text"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          placeholder="Venue..."
          className="w-full sm:w-44 px-3.5 py-2 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-xl text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-zinc-500 focus:outline-none focus:border-teal-500"
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full sm:w-40 px-3 py-2 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-xl text-sm text-stone-900 dark:text-white focus:outline-none focus:border-teal-500 capitalize"
        >
          <option value="">All Categories</option>
          {CATEGORIES.filter(Boolean).map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:text-stone-900 dark:hover:text-white hover:border-stone-300 dark:hover:border-zinc-600 text-sm flex items-center gap-1.5 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </button>

        <button
          type="submit"
          className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium transition cursor-pointer"
        >
          Search
        </button>

        <button
          type="button"
          onClick={handleClear}
          className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-stone-700 dark:text-zinc-300 text-sm flex items-center gap-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
          Reset
        </button>
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-200 dark:border-zinc-800">
          <div>
            <label className="block text-xs text-stone-500 dark:text-zinc-400 mb-1">
              Min Price ($)
            </label>
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-1.5 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-lg text-sm text-stone-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-500 dark:text-zinc-400 mb-1">
              Max Price ($)
            </label>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="500"
              className="w-full px-3 py-1.5 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-lg text-sm text-stone-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-500 dark:text-zinc-400 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-1.5 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-lg text-sm text-stone-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-500 dark:text-zinc-400 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-1.5 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-lg text-sm text-stone-900 dark:text-white"
            />
          </div>
        </div>
      )}
    </form>
  );
}
