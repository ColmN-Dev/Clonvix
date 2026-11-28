
import { useEffect, useState } from 'react'

function Contact() {
    const [form, setForm] = useState({
        name: '',
        email: '',
        message: ''
    })

    const [loading, setLoading] = useState(false)
    const [feedback, setFeedback] = useState('')
    const [success, setSuccess] = useState(false)

    useEffect(() => {
        document.title = 'Contact | Clonvix'
    }, [])

    const getCookie = (name: string) => {
        return document.cookie
            .split('; ')
            .find(row => row.startsWith(`${name}=`))
            ?.split('=')[1]
    }

    const handleSubmit = async (e: React.SyntheticEvent) => {
        e.preventDefault()
        setLoading(true)
        setFeedback('')
        setSuccess(false)

        try {
            const response = await fetch('/api/accounts/contact/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': decodeURIComponent(getCookie('csrftoken') || '')
                },
                credentials: 'include',
                body: JSON.stringify(form)
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to send message.')
            }

            setFeedback(data.message)
            setSuccess(true)
            setForm({ name: '', email: '', message: '' })

        } catch (error) {
            setFeedback(error instanceof Error ? error.message : 'Something went wrong.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h1>Contact</h1>

                <p className="contact-description">
                    Have a question or want to get in touch? Send me a message.
                </p>

                <form onSubmit={handleSubmit} className="auth-form contact-form">
                    <div>
                        <label htmlFor="name">Name</label>
                        <input
                            id="name"
                            type="text"
                            placeholder="Your name"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            maxLength={100}
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            placeholder="Your email address"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            maxLength={254}
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="message">Message</label>
                        <textarea
                            id="message"
                            placeholder="Write your message..."
                            rows={6}
                            value={form.message}
                            onChange={(e) => setForm({ ...form, message: e.target.value })}
                            maxLength={5000}
                            required
                        />
                    </div>

                    {feedback && (
                        <p className={`contact-feedback ${success ? 'success' : 'error'}`}>
                            {feedback}
                        </p>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? 'Sending...' : 'Send Message'}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default Contact
