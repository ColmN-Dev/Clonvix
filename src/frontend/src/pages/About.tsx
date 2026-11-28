import { useEffect } from 'react'

function About() {
  useEffect(() => {
    document.title = 'About | Clonvix'
  }, [])

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="mb-8 text-4xl text-center font-semibold">About Clonvix</h1>

      <main className="about-page">
        <section className="mb-12 p-6 bg-(--bg-secondary) rounded-lg shadow-md">
          <h2 className="mb-4 text-2xl font-semibold">What is Clonvix?</h2>
          <p className="text-(--text-secondary) leading-relaxed">
            Clonvix is a technology discovery platform designed to help developers
            explore GitHub repositories, discover trending projects and connect
            with developers. It brings GitHub's open-source ecosystem into one
            place, making it easier to find projects, explore technologies and
            discover new developers.
          </p>
        </section>

        <section className="mb-12 p-6 bg-(--bg-secondary) rounded-lg shadow-md">
          <h2 className="mb-4 text-2xl font-semibold">Features</h2>
          <ul className="list-disc space-y-3 pl-6 text-(--text-secondary)">
            <li>Explore and search GitHub repositories.</li>
            <li>Discover trending repositories and popular technologies.</li>
            <li>Browse GitHub developer profiles and repositories.</li>
            <li>Create a Clonvix account and manage your profile.</li>
            <li>Connect with other developers through the platform.</li>
          </ul>
        </section>

        <section className="mb-12 p-6 bg-(--bg-secondary) rounded-lg shadow-md">
          <h2 className="mb-4 text-2xl font-semibold">Built with</h2>
          <p className="text-(--text-secondary) leading-relaxed">
            Clonvix is built using React, TypeScript and Tailwind CSS on the
            frontend, with Django REST Framework and PostgreSQL powering the
            backend. GitHub's API provides repository and developer information.
          </p>
        </section>
      </main>
    </div>
  )
}

export default About