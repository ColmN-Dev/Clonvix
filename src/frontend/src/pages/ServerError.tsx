import { Link } from 'react-router'

function ServerError() {
    return (
        <section className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
            <h1 className="mb-4 text-8xl font-bold text-(--text-primary)">500</h1>
            <h2 className="mb-3 text-2xl font-semibold text-(--text-primary)">Internal Server Error</h2>
            <p className="mb-8 max-w-md text-(--text-secondary)">
                Something went wrong on our end. Please try again later.
            </p>
            <Link to="/" className="back-link not-found-link">
                Back to Home
            </Link>
        </section>
    )
}

export default ServerError