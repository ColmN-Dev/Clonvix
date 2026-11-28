
import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router'

export interface SaveRepositoryData {
    id: number
    full_name: string
    name: string
    owner_login: string
    description: string | null
    html_url: string
    stargazers_count: number
    forks_count: number
    language: string | null
    pushed_at: string | null
    topics: string[]
    owner: {
        login: string
        avatar_url: string
    }
}

type SaveButtonProps = {
    repository: SaveRepositoryData
    initialSaved?: boolean
    onUnsave?: (id: number) => void
}

const getCsrf = () => document.cookie.match(/csrftoken=([^;]+)/)?.[1] ?? ''

function SaveButton({ repository, initialSaved = false, onUnsave }: SaveButtonProps) {
    const [saved, setSaved] = useState(initialSaved)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const navigate = useNavigate()
    const location = useLocation()

    const toggleSave = async () => {
        setLoading(true)
        setError('')

        try {
            const response = await fetch(
                `/api/accounts/saved-repositories/${repository.id}/`,
                {
                    method: saved ? 'DELETE' : 'POST',
                    credentials: 'include',
                    headers: {
                        'X-CSRFToken': getCsrf(),
                        ...(saved ? {} : { 'Content-Type': 'application/json' }),
                    },
                    ...(!saved && {
                        body: JSON.stringify(repository),
                    }),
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

            setSaved(data.saved)

            if (!data.saved) {
                onUnsave?.(repository.id)
            }

            } catch (error) {
                console.error('Save repository error:', error)
                setError(error instanceof Error ? error.message : 'Unknown error.')
            } finally {
                
            setLoading(false)
        }
    }

    return (
        <>
            <button
                className="save-button"
                onClick={toggleSave}
                disabled={loading}
                aria-pressed={saved}
            >
                {loading ? 'Saving...' : saved ? 'Saved' : 'Save'}
            </button>
            {error && <p role="alert">{error}</p>}
        </>
    )
}

export default SaveButton
