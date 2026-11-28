import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams, Link } from 'react-router'
import type { ClonvixProfile as ClonvixProfileType } from '../types/clonvix_profile'
import type { GithubUser } from '../types/github_profile'
import { MapPin, Link as LinkIcon, UsersRound, BookBookmark } from 'lucide-react'
import { socialIcons } from '../utils/socialIcons'
import { formatCount } from '../utils/formatCount'
import FollowButton from '../components/FollowButton'
import UserCard from '../components/UserCard'
import ClonvixUserCard from '../components/ClonvixUserCard'
import Pagination from '../components/Pagination'
import RepoCard from '../components/RepoCard'
import type { Repo } from '../components/RepoCard'

type ClonvixProfileProps = {
    user: { id: number; email: string; username: string } | null
}

function ClonvixProfile({ user }: ClonvixProfileProps) {
    
    // State variables for Clonvix member profile, loading status, and error messages
    const { username } = useParams()
    const [profile, setProfile] = useState<ClonvixProfileType | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const isOwnProfile = user?.username.toLowerCase() === profile?.username.toLowerCase()
    const [searchParams, setSearchParams] = useSearchParams()
    const tab = searchParams.get('tab') ?? ''
    const account = searchParams.get('account') ?? 'clonvix'
    const currentPage = Math.max(1, Number(searchParams.get('page')) || 1)
    const [connections, setConnections] = useState<ClonvixProfileType[] | GithubUser[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [connectionsLoading, setConnectionsLoading] = useState(false)
    const [connectionsError, setConnectionsError] = useState('')
    const [savedRepositories, setSavedRepositories] = useState<Repo[]>([])
    const [savedRepositoriesLoading, setSavedRepositoriesLoading] = useState(false)
    const [savedRepositoriesError, setSavedRepositoriesError] = useState('')
    const [viewerSavedRepositories, setViewerSavedRepositories] = useState<Repo[]>([])

    // Handle page changes for pagination of followers/following lists
    const handlePageChange = useCallback((page: number) => {
        const params = new URLSearchParams(searchParams)
        params.set('page', String(page))
        setSearchParams(params)
    }, [searchParams, setSearchParams])

    // Handle tab changes for switching between followers and following lists
    const handleTabChange = (nextTab: string) => {
        setConnections([])
        setTotalCount(0)
        setConnectionsError('')
        setSearchParams(nextTab ? { tab: nextTab } : {})
    }

    // Handle account type changes for switching between Clonvix and GitHub following lists
    const handleAccountChange = (nextAccount: 'clonvix' | 'github') => {
        setConnections([])
        setTotalCount(0)
        setConnectionsError('')
        setSearchParams(nextAccount === 'github'
            ? { tab: 'following', account: 'github' }
            : { tab: 'following' }
        )
    }

    // Update the document title when the profile changes
    useEffect(() => {
        document.title = `${username || 'Member'} | Clonvix`
    }, [username])

    useEffect(() => {
        const controller = new AbortController()

        // Fetch the Clonvix member profile data from the backend API
        const fetchProfile = async () => {
            try {
                setLoading(true)
                setError('')
                setProfile(null)

                const response = await fetch(
                    `/api/accounts/members/${encodeURIComponent(username ?? '')}/`,
                    { signal: controller.signal }
                )

                if (!response.ok) {
                    throw new Error(
                        response.status === 404
                            ? 'Member not found.'
                            : 'Failed to fetch member profile.'
                    )
                }

                const data: ClonvixProfileType = await response.json()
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
    }, [username])

    useEffect(() => {
        if (!profile || tab === 'followers' || tab === 'following') return

        const controller = new AbortController()

        async function fetchSavedRepositories() {
            try {
                setSavedRepositoriesLoading(true)
                setSavedRepositoriesError('')

                const response = await fetch(
                    `/api/accounts/members/${encodeURIComponent(username ?? '')}/saved-repositories/`,
                    { signal: controller.signal }
                )

                if (!response.ok) throw new Error('Failed to fetch saved repositories.')

                const data = await response.json()
                setSavedRepositories(data)
            } catch (error) {
                if (error instanceof Error && error.name !== 'AbortError') {
                    setSavedRepositoriesError(error.message)
                }
            } finally {
                if (!controller.signal.aborted) setSavedRepositoriesLoading(false)
            }
        }

        fetchSavedRepositories()

        return () => controller.abort()
    }, [username, profile, tab])

    useEffect(() => {
        if (!user) return

        async function fetchViewerSavedRepositories() {
            try {
                const response = await fetch('/api/accounts/saved-repositories/', {
                    credentials: 'include'
                })

                if (!response.ok) return

                const data = await response.json()
                setViewerSavedRepositories(data)
            } catch (error) {
                console.error('Could not fetch viewer saved repositories:', error)
            }
        }

        fetchViewerSavedRepositories()
    }, [user])

    useEffect(() => {
        if (tab !== 'followers' && tab !== 'following') return

        const controller = new AbortController()

        // Fetch the followers or following list based on the current tab and account type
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
                    `/api/accounts/members/${encodeURIComponent(username ?? '')}/${tab}/?${params}`,
                    { signal: controller.signal }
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

    }, [username, tab, account, currentPage])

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

                    {user && !isOwnProfile && (
                        <FollowButton
                            key={profile.username}
                            username={profile.username}
                            initialFollowing={profile.is_following}
                            onChange={(following, count) =>
                                setProfile((currentProfile) =>
                                    currentProfile ? { ...currentProfile, is_following: following, followers_count: count } : currentProfile
                                )
                            }
                        />
                    )}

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
                                        (connections as ClonvixProfileType[]).map(member => (
                                            <ClonvixUserCard
                                                key={member.id}
                                                user={member}
                                                currentUsername={user?.username}
                                            />
                                        ))
                                    ) : account === 'github' ? (
                                        (connections as GithubUser[]).map(member => (
                                            <UserCard key={member.login} user={member} />
                                        ))
                                    ) : (
                                        (connections as ClonvixProfileType[]).map(member => (
                                            <ClonvixUserCard
                                                key={member.id}
                                                user={member}
                                                currentUsername={user?.username}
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
                                            <div className="saved-repository-cards" key={repo.id}>
                                                <RepoCard repo={repo} initialSaved={Boolean(user) && viewerSavedRepositories.some(saved => saved.id === repo.id)} />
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

export default ClonvixProfile