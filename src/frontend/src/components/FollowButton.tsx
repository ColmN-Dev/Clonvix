import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router'

type Props = {
    username: string
    initialFollowing: boolean
    accountType?: 'clonvix' | 'github'
    onChange?: (following: boolean, followersCount: number) => void
}

const getCsrf = () => document.cookie.match(/csrftoken=([^;]+)/)?.[1] ?? ''

function FollowButton({ username, initialFollowing, accountType = 'clonvix', onChange }: Props) {
    const [following, setFollowing] = useState(initialFollowing)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const navigate = useNavigate()
    const location = useLocation()

    const endpoint = accountType === 'github'
        ? `/api/accounts/github/${encodeURIComponent(username)}/follow/`
        : `/api/accounts/members/${encodeURIComponent(username)}/follow/`

    const toggle = async () => {
        setLoading(true)
        setError('')

        try {
            const response = await fetch(endpoint, {
                    method: following ? 'DELETE' : 'POST',
                    credentials: 'include',
                    headers: { 'X-CSRFToken': getCsrf() },
                }
            )

            // If the user is not authenticated, redirect them to the login page
            if (response.status === 401) {
                navigate('/login', {
                    state: { from: location }
                })
                return
            }

            const data = await response.json()

            if (!response.ok) {
                setError(data.error ?? 'Something went wrong.')
                return
            }

            setFollowing(data.following)
            onChange?.(data.following, data.followers_count ?? 0)
        } catch {
            setError('Network error.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <button className="follow-button" onClick={toggle} disabled={loading}>
                {following ? 'Unfollow' : 'Follow'}
            </button>
            {error && <p role="alert">{error}</p>}
        </>
    )
}

export default FollowButton