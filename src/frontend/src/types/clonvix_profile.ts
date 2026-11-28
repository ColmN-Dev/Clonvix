export interface ClonvixProfile {
    id: number;
    username: string;
    display_name: string;
    is_following: boolean
    followers_count: number
    following_count: number
    bio: string;
    image: string;
    location: string;
    website: string;
    social_links: SocialLink[];
}

export interface SocialLink {
    provider: string;
    url: string;
}