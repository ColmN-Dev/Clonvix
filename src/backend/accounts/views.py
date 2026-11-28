import json
import os
from django.contrib.auth import get_user_model, authenticate, login
from django.contrib.auth import logout as auth_logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.http import JsonResponse
from django.views.decorators.http import require_POST, require_GET, require_http_methods
from django.views.decorators.csrf import ensure_csrf_cookie
from .models import Profile, UsernameChangeLog, ClonvixFollow, GitHubFollow, SavedRepository
from .serializers import ProfileSerializer
from django.http.multipartparser import MultiPartParser
from django.contrib.auth import update_session_auth_hash
from django.db import transaction, IntegrityError
from django.core import signing
from django.core.validators import validate_email
from django.conf import settings
from django.utils.html import escape
from .email_utils import send_email
import cloudinary.uploader
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.shortcuts import get_object_or_404
from .serializers import ProfileSerializer, PublicMemberSerializer
from django.db.models import Q
from django.core.paginator import Paginator
import requests
from github.services import cached_github_profile

User = get_user_model()

# Define the page size for pagination in member connections view
PAGE_SIZE = 20

@ensure_csrf_cookie
def csrf_token_view(request):
    """View to set the CSRF cookie."""
    return JsonResponse({'message': 'CSRF cookie set.'})

@require_POST
def signup_view(request):
    """View to handle user signup."""
    try:
        data = json.loads(request.body)

        email = data.get('email', '').strip().lower()
        username = data.get('username', '').strip()
        password = data.get('password', '')
        confirmPassword = data.get('confirmPassword', '')

        if not email or not username or not password or not confirmPassword:
            return JsonResponse({'error': 'All fields are required.'}, status=400)
        
        if password != confirmPassword:
            return JsonResponse({'error': 'Passwords do not match.'}, status=400)

        if User.objects.filter(email=email).exists():
            return JsonResponse({'error': 'An account with this email already exists.'}, status=400)

        if User.objects.filter(username=username).exists():
            return JsonResponse({'error': 'This username is already taken.'}, status=400)

        try:
            validate_password(password)
        except ValidationError as error:
            return JsonResponse({'errors': error.messages}, status=400)

        user = User.objects.create_user(email=email, username=username, password=password)

        return JsonResponse({
            'message': 'Account created successfully.',
            'user': {
                'id': user.id,
                'email': user.email,
                'username': user.username,
            }
        }, status=201)

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    
@require_POST
def login_view(request):
    """View to handle user login."""
    try:
        data = json.loads(request.body)
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')

        if not email or not password:
            return JsonResponse({'error': 'Email and password are required.'}, status=400)

        user = authenticate(request, email=email, password=password)

        if user is None:
            return JsonResponse({'error': 'Invalid email or password.'}, status=401)

        login(request, user)

        return JsonResponse({
            'message': 'Logged in successfully.',
            'user': {
                'id': user.id,
                'email': user.email,
                'username': user.username
            }
        })

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    
@require_POST
def password_reset_request_view(request):
    """Send a password reset email to the requested email address."""
    try:
        data = json.loads(request.body)
        email = data.get('email', '').strip().lower()

        if not email:
            return JsonResponse({'error': 'Email address is required.'}, status=400)

        user = User.objects.filter(email__iexact=email, is_active=True).first()

        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)

            reset_url = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}"

            html_content = f"""
                <h2>Reset your Clonvix password</h2>
                <p>We received a request to reset your password.</p>
                <p>Click the link below to choose a new password:</p>
                <a href="{escape(reset_url)}">Reset password</a>
                <p>This link will expire after a limited period.</p>
                <p>If you didn't request a password reset, you can ignore this email.</p>
            """

            try:
                send_email(user.email, 'Reset your Clonvix password', html_content)
            except Exception:
                # Log the failure without revealing whether the email exists.
                import logging
                logging.exception('Failed to send password reset email.')

        return JsonResponse({
            'message': 'If an account exists with that email address, a password reset link has been sent.'
        })

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    
@require_POST
def password_reset_confirm_view(request):
    """Validate a password reset token and update the user's password."""
    try:
        data = json.loads(request.body)

        uid = data.get('uid', '')
        token = data.get('token', '')
        new_password = data.get('new_password', '')
        confirm_password = data.get('confirm_password', '')

        if not uid or not token or not new_password or not confirm_password:
            return JsonResponse({'error': 'All fields are required.'}, status=400)

        if new_password != confirm_password:
            return JsonResponse({'error': 'Passwords do not match.'}, status=400)

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except (ValueError, TypeError, OverflowError, User.DoesNotExist):
            return JsonResponse({'error': 'Invalid or expired password reset link.'}, status=400)

        if not default_token_generator.check_token(user, token):
            return JsonResponse({'error': 'Invalid or expired password reset link.'}, status=400)
        
        if user.check_password(new_password):
            return JsonResponse({'error': 'New password must not be the same as your current password.'}, status=400)

        try:
            validate_password(new_password, user=user)
        except ValidationError as error:
            return JsonResponse({'errors': error.messages}, status=400)

        user.set_password(new_password)
        user.save(update_fields=['password'])

        return JsonResponse({
            'message': 'Your password has been reset successfully.'
        })

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    
@require_GET
def current_user_view(request):
    """View to retrieve the currently authenticated user's information."""
    if not request.user.is_authenticated:
        return JsonResponse({'authenticated': False})

    return JsonResponse({
        'authenticated': True,
        'user': {
            'id': request.user.id,
            'email': request.user.email,
            'username': request.user.username
        }
    })
    
