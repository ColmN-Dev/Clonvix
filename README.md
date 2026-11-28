<div align="center">

  <img src="docs/images/clonvix-logo.png" alt="Clonvix logo" width="150">

  <h1>Clonvix</h1>

  <p>
    <strong>A full-stack web application combining a personal developer portfolio
    with a GitHub repository explorer.</strong>
  </p>

  <p>
    <strong>Discover public repositories and developers, save your favourite projects and
    follow other developers — all in one place.</strong>
  </p>

<p>
    <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
    <img src="https://img.shields.io/badge/Django-092E20?style=for-the-badge&logo=django&logoColor=white" alt="Django">
    <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
    <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
    <img src="https://img.shields.io/badge/Render-000000?style=for-the-badge&logo=render&logoColor=white" alt="Render">
    <a href="https://clonvix.onrender.com">
        <img src="https://img.shields.io/badge/Live%20Demo-Visit%20Clonvix-a3e635?style=for-the-badge" alt="Live Demo">
    </a>
</p>

  <p>
    <a href="https://github.com/ColmN-Dev/Clonvix/blob/main/docs/documentation.md">Documentation</a>
    &nbsp;•&nbsp;
    <a href="https://github.com/ColmN-Dev/Clonvix">GitHub Repository</a>
    &nbsp;•&nbsp;
    <a href="https://github.com/ColmN-Dev/">Developer</a>
  </p>

  <hr>

  <p>
    <a href="#features">Features</a> •
    <a href="#technology-stack">Technology Stack</a> •
    <a href="#latest-release">Latest Release</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#running-the-application">Running the Application</a> •
    <a href="#deployment">Deployment</a> •
    <a href="#project-structure">Project Structure</a> •
    <a href="#documentation">Documentation</a> •
    <a href="#roadmap">Roadmap</a>
  </p>


  <h1>Screenshots</h1>

</div>

  <br>

  <div align="center">
      <img src="docs/images/homepage-v8-dark.png" alt="Clonvix home page" width="100%">
      <br><br>
      <img src="docs/images/search-results-v7.png" alt="Clonvix search results page" width="100%">
      <br><br>
      <img src="docs/images/repository-detail-v3.png" alt="Clonvix repository detail page" width="100%">
      <br><br>
      <img src="docs/images/github-profile-v4.png" alt="Clonvix github profile page" width="100%">
  </div>
  
  <br>


## Features

### Implemented

- Full-stack application built with Django REST Framework and React, deployed on Render.
- Responsive interface with light, dark and system theme options.
- GitHub repository, user and topic search using the GitHub REST API.
- Repository search with language filtering, sorting and pagination.
- Dedicated topic landing and detail pages for discovering repositories.
- GitHub user and organisation profile pages displaying profile information, social links and statistics.
- Profile pages with repository listings, README previews, and Followers and Following views for users, including organisation follower support.
- Repository detail pages displaying metadata, README content, latest release information, deployments, contributors, language statistics and repository files.
- Trending repositories ranked by historical star growth, with daily, weekly and monthly views.
- Backend integration with server-side caching to reduce GitHub API requests.
- PostgreSQL-backed daily repository star snapshots.
- Automated GitHub Actions workflows for backend testing and frontend quality checks.
- User registration, login and session-based authentication.
- Protected routes and global authentication state management.
- Profile editing, including profile images and social links.
- Account settings with username, email and password management.
- Email verification and password-reset functionality using Brevo.
- Account deletion with password confirmation and Cloudinary image cleanup.
- Saved repositories, allowing users to build and manage their own repository collections.
- Clonvix member discovery with public profiles, follower and following lists, and pagination.
- Automated tests covering authentication, profiles and account management.
- Added custom 404 and 500 error pages to improve application error handling.
- Implemented dedicated About and Contact pages to provide project information and a way for users to get in touch.
- Integrated contact form email delivery through Brevo, including input validation and user feedback.

### Planned

- GitHub account connection and OAuth login.
- Further accessibility, testing and responsive improvements.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS v4 |
| Backend | Python, Django, Django REST Framework |
| Database | PostgreSQL, Neon |
| Caching | Redis, Upstash |
| External services | GitHub REST API, Cloudinary, Brevo |
| Deployment | Render, gunicorn, WhiteNoise |
| CI/CD | GitHub Actions |
| Development | Git, GitHub, Layerbase |

## Latest Release

