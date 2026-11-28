import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Search } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'

type SearchBarProps = {
  searchType?: string;
};

function SearchBar({ searchType }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Get the selected search type and account from the URL parameters or use defaults
  const type = searchType ?? searchParams.get('type') ?? 'repositories';
  const account = searchParams.get('account') ?? 'github';

  // Search form submission
  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmed = query.trim();
    if (!trimmed) return;

    // Construct the search parameters for the URL
    const params = new URLSearchParams({ q: trimmed, type });

    // Add the account parameter if the search is for users
    if (type === 'users') {
      params.set('account', account);
    }
    // Navigate to the search results page with the query parameters
    navigate(`/search?${params.toString()}`);
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <Search className="search-bar-icon" size={20} aria-hidden="true" />
      <input
        type="search"
        className="search-bar-input"
        placeholder="Search GitHub..."
        aria-label="Search GitHub"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  );
}

export default SearchBar;