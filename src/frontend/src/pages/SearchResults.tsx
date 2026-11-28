import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import SearchBar from '../components/SearchBar'
import RepoCard from '../components/RepoCard'
import UserCard from '../components/UserCard'
import TopicCard from '../components/TopicCard'
import type { Repo } from '../components/RepoCard'
import type { GithubUser } from '../types/github_profile'
import type { Topic } from '../components/TopicCard'
import SearchSidebar from '../components/SearchSidebar'
import Dropdown from '../components/Dropdown'
import Pagination from '../components/Pagination'
import { scrollToTop } from '../utils/scrollToTop'
import { formatCount } from '../utils/formatCount'
import ClonvixUserCard from '../components/ClonvixUserCard'
import type { ClonvixProfile } from '../types/clonvix_profile'

// Define the props for the SearchResults component
type SearchResultsProps = {
  loading: boolean;
  setLoading: (loading: boolean) => void;
  user: { id: number; email: string; username: string } | null;
};

function SearchResults( {loading, setLoading, user}: SearchResultsProps) {

  // Get the search parameters from the URL
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const language = searchParams.get('lang') ?? '';
  const type = searchParams.get('type') ?? 'repositories';
  const sort = searchParams.get('sort') ?? '';
  const order = searchParams.get('order') ?? '';
  const account = searchParams.get('account') ?? 'github';
  const currentPage = Number(searchParams.get('page') || 1)
  const perPage = 10;
  const hasQuery = query.trim().length > 0;

  // Set the document title based on the selected search type
  useEffect(() => {
    document.title = `${type === 'repositories' ? 'Repository' : type === 'users' ? 'User' : 'Topic'} search results | Clonvix`;
  }, [type]);

  // Ensure that the "type" parameter is always in the URL, defaulting to "repositories" if not
  useEffect(() => {
    if (!searchParams.has('type')) {
      const params = new URLSearchParams(searchParams);
      params.set('type', 'repositories');
      setSearchParams(params, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Available sorting options for repositories and users
  const sortOptions = [
    // Repository sorting options
    { label: 'Most stars', sort: 'stars', order: 'desc', type: 'repositories' },
    { label: 'Least stars', sort: 'stars', order: 'asc', type: 'repositories' },
    { label: 'Most forks', sort: 'forks', order: 'desc', type: 'repositories' },
    { label: 'Least forks', sort: 'forks', order: 'asc', type: 'repositories' },
    { label: 'Recently updated', sort: 'updated', order: 'desc', type: 'repositories' },

    // User sorting options
    { label: 'Most followers', sort: 'followers', order: 'desc', type: 'users' },
    { label: 'Least followers', sort: 'followers', order: 'asc', type: 'users' },
    { label: 'Newest members', sort: 'joined', order: 'desc', type: 'users' },
    { label: 'Oldest members', sort: 'joined', order: 'asc', type: 'users' },
    { label: 'Most repositories', sort: 'repositories', order: 'desc', type: 'users' },
    { label: 'Least repositories', sort: 'repositories', order: 'asc', type: 'users' },
  ];

  // Separate sorting options
  const repoSortOptions = [{ label: 'Best match', value: 'Best match' }];
  const userSortOptions = [{ label: 'Best match', value: 'Best match' }];
  const clonvixSortOptions = [
    { label: 'Best match', value: 'Best match' },
    { label: 'Newest members', value: 'Newest members' },
    { label: 'Oldest members', value: 'Oldest members' },
  ];

  // Separate sorting options by search type
  sortOptions.forEach(option => {
    if (option.type === 'repositories') {
      repoSortOptions.push({ label: option.label, value: option.label });
    } else if (option.type === 'users') {
      userSortOptions.push({ label: option.label, value: option.label });
    }
  });

  // Determine the appropriate sorting options based on the selected type
  const dropdownSortOptions = type === 'users' ? account === 'clonvix' ? clonvixSortOptions : userSortOptions : repoSortOptions;
  const selectedSort = sortOptions.find(option => option.sort === sort && option.order === order && option.type === type);
  const sortBy = selectedSort ? selectedSort.label : 'Best match';

  // Store repository results and the total result count
  const [repos, setRepos] = useState<Repo[]>([]);
  const [totalRepos, setTotalRepos] = useState(0);

  // Store user results and the total user count
  const [users, setUsers] = useState<GithubUser[]>([]);
  const [clonvixUsers, setClonvixUsers] = useState<ClonvixProfile[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  
  // Store topic results and the total topic count
  const [topics, setTopics] = useState<Topic[]>([]);
  const [totalTopics, setTotalTopics] = useState(0);

  // Select the total result count for the current search type
  const totalResults = !hasQuery ? 0 : type === 'users' ? totalUsers : type === 'topics' ? totalTopics : totalRepos;

  // Only display results when a search query exists
  const visibleRepos = hasQuery ? repos : [];
  const visibleUsers = hasQuery ? users : [];
  const visibleClonvixUsers = hasQuery ? clonvixUsers : [];
  const visibleTopics = hasQuery ? topics : [];

  // Calculate the total number of pages, maximum 100 pages
  const totalPages = Math.min(Math.ceil(totalResults / perPage), 100);

  // Manage error states
  const [error, setError] = useState('');

  // Update the URL when a new page is selected
  function handlePageChange(page: number) {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(page));
    setError('');
    setSearchParams(params);
    scrollToTop();
  }

  // Update the URL when a sorting option is selected
  function handleSortChange(option: string) {
    const params = new URLSearchParams(searchParams);

    // Find the chosen sorting option based on the label and type
    const chosenSort = sortOptions.find(sortOption => sortOption.label === option && sortOption.type === type);

    if (type === 'users' && account === 'clonvix') {
        if (option === 'Newest members' || option === 'Oldest members') {
            params.set('sort', 'joined');
            params.set('order', option === 'Newest members' ? 'desc' : 'asc');
        } else {
            params.delete('sort');
            params.delete('order');
        }
    } else if (chosenSort) {
        params.set('sort', chosenSort.sort);
        params.set('order', chosenSort.order);
    } else {
        params.delete('sort');
        params.delete('order');
    }

    // Reset pagination when sorting changes
    params.delete('page');

    // Clear any existing error messages
    setError('');

    // Update the URL with the new sorting parameters
    setSearchParams(params);
  }


  // Fetch search results whenever the search or filters change
  useEffect(() => {
    // Create an AbortController to cancel outdated requests
    const controller = new AbortController();

    // Function to fetch the appropriate search results
    async function fetchSearchResults() {

      // Clear existing results if the search query is empty
      if (!query.trim()) {
        setUsers([]);
        setClonvixUsers([]);
        setTotalUsers(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      // Build the API request parameters
      const params = new URLSearchParams({
        q: query,
        page: String(currentPage),
      });

      // Add the selected filters to the API request
      if (language) params.set('lang', language);
      if (type) params.set('type', type);
      if (sort) params.set('sort', sort);
      if (order) params.set('order', order);

      // Select the appropriate search endpoint based on the account type
      const searchUrl = type === 'users' && account === 'clonvix'
        ? `/api/accounts/search/?${params.toString()}`
        : `/api/github/search/?${params.toString()}`;

      try {
        // Fetch the search results from the selected endpoint
        const response = await fetch(searchUrl, { signal: controller.signal });

        if (!response.ok) throw new Error('Search failed');

        const data = await response.json();

        if (type === 'users' && account === 'clonvix') {

          // Store Clonvix member search results
          setClonvixUsers(data.items);
          setUsers([]);
          setTotalUsers(data.total_count);

        } else if (type === 'users') {

          // Fetch full GitHub profile details for each search result
          const profiles = await Promise.all(
            data.items.map(async (user: GithubUser) => {
              try {
                const response = await fetch(`/api/github/users/${user.login}/`, { signal: controller.signal });
                if (!response.ok) return null;
                return await response.json();
              } catch (error) {
                // Ignore individual profile failures but propagate aborted requests
                if (error instanceof DOMException && error.name === 'AbortError') throw error;
                return null;
              }
            })
          );

          // Store the successfully retrieved GitHub profiles
          setUsers(profiles.filter(profile => profile !== null));
          setClonvixUsers([]);
          setTotalUsers(data.total_count);

        } else if (type === 'topics') {

          // Store topic search results
          setTopics(data.items);
          setTotalTopics(data.total_count);

        } else {

          // Store repository search results
          setRepos(data.items);
          setTotalRepos(data.total_count);
        }

      } catch (error) {

        // Ignore requests cancelled by the AbortController
        if (error instanceof DOMException && error.name === 'AbortError') return;

        // Clear existing results and display an error message
        setRepos([]);
        setTotalRepos(0);
        setUsers([]);
        setClonvixUsers([]);
        setTotalUsers(0);
        setTopics([]);
        setTotalTopics(0);
        setError('Search failed. Please try again.');

      } finally {

        // Stop the loading indicator if the request hasn't been cancelled
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    // Start fetching search results
    fetchSearchResults();

    // Abort any ongoing fetch requests if the component unmounts or the dependencies change
    return () => controller.abort();

  }, [query, language, type, account, sort, order, currentPage, setLoading]);


  return (
    <section className="search-results-page">
      <div className="search-results-layout">

        <SearchSidebar />

        <main className="search-results-content">
          <div className="search-results-header">
            <SearchBar />
          </div>

          <div className="search-results-toolbar">
            <h1 className={`font-bold text-2xl ${!hasQuery ? 'flex-1 flex items-center justify-center' : ''}`}>
              {!hasQuery
                ? 'Enter a search term to see results'
                : loading
                  ? `Searching for ${query}...`
                  : totalResults === 0
                    ? `No results found for ${query}`
                    : `${formatCount(totalResults)} ${totalResults === 1 ? 'result' : 'results'} for ${query}`}
            </h1>

            {/* Sort dropdown */}
            {hasQuery && (type === 'repositories' || type === 'users') && (
                <Dropdown value={sortBy} onChange={handleSortChange} options={dropdownSortOptions} label="Sort by:" />
              )}
          </div>

          {/* Display the current error state */}
          {hasQuery && !loading && error && <div className="error-message">{error}</div>}

          {/* Display the search results */}
          <div className="flex flex-col gap-4">
            {type === 'users' ? (
              account === 'clonvix'
                ? visibleClonvixUsers.map((member) => (
                    <ClonvixUserCard key={member.id} user={member} currentUsername={user?.username} />
                  ))
                : visibleUsers.map((user) => (
                    <UserCard key={user.id} user={user} />
                  ))
            ) : type === 'topics' ? (
              visibleTopics.map((topic) => (
                <TopicCard key={topic.name} topic={topic} />
              ))
            ) : (
              visibleRepos.map((repo) => (
                <RepoCard key={repo.id} repo={repo} />
              ))
            )}
          </div>

          {/* Pagination */}
          {!loading && !error && hasQuery && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          )}

        </main>
      </div>
    </section>
  );
}

export default SearchResults;