from rest_framework import serializers
from .models import Profile
from django.contrib.auth import get_user_model

User = get_user_model()

# Serializer for the Profile model
class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = ['username', 'display_name', 'bio', 'image', 'location', 'website', 'social_links', 'followers_count', 'following_count']
        
    def get_followers_count(self, obj):
        return obj.user.follower_set.filter(follower__is_active=True).count()

    def get_following_count(self, obj):
        clonvix_count = obj.user.following_set.filter(following__is_active=True).count()
        github_count = obj.user.github_following_set.count()
        return clonvix_count + github_count
    
    # Limit social links to a maximum of four
    def validate_social_links(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Social links must be a list.")

        if len(value) > 4:
            raise serializers.ValidationError("You can add a maximum of 4 social links.")

        return value
    
    # Serializer field for the image URL
    image = serializers.ImageField(required=False)
    
    # Override the to_representation method to include the image URL in the serialized data
    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['image'] = instance.image.url if instance.image else ''
        return data
    
# Serializer for publicly accessible Clonvix member profiles
class PublicMemberSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(source='profile.display_name', read_only=True)
    image = serializers.SerializerMethodField()
    bio = serializers.CharField(source='profile.bio', read_only=True)
    location = serializers.CharField(source='profile.location', read_only=True)
    website = serializers.URLField(source='profile.website', read_only=True)
    social_links = serializers.JSONField(source='profile.social_links', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'display_name', 'image', 'bio', 'location', 'website', 'social_links', 'is_following', 'followers_count', 'following_count']

    def get_image(self, obj):
        return obj.profile.image.url if obj.profile.image else ''
    
    # Serializer method fields for following status and counts
    is_following = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()

    # Check if the current user is following the member
    def get_is_following(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.follower_set.filter(follower=request.user).exists()

    # Get the count of followers and following for the member
    def get_followers_count(self, obj):
        return obj.follower_set.filter(follower__is_active=True).count()

    def get_following_count(self, obj):
        clonvix_count = obj.following_set.filter(following__is_active=True).count()
        github_count = obj.github_following_set.count()
        return clonvix_count + github_count