@require_http_methods(['GET', 'PATCH'])
def profile_view(request):
    """View to handle profile retrieval and updates."""
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required.'}, status=401)

    profile = Profile.objects.get(user=request.user)
    
    if request.method == 'GET':
        serializer = ProfileSerializer(profile)
        return JsonResponse(serializer.data)

    # Handle PATCH request for updating profile
    if request.method == 'PATCH':
        
        if request.content_type.startswith('multipart/form-data'):
            # Use MultiPartParser to handle multipart/form-data requests
            parser = MultiPartParser(request.META, request, request.upload_handlers, request.encoding)
            post_data, files = parser.parse()

            data = post_data.copy()
            if 'image' in files:
                data['image'] = files['image']
        else:
            try:
                data = json.loads(request.body)
            except json.JSONDecodeError:
                return JsonResponse({'error': 'Invalid JSON.'}, status=400)

        serializer = ProfileSerializer(profile, data=data, partial=True)

        if serializer.is_valid():
            serializer.save()
            return JsonResponse(serializer.data)

        return JsonResponse(serializer.errors, status=400)
    
@require_POST
def logout_view(request):
    """View to handle user logout."""
    auth_logout(request)
    return JsonResponse({'message': 'Logged out successfully.'})

@require_POST
def change_password_view(request):
    """View to handle password change requests."""
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required.'}, status=401)

    try:
        data = json.loads(request.body)
        current_password = data.get('current_password', '')
        new_password = data.get('new_password', '')
        confirm_new_password = data.get('confirm_new_password', '')

        if not current_password or not new_password or not confirm_new_password:
            return JsonResponse({'error': 'All fields are required.'}, status=400)

        if new_password != confirm_new_password:
            return JsonResponse({'error': 'New passwords do not match.'}, status=400)

        user = request.user

        if not user.check_password(current_password):
            return JsonResponse({'error': 'Current password is incorrect.'}, status=400)
        
        if user.check_password(new_password):
            return JsonResponse({'error': 'Your new password must be different from your current password.'}, status=400)

        try:
            validate_password(new_password, user=user)
        except ValidationError as error:
            return JsonResponse({'errors': error.messages}, status=400)

        user.set_password(new_password)
        update_session_auth_hash(request, user)
        user.save()

        return JsonResponse({'message': 'Password changed successfully.'})

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    
@require_POST
def change_username_view(request):
    """View to handle username change requests."""
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required.'}, status=401)

    try:
        data = json.loads(request.body)
        new_username = data.get('username', '').strip()

        if not new_username:
            return JsonResponse({'error': 'Username is required.'}, status=400)

        user = request.user

        if new_username.lower() == user.username.lower():
            return JsonResponse({'error': 'Usernames cannot be the same.'}, status=400)

        if User.objects.filter(username__iexact=new_username).exists():
            return JsonResponse({'error': 'Username already exists.'}, status=400)

        if UsernameChangeLog.objects.filter(old_username__iexact=new_username).exists():
            return JsonResponse({'error': 'This username is unavailable and cannot be reclaimed.'}, status=400)

        try:
            with transaction.atomic():
                UsernameChangeLog.objects.create(user=user, old_username=user.username)
                user.username = new_username
                user.save(update_fields=['username'])
        
        except IntegrityError:
            return JsonResponse({'error': 'Username unavailable.'}, status=400)

        return JsonResponse({
            'message': 'Username changed successfully.',
            'username': user.username
        })

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    
@require_POST
def change_email_view(request):
    """View to handle email change requests. Sends a verification email to the new address."""
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required.'}, status=401)

    try:
        data = json.loads(request.body)
        new_email = data.get('email', '').strip().lower()

        if not new_email:
            return JsonResponse({'error': 'Email is required.'}, status=400)

        try:
            validate_email(new_email)
        except ValidationError:
            return JsonResponse({'error': 'Enter a valid email address.'}, status=400)

        user = request.user

        if new_email == user.email.lower():
            return JsonResponse({'error': 'New email cannot be the same as your current email.'}, status=400)

        if User.objects.filter(email__iexact=new_email).exists():
            return JsonResponse({'error': 'An account with this email already exists.'}, status=400)

        token = signing.dumps({
            'user_id': user.id,
            'new_email': new_email,
            'old_email': user.email
        }, salt='accounts.email_change')

        verification_url = f"{settings.FRONTEND_URL}/verify-email-change/{token}"

        html_content = f"""
            <h2>Confirm your Clonvix email change</h2>
            <p>You requested to change your account email address.</p>
            <p>Click the link below to confirm this change:</p>
            <a href="{escape(verification_url)}">Verify email address</a>
            <p>This link expires in one hour.</p>
            <p>If you didn't request this change, you can ignore this email.</p>
        """

        send_email(new_email, 'Confirm your Clonvix email change', html_content)

        return JsonResponse({
            'message': 'Verification email sent. Please check your inbox.'
        })

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    except Exception:
        return JsonResponse({'error': 'Unable to send verification email. Please try again.'}, status=500)
    
@require_POST
def verify_email_change_view(request):
    """View to handle email change verification via token."""
    try:
        data = json.loads(request.body)
        token = data.get('token', '')

        if not token:
            return JsonResponse({'error': 'Verification token is required.'}, status=400)

        try:
            payload = signing.loads(token, salt='accounts.email_change', max_age=3600)
        except signing.SignatureExpired:
            return JsonResponse({'error': 'This verification link has expired.'}, status=400)
        except signing.BadSignature:
            return JsonResponse({'error': 'Invalid verification link.'}, status=400)

        user = User.objects.filter(id=payload['user_id']).first()

        if not user or user.email.lower() != payload['old_email'].lower():
            return JsonResponse({'error': 'This verification link is no longer valid.'}, status=400)

        new_email = payload['new_email']

        if User.objects.filter(email__iexact=new_email).exclude(id=user.id).exists():
            return JsonResponse({'error': 'This email address is already in use.'}, status=400)

        user.email = new_email
        user.save(update_fields=['email'])

        return JsonResponse({'message': 'Email address changed successfully.'})

    except (json.JSONDecodeError, KeyError, TypeError):
        return JsonResponse({'error': 'Invalid verification request.'}, status=400)
    
@require_POST
def delete_account_view(request):
    """Delete the logged-in user's account after confirming their password."""
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required.'}, status=401)

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)

    if not isinstance(data, dict):
        return JsonResponse({'error': 'Invalid request data.'}, status=400)
    
    password = data.get('password', '')
    
    if not isinstance(password, str) or not password:
        return JsonResponse({'error': 'Password is required.'}, status=400)

    user = request.user
    
    if not user.check_password(password):
        return JsonResponse({'error': 'Password is incorrect.'}, status=400)
    
    public_id = None

    try:
        public_id = user.profile.image.public_id
    except Exception:
        pass  # A Cloudinary problem must not stop the account being deleted.

    auth_logout(request)
    user.delete()
    
    # Remove the uploaded image after successful account deletion.
    if public_id and not public_id.startswith('default'):
        try:
            cloudinary.uploader.destroy(public_id)
        except Exception:
            pass
    
    return JsonResponse({'message': 'Account deleted successfully.'})



# =====================================
# Public Member Views
# =====================================

@require_GET
def search_members_view(request):
    """View to search for Clonvix members."""
    query = request.GET.get('q', '').strip()
    page = request.GET.get('page', 1)
    sort = request.GET.get('sort', '')
    order = request.GET.get('order', 'desc')

    if not query:
        return JsonResponse({'total_count': 0, 'items': []})

    members = User.objects.filter(is_active=True).filter(Q(username__icontains=query) | Q(profile__display_name__icontains=query)).select_related('profile')
    
    # Sort members based on their join date if requested
    if sort == 'joined':
        members = members.order_by('date_joined' if order == 'asc' else '-date_joined')
    else:
        members = members.order_by('username')
    
    paginator = Paginator(members, 10)
    page_obj = paginator.get_page(page)
    serializer = PublicMemberSerializer(page_obj.object_list, many=True, context={'request': request})

    return JsonResponse({
        'total_count': paginator.count,
        'items': serializer.data
    })

@require_GET
def public_member_view(request, username):
    """Retrieve public profile information for a specific Clonvix member by username."""
    user = get_object_or_404(User.objects.select_related('profile'), username__iexact=username, is_active=True)

    serializer = PublicMemberSerializer(user, context={'request': request})

    return JsonResponse(serializer.data)

@require_http_methods(['POST', 'DELETE'])
def follow_view(request, username):
    """View to follow or unfollow a Clonvix member."""
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required.'}, status=401)

    try:
        target = User.objects.get(username__iexact=username, is_active=True)
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found.'}, status=404)

    if target == request.user:
        return JsonResponse({'error': 'You cannot follow yourself.'}, status=400)

    if request.method == 'POST':
        _, created = ClonvixFollow.objects.get_or_create(follower=request.user, following=target)
        following = True
        status = 201 if created else 200
    else:
        ClonvixFollow.objects.filter(follower=request.user, following=target).delete()
        following = False
        status = 200

    return JsonResponse(
        {'following': following, 'followers_count': target.follower_set.filter(follower__is_active=True).count()},
        status=status,
    )

@require_http_methods(['POST', 'DELETE'])
def github_follow_view(request, username):
    """View to follow or unfollow a GitHub developer."""
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required.'}, status=401)

    if request.method == 'POST':
        _, created = GitHubFollow.objects.get_or_create(follower=request.user, github_username=username)
        following = True
        status = 201 if created else 200
    else:
        GitHubFollow.objects.filter(follower=request.user, github_username__iexact=username).delete()
        following = False
        status = 200

    return JsonResponse({'following': following}, status=status)


@require_GET
def member_connections_view(request, username, relationship):
    """View to handle requests for a Clonvix member's followers or following."""
    member = get_object_or_404(User, username__iexact=username, is_active=True)

    # Ensure valid pagination parameters
    try:
        page = int(request.GET.get("page", 1))
        if page < 1:
            page = 1
    except (ValueError, TypeError):
        page = 1

    # Account type for following only
    account = request.GET.get("account", "clonvix")

    if relationship not in ('followers', 'following'):
        return JsonResponse({'error': 'Invalid relationship.'}, status=400)

    if relationship == "following" and account == "github":
        queryset = GitHubFollow.objects.filter(follower=member).order_by("-created_at", "-id")
        total_count = queryset.count()
        rows = queryset[(page - 1) * PAGE_SIZE:page * PAGE_SIZE]

        data = []
        for row in rows:
            try:
                profile = cached_github_profile(row.github_username)
                profile["is_following"] = GitHubFollow.objects.filter(follower=request.user, github_username__iexact=row.github_username).exists()
                data.append(profile)
            except requests.RequestException:
                continue

        return JsonResponse({'total_count': total_count, 'items': data})

    if relationship == "following":
        queryset = ClonvixFollow.objects.filter(
            follower=member,
            following__is_active=True
        ).select_related("following__profile").order_by("-created_at", "-id")
        total_count = queryset.count()
        rows = queryset[(page - 1) * PAGE_SIZE:page * PAGE_SIZE]
        users = [row.following for row in rows]
    else:
        queryset = ClonvixFollow.objects.filter(
            following=member,
            follower__is_active=True
        ).select_related("follower__profile").order_by("-created_at", "-id")
        total_count = queryset.count()
        rows = queryset[(page - 1) * PAGE_SIZE:page * PAGE_SIZE]
        users = [row.follower for row in rows]

    serializer = PublicMemberSerializer(users, many=True, context={"request": request})

    return JsonResponse({
        'total_count': total_count,
        'items': serializer.data
    })
    
    
# =====================================
# Saved Repositories Views
# =====================================

@require_http_methods(["POST", "DELETE"])
def saved_repository_view(request, github_id):
    """Save or remove a GitHub repository from a user's library."""

    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    if request.method == "POST":
        try:
            data = json.loads(request.body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            return JsonResponse({"error": "Invalid request data."}, status=400)

        required_fields = ["name", "full_name", "html_url"]

        if any(not data.get(field) for field in required_fields) or not isinstance(data.get("owner"), dict):
            return JsonResponse({"error": "Missing repository information."}, status=400)

        owner = data["owner"]

        if not owner.get("login"):
            return JsonResponse({"error": "Missing repository owner."}, status=400)

        repository, created = SavedRepository.objects.get_or_create(
            user=request.user,
            github_id=github_id,
            defaults={
                "owner_login": owner["login"],
                "name": data["name"],
                "full_name": data["full_name"],
                "description": data.get("description"),
                "html_url": data["html_url"],
                "stargazers_count": data.get("stargazers_count", 0),
                "forks_count": data.get("forks_count", 0),
                "language": data.get("language"),
                "pushed_at": data.get("pushed_at"),
                "topics": data.get("topics", []),
                "owner_avatar_url": data["owner"].get("avatar_url"),
            }
        )

        return JsonResponse({
            "saved": True,
            "created": created,
        }, status=201 if created else 200)

    deleted, _ = SavedRepository.objects.filter(user=request.user, github_id=github_id).delete()

    return JsonResponse({
        "saved": False,
        "deleted": deleted > 0,
    })

@require_GET
def saved_repositories_view(request):
    """Retrieve the authenticated user's saved repositories."""

    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    repositories = SavedRepository.objects.filter(user=request.user)

    data = [
        {
            "id": repo.github_id,
            "full_name": repo.full_name,
            "name": repo.name,
            "owner_login": repo.owner_login,
            "description": repo.description,
            "html_url": repo.html_url,
            "stargazers_count": repo.stargazers_count,
            "forks_count": repo.forks_count,
            "language": repo.language,
            "pushed_at": repo.pushed_at.isoformat() if repo.pushed_at else None,
            "topics": repo.topics,
            "owner": {
                "login": repo.owner_login,
                "avatar_url": repo.owner_avatar_url,
            },
        }
        for repo in repositories
    ]

    return JsonResponse(data, safe=False)

@require_GET
def member_saved_repositories_view(request, username):
    """Retrieve a Clonvix member's public saved repositories."""

    member = get_object_or_404(User, username__iexact=username)

    repositories = SavedRepository.objects.filter(user=member)

    data = [
        {
            "id": repo.github_id,
            "full_name": repo.full_name,
            "name": repo.name,
            "owner_login": repo.owner_login,
            "description": repo.description,
            "html_url": repo.html_url,
            "stargazers_count": repo.stargazers_count,
            "forks_count": repo.forks_count,
            "language": repo.language,
            "pushed_at": repo.pushed_at.isoformat() if repo.pushed_at else None,
            "topics": repo.topics,
            "owner": {
                "login": repo.owner_login,
                "avatar_url": repo.owner_avatar_url,
            },
        }
        for repo in repositories
    ]

    return JsonResponse(data, safe=False)


# =====================================
# Contact Form View
# =====================================

@require_POST
def contact(request):
    try:
        data = json.loads(request.body)

        name = data.get('name', '').strip()
        email = data.get('email', '').strip()
        message = data.get('message', '').strip()

        if not name or not email or not message:
            return JsonResponse({'error': 'All fields are required.'}, status=400)

        if len(name) > 100 or len(email) > 254 or len(message) > 5000:
            return JsonResponse({'error': 'Input exceeds the allowed length.'}, status=400)

        validate_email(email)

        html_content = f"""
            <h2>New Clonvix Contact Message</h2>
            <p><strong>Name:</strong> {escape(name)}</p>
            <p><strong>Email:</strong> {escape(email)}</p>
            <p><strong>Message:</strong></p>
            <p>{escape(message).replace('\n', '<br>')}</p>
        """

        send_email(
            to_email=os.getenv('CONTACT_EMAIL'),
            subject=f'Clonvix Contact: {name}',
            html_content=html_content,
            reply_to=email
        )

        return JsonResponse({'message': 'Your message has been sent successfully.'})

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid request data.'}, status=400)

    except ValidationError:
        return JsonResponse({'error': 'Please provide a valid email address.'}, status=400)

    except Exception:
        return JsonResponse({'error': 'Unable to send your message. Please try again later.'}, status=500)