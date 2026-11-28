
import { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { ClonvixProfile } from '../types/clonvix_profile'
import type { GithubUser } from '../types/github_profile'
import { MapPin, Link as LinkIcon, UsersRound, BookBookmark } from 'lucide-react'
import { socialIcons } from '../utils/socialIcons'
import { formatCount } from '../utils/formatCount'
import UserCard from '../components/UserCard'
import ClonvixUserCard from '../components/ClonvixUserCard'
import Pagination from '../components/Pagination'
import RepoCard, { type Repo } from '../components/RepoCard'

export function Profile() {
    const [profile, setProfile] = useState<ClonvixProfile | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [searchParams, setSearchParams] = useSearchParams()
    const tab = searchParams.get('tab') ?? ''
    const account = searchParams.get('account') ?? 'clonvix'
    const currentPage = Math.max(1, Number(searchParams.get('page')) || 1)

    const [connections, setConnections] = useState<ClonvixProfile[] | GithubUser[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [connectionsLoading, setConnectionsLoading] = useState(false)
    const [connectionsError, setConnectionsError] = useState('')
    const [savedRepositories, setSavedRepositories] = useState<Repo[]>([])
    const [savedRepositoriesLoading, setSavedRepositoriesLoading] = useState(true)
    const [savedRepositoriesError, setSavedRepositoriesError] = useState('')

    // Handle page changes for pagination
    const handlePageChange = useCallback((page: number) => {
        const params = new URLSearchParams(searchParams)
        params.set('page', String(page))
        setSearchParams(params)
    }, [searchParams, setSearchParams])

    // Handle tab changes
    const handleTabChange = (nextTab: string) => {
        setConnections([])
        setTotalCount(0)
        setConnectionsError('')
        setSearchParams(nextTab ? { tab: nextTab } : {})
    }

    // Handle account type changes
    const handleAccountChange = (nextAccount: 'clonvix' | 'github') => {
        setConnections([])
        setTotalCount(0)
        setConnectionsError('')
        setSearchParams(nextAccount === 'github'
            ? { tab: 'following', account: 'github' }
            : { tab: 'following' }
        )
    }

    useEffect(() => {
        document.title = `${profile?.username || 'Profile'} | Clonvix`
    }, [profile])

    // Fetch the user's profile data
    useEffect(() => {
        const controller = new AbortController()

        const fetchProfile = async () => {
            try {
                setLoading(true)
                setError('')

                const response = await fetch('/api/accounts/profile/', {
                    credentials: 'include',
                    signal: controller.signal
                })

                if (!response.ok) {
                    throw new Error(response.status === 401 ? 'You must be logged in to view your profile.' : 'Failed to fetch profile.')
                }

                const data: ClonvixProfile = await response.json()
                setProfile(data)

            } catch (error) {
                if (error instanceof Error && error.name === 'AbortError') return
                setError(error instanceof Error ? error.message : 'Something went wrong.')

            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        fetchProfile()
        return () => controller.abort()
    }, [])

    // Fetch the user's saved repositories
    useEffect(() => {
        if (!profile?.username) return

        const controller = new AbortController()

        const fetchSavedRepositories = async () => {
            try {
                setSavedRepositoriesLoading(true)
                setSavedRepositoriesError('')

                const response = await fetch('/api/accounts/saved-repositories/', {
                    credentials: 'include',
                    signal: controller.signal
                })

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(data.error || 'Failed to fetch saved repositories.')
                }

                setSavedRepositories(data)

            } catch (error) {
                if (error instanceof Error && error.name === 'AbortError') return
                setSavedRepositoriesError(error instanceof Error ? error.message : 'Something went wrong.')

            } finally {
                if (!controller.signal.aborted) setSavedRepositoriesLoading(false)
            }
        }

        fetchSavedRepositories()

        return () => controller.abort()

    }, [profile?.username])

    // Fetch the user's followers or following list
    useEffect(() => {
        if (!profile?.username || (tab !== 'followers' && tab !== 'following')) return

        const controller = new AbortController()

        const fetchConnections = async () => {
            try {
                setConnectionsLoading(true)
                setConnections([])
                setTotalCount(0)
                setConnectionsError('')

                const params = new URLSearchParams({ page: String(currentPage) })

                if (tab === 'following' && account === 'github') {
                    params.set('account', 'github')
                }

                const response = await fetch(
                    `/api/accounts/members/${encodeURIComponent(profile.username)}/${tab}/?${params}`,
                    {
                        credentials: 'include',
                        signal: controller.signal
                    }
                )

                if (!response.ok) {
                    throw new Error('Failed to fetch connections.')
                }

                const data = await response.json()

                if (controller.signal.aborted) return

                setConnections(data.items)
                setTotalCount(data.total_count)

            } catch (error) {
                if (error instanceof Error && error.name === 'AbortError') return
                setConnectionsError(error instanceof Error ? error.message : 'Something went wrong.')

            } finally {
                if (!controller.signal.aborted) setConnectionsLoading(false)
            }
        }

        fetchConnections()
        return () => controller.abort()
    }, [profile?.username, tab, account, currentPage])

    if (loading) return <div className="page-status">Loading profile...</div>

    if (error) return <div className="error-message">{error}</div>

    if (!profile) return <div className="page-status">Profile not found.</div>

    return (
        <div className="profile-page">
            <div className="profile-layout">
                <aside className="profile-sidebar">
                    <div className="profile-header">
                        <div className="profile-avatar">
                            <div className="profile-image-wrapper">
                                <img
                                    src={profile.image}
                                    alt={`${profile.username}'s avatar`}
                                    onError={(e) => {
                                        e.currentTarget.onerror = null
                                        e.currentTarget.src = '/default.png'
                                    }}
                                />
                            </div>
                        </div>

                        <div className="profile-identity">
                            <h1>{profile.display_name || profile.username}</h1>
                            <p>{profile.username}</p>
                        </div>
                    </div>

                    {profile.bio && (
                        <p className="profile-bio">{profile.bio}</p>
                    )}

                    <div className="profile-actions">
                        <Link to="/edit-profile" className="profile-action-link">
                            Edit Profile
                        </Link>

                        <Link to="/account-settings" className="profile-action-link">
                            Account Settings
                        </Link>
                    </div>

                    <div className="profile-connections">
                        <UsersRound size={18} />
                        <Link to="?tab=followers" className="profile-followers" onClick={() => handleTabChange('followers')}>
                            <strong>{formatCount(profile.followers_count)}</strong> followers
                        </Link>
                        <span>•</span>
                        <Link to="?tab=following" className="profile-following" onClick={() => handleTabChange('following')}>
                            <strong>{formatCount(profile.following_count)}</strong> following
                        </Link>
                    </div>

                    {profile.location && (
                        <div className="profile-location">
                            <MapPin size={18} />
                            <span>{profile.location}</span>
                        </div>
                    )}

                    {profile.website && (
                        <div className="social-link">
                            <LinkIcon size={18} />
                            <a href={profile.website} target="_blank" rel="noopener noreferrer">
                                <span>{profile.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
                            </a>
                        </div>
                    )}

                    {profile.social_links?.map((link) => {
                        const hostname = new URL(link.url).hostname.replace('www.', '')
                        const platform = hostname.split('.')[0]
                        const icon = socialIcons[link.provider.toLowerCase()] || socialIcons[platform]

                        const isX = hostname === 'x.com'
                        const displayUrl = isX
                            ? `@${new URL(link.url).pathname.replace(/^\/|\/$/g, '')}`
                            : link.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

                        return (
                            <div className="social-link" key={link.url}>
                                {icon ? (
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                        <path d={icon.path} />
                                    </svg>
                                ) : (
                                    <LinkIcon size={18} />
                                )}
                                <a href={link.url} target="_blank" rel="noopener noreferrer">
                                    <span>{displayUrl}</span>
                                </a>
                            </div>
                        )
                    })}
                </aside>

                <main className="profile-content">
                    {tab === 'followers' || tab === 'following' ? (
                        <section className="profile-users">
                            <div className="profile-users-header">
                                <UsersRound size={18} />

                                <h2>{tab === 'followers' ? 'Followers' : 'Following'}</h2>

                                {tab === 'following' && (
                                    <div className="profile-users-toggle">
                                        <Link
                                            to="?tab=following"
                                            className={account === 'clonvix' ? 'active' : ''}
                                            onClick={() => handleAccountChange('clonvix')}
                                        >
                                            Clonvix
                                        </Link>

                                        <Link
                                            to="?tab=following&account=github"
                                            className={account === 'github' ? 'active' : ''}
                                            onClick={() => handleAccountChange('github')}
                                        >
                                            GitHub
                                        </Link>
                                    </div>
                                )}

                                <button
                                    className="profile-users-back"
                                    onClick={() => handleTabChange('')}
                                >
                                    Back to profile
                                </button>
                            </div>

                            {connectionsLoading ? (
                                <div className="page-status">Loading connections...</div>
                            ) : connectionsError ? (
                                <div className="error-message">{connectionsError}</div>
                            ) : connections.length === 0 ? (
                                <div className="page-status">No {tab} yet.</div>
                            ) : (
                                <div className="profile-users-grid">
                                    {tab === 'followers' ? (
                                        (connections as ClonvixProfile[]).map(member => (
                                            <ClonvixUserCard
                                                key={member.id}
                                                user={member}
                                                currentUsername={profile.username}
                                            />
                                        ))
                                    ) : account === 'github' ? (
                                        (connections as GithubUser[]).map(member => (
                                            <UserCard key={member.login} user={member} />
                                        ))
                                    ) : (
                                        (connections as ClonvixProfile[]).map(member => (
                                            <ClonvixUserCard
                                                key={member.id}
                                                user={member}
                                                currentUsername={profile.username}
                                            />
                                        ))
                                    )}
                                </div>
                            )}

                            <Pagination
                                currentPage={currentPage}
                                totalPages={Math.ceil(totalCount / 20)}
                                onPageChange={handlePageChange}
                            />
                        </section>
                    ) : (
                        <section className="profile-repositories">
                            <div className="profile-repositories-header">
                                <BookBookmark size={18} />
                                <h2>Saved Repositories</h2>
                            </div>

                            <div className="saved-repositories">
                                {savedRepositoriesLoading ? (
                                    <div className="page-status">Loading saved repositories...</div>
                                ) : savedRepositoriesError ? (
                                    <div className="error-message">{savedRepositoriesError}</div>
                                ) : savedRepositories.length === 0 ? (
                                    <div className="page-status">No saved repositories yet.</div>
                                ) : (
                                    <div className="profile-repositories-grid">
                                        {savedRepositories.map(repo => (
                                            <div className="saved-repository-cards">
                                                <RepoCard key={repo.id} repo={repo} initialSaved onUnsave={(id) => setSavedRepositories(prev => prev.filter(repo => repo.id !== id))} />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>
                        )}
                </main>
            </div>
        </div>
    )
}

export default Profile