**[v1.0.0 — Platform Refinement & Finalisation](https://github.com/ColmN-Dev/Clonvix/releases/tag/v1.0.0)**

Marks the first official release of Clonvix, bringing together its core functionality as a full-stack developer portfolio and GitHub exploration platform, with final refinements to the user experience, error handling and supporting pages.

See the [full release notes](https://github.com/ColmN-Dev/Clonvix/releases/tag/v1.0.0) for details.

## Getting started

### Prerequisites

Install the following before starting development:

- Python 3.14 or later
- Node.js and npm
- PostgreSQL, or access to a PostgreSQL database such as Neon
- Redis, or access to a Redis instance
- Git

### Clone the repository

```bash
git clone https://github.com/ColmN-Dev/Clonvix.git
cd Clonvix
```

### Set up the backend

From the repository root:

```bash
cd src/backend
python -m venv .venv
```

Activate the virtual environment:

```bash
# Windows PowerShell
.venv\Scripts\Activate.ps1

# macOS/Linux
source .venv/bin/activate
```

Install the Python dependencies:

```bash
python -m pip install -r requirements.txt
```

Create a `.env` file in the project root with the values needed for local development:

```env
DEBUG=True
SECRET_KEY=replace-with-a-local-development-key
DATABASE_URL=postgresql://username:password@localhost:5432/database_name
REDIS_URL=replace-with-your-redis-connection-url
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
GITHUB_API_TOKEN=replace-with-a-github-personal-access-token
BREVO_API_KEY=replace-with-your-brevo-api-key
BREVO_SENDER_EMAIL=email-for-sending-transactional-emails
CONTACT_EMAIL=email-used-for-the-contact-page
```

The database URL can be replaced with a Neon connection string when using a hosted PostgreSQL database. Set `DB_SSL=True` if the host requires SSL and the connection string does not already include it.

`REDIS_URL` should point to your Redis instance. Clonvix uses Redis as Django's cache backend for GitHub API responses, including repository, user and topic search results, user profiles, repository READMEs, follower/following data, and Trending results.

`GITHUB_API_TOKEN` is a GitHub personal access token used to authenticate API requests. Read-only access to public repository data is sufficient. Without a token, GitHub applies lower API rate limits.

Apply the database migrations:

```bash
python manage.py migrate
```

### Set up the frontend

From the repository root:

```bash
cd src/frontend
npm install
```

## Running the application

### Start the development environment

From the repository root, run the appropriate script for your environment:

**Windows PowerShell:**

```powershell
.\dev.ps1
```

**macOS/Linux or Windows Git Bash:**

```bash
./dev.sh
```

Both scripts automatically activate the Python virtual environment, clean up repository snapshots older than 30 days, collect the latest snapshots, and start both development servers.

The backend will be available at `http://127.0.0.1:8000/`. A quick check that it is running is `http://127.0.0.1:8000/api/status/`.

The frontend will be available at the local URL shown by Vite, normally `http://localhost:5173/`.

Press `Ctrl + C` to stop both development servers.

## Deployment

Clonvix runs as a single Render web service. Django serves the built React app, so the frontend and backend share one origin.

- **Build command:** `bash build.sh`
- **Start command:** `cd src/backend && gunicorn config.wsgi:application`

`build.sh` builds the React app, installs the Python dependencies, collects the static files and runs the database migrations. WhiteNoise serves the built frontend files from `/static/`, and a catch-all route in `config/urls.py` returns `index.html` so React Router pages work on refresh.

Environment variables set on Render:

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | Django secret key for production |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `DEBUG` | Set to `False` in production |
| `GITHUB_API_TOKEN` | Production GitHub token with read-only public access |
| `REDIS_URL` | Upstash Redis connection string |
| `CLOUDINARY_URL` | Cloudinary connection details |
| `BREVO_API_KEY` | Brevo API authentication key |
| `BREVO_SENDER_EMAIL` | Brevo transactional email sender address |
| `FRONTEND_URL` | Frontend application URL used for email verification and password-reset links |
| `CONTACT_EMAIL` | Email address that receives messages submitted through the contact form |

## Project structure

```text
Clonvix/
├── .github/
│   └── workflows/            # GitHub Actions workflows
├── build.sh                  # Render build script
├── dev.sh                    # Development startup script (Linux/macOS)
├── dev.ps1                   # Development startup script (Windows)
├── docs/                     # Project planning, design and supporting documentation
├── src/
│   ├── backend/              # Django project and API
│   │   ├── accounts/         # Custom user model and accounts application
│   │   ├── config/           # Django settings and URL configuration
│   │   └── github/           # GitHub API features
│   └── frontend/             # React, TypeScript and Vite application
│       ├── public/           # Public assets and static files
│       └── src/
│           ├── assets/       # Application images and imported assets
│           ├── components/   # Reusable UI components
│           ├── pages/        # Application pages and views
│           ├── types/        # TypeScript interfaces and type definitions
│           └── utils/        # Shared utility functions and helpers
└── README.md
```

The more detailed current tree is maintained in [Project documentation](docs/documentation.md).

## Documentation

Additional project documentation is available in the [`docs`](docs/) directory.

- [Technical Documentation](docs/documentation.md)
- [Project Plan](docs/project-plan.md)
- [Database Entity Relationship Diagram](docs/erd/)
- [Presentations](docs/presentations/)
- [Wireframes](docs/wireframes/)
- [Project diagrams and images](docs/images/)

---