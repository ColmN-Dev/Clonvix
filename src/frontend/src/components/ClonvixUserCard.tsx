
import { MapPin, UsersRound } from 'lucide-react'
import type { ClonvixProfile } from '../types/clonvix_profile'
import { Link } from 'react-router'
import { formatCount } from '../utils/formatCount'
import FollowButton from './FollowButton'

type ClonvixUserCardProps = {
    user: ClonvixProfile;
    currentUsername?: string;
};

// Display public Clonvix member information as a compact search result card.
function ClonvixUserCard({ user, currentUsername }: ClonvixUserCardProps) {

    // Redirect to the logged-in user's own profile when viewing their search result.
    const isOwnProfile = currentUsername?.toLowerCase() === user.username.toLowerCase();
    const profileLink = isOwnProfile ? '/profile' : `/members/${user.username}`;

    return (
        <article className="user-card">
            <div className="user-card-header">
                <img
                    className="user-card-avatar"
                    src={user.image}
                    alt={`${user.username} avatar`}
                />

                {user.display_name && (
                    <Link to={profileLink} className="user-display-name">
                        {user.display_name}
                    </Link>
                )}

                <Link to={profileLink}>
                    {user.username}
                </Link>

                {!isOwnProfile && (
                    <FollowButton
                        key={user.username}
                        username={user.username}
                        initialFollowing={user.is_following}
                        accountType="clonvix"
                    />
                )}
            </div>
            
            {user.bio && <p className="user-card-bio">{user.bio}</p>}

            <div className="user-card-footer">
                {user.location && (
                    <>
                    <span className="flex items-center gap-1 user-card-location">
                        <MapPin size={16} />
                        <span className="user-card-location-text">{user.location}</span>
                    </span>
                    <span>•</span>
                    </>
                )}

                <span className="flex items-center gap-1">
                    <UsersRound size={16} />
                    {formatCount(user.followers_count)}
                </span>
            </div>
        </article>
    )
}

export default ClonvixUserCard
