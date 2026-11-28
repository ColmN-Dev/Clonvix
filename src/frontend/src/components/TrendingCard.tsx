
import { BookBookmark, Star, GitFork } from 'lucide-react'
import { Link } from 'react-router'
import { formatCount } from '../utils/formatCount'
import SaveButton from './SaveButton'

// Define the data needed for each trending repository
export interface TrendingRepo {
  github_id: number;
  full_name: string;
  description: string | null;
  html_url: string;
  star_count: number;
  forks_count: number;
  language: string | null;
  star_growth: number;
  pushed_at: string | null;
  owner_avatar_url: string;
}

// Define the props for the TrendingCard component
export type TrendingCardProps = {
  repo: TrendingRepo;
  dateRange: "daily" | "weekly" | "monthly";
  initialSaved?: boolean;
};

// Display the details of a trending repository as a card component
function TrendingCard({ repo, dateRange, initialSaved = false }: TrendingCardProps) {
    const [ownerLogin, name] = repo.full_name.split('/')

    const dateRangeLabel = dateRange === "daily"
        ? "today"
        : dateRange === "weekly"
            ? "this week"
            : "this month"

    return (
        <article className="trending-card">
            <div className="trending-card-header">
                <BookBookmark size={20} />
                <Link to={`/${repo.full_name}`}>
                    {repo.full_name}
                </Link>
                <SaveButton
                    initialSaved={initialSaved}
                    repository={{
                        id: repo.github_id,
                        full_name: repo.full_name,
                        name,
                        owner_login: ownerLogin,
                        description: repo.description,
                        html_url: repo.html_url,
                        stargazers_count: repo.star_count,
                        forks_count: repo.forks_count,
                        language: repo.language,
                        pushed_at: repo.pushed_at,
                        topics: [],
                        owner: {
                            login: ownerLogin,
                            avatar_url: repo.owner_avatar_url,
                        },
                    }}
                />
            </div>

            <p className="trending-card-description">
                {repo.description ?? 'No description available.'}
            </p>

            <div className="trending-card-footer">
                <div className="trending-card-metadata">
                    <span>
                        {repo.language && (
                            <span className={`language-dot language-${repo.language}`} />
                        )}
                        {repo.language ?? 'No language'}
                    </span>
                    <span><Star size={16} /> {formatCount(repo.star_count)}</span>
                    <span><GitFork size={16} /> {formatCount(repo.forks_count)}</span>
                </div>
                <span className="trending-card-growth">
                    <Star size={16} />
                    <span>
                        {formatCount(repo.star_growth)} stars {dateRangeLabel}
                    </span>
                </span>
            </div>
        </article>
    )
}

export default TrendingCard
