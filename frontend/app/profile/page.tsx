'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarDays, Edit3, ExternalLink, GitFork, Globe, ShieldCheck, Users } from 'lucide-react'
import PageShell from '../../components/layout/PageShell'
import { api, formatDate, type Page, type Project, type User } from '../../lib/api'
import { useSession } from '../providers'

export default function ProfilePage() {
  const { user, loading, reloadUser } = useSession()
  const router = useRouter()
  const [profile, setProfile] = useState<User | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [projectFormOpen, setProjectFormOpen] = useState(false)
  const [savingProject, setSavingProject] = useState(false)

  useEffect(() => {
    if (!loading && !user) router.replace('/login')
  }, [loading, user, router])

  useEffect(() => {
    if (user) {
      api<User>('/api/auth/profile/').then(setProfile).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Could not load your profile.'))
      api<Page<Project> | Project[]>('/api/projects/mine/')
        .then((result) => setProjects(Array.isArray(result) ? result : result.results))
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Could not load your projects.'))
    }
  }, [user])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    const data = new FormData(event.currentTarget)
    try {
      const result = await api<{ user: User }>('/api/auth/profile/', {
        method: 'PATCH',
        body: JSON.stringify({
          bio: data.get('bio'),
          github_url: data.get('github_url'),
          linkedin_url: data.get('linkedin_url'),
          website: data.get('website'),
          skills: String(data.get('skills')).split(',').map((skill) => skill.trim()).filter(Boolean),
        }),
      })
      setProfile(result.user)
      setMessage('Profile saved.')
      await reloadUser()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  async function addProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setSavingProject(true)
    setError('')
    const data = new FormData(form)
    try {
      const result = await api<{ project: Project }>('/api/projects/create/', {
        method: 'POST',
        body: JSON.stringify({
          title: data.get('title'),
          description: data.get('description'),
          github_url: data.get('github_url'),
        }),
      })
      setProjects((current) => [result.project, ...current])
      form.reset()
      setProjectFormOpen(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add your project.')
    } finally {
      setSavingProject(false)
    }
  }

  return (
    <PageShell title="Profile" description="Manage your developer identity and public profile details.">
      {!profile ? <p className="rp-muted">{loading ? 'Loading…' : 'Loading profile…'}</p> : (
        <div className="rp-profile-layout">
          <section className="rp-profile-hero">
            <div className="rp-profile-glow rp-profile-glow-cyan" />
            <div className="rp-profile-glow rp-profile-glow-violet" />
            <div className="rp-profile-main">
              <div className="rp-profile-avatar" aria-hidden="true">
                {profile.username.slice(0, 1).toUpperCase()}
                <span className="rp-profile-pulse" />
              </div>
              <div className="rp-profile-identity">
                <div className="rp-profile-name-row">
                  <h2>{profile.username}</h2>
                  <span className="rp-profile-sync"><span /> Synced</span>
                </div>
                <p className="rp-profile-handle">@{profile.username}</p>
                <p className="rp-profile-role">CodeAtlas developer</p>
              </div>
            </div>

            <div className="rp-profile-status">
              <span><ShieldCheck size={15} /> Profile ready</span>
              <span className="rp-profile-status-meta">{profile.followers_count} followers</span>
            </div>

            <p className="rp-profile-bio">{profile.bio || 'Add a bio so other developers know what you build and explore.'}</p>

            <div className="rp-profile-meta">
              <span><CalendarDays size={14} /> Joined {formatDate(profile.created_at)}</span>
              {profile.github_url && <a href={profile.github_url} target="_blank" rel="noreferrer"><GitFork size={14} /> GitHub</a>}
              {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> LinkedIn</a>}
              {profile.website && <a href={profile.website} target="_blank" rel="noreferrer"><Globe size={14} /> Website</a>}
            </div>

            <div className="rp-profile-actions">
              <button type="button" className="rp-button rp-button-secondary" onClick={() => setEditing((value) => !value)}>
                <Edit3 size={15} /> {editing ? 'Close editor' : 'Edit profile'}
              </button>
            </div>

            {profile.skills.length > 0 && (
              <div className="rp-profile-badges" aria-label="Developer skills">
                {profile.skills.slice(0, 6).map((skill) => <span key={skill}>{skill}</span>)}
              </div>
            )}
          </section>

          {editing && (
            <section className="rp-card rp-profile-editor">
              <div className="rp-profile-editor-heading">
                <div>
                  <p className="section-label">Profile settings</p>
                  <h2>Edit public details</h2>
                </div>
              </div>
              <form className="rp-form rp-profile-form" onSubmit={saveProfile}>
                <div className="rp-profile-form-grid">
                  <label>Bio<textarea name="bio" rows={5} maxLength={500} defaultValue={profile.bio} /></label>
                  <div className="rp-profile-field-stack">
                    <label>GitHub URL<input name="github_url" type="url" placeholder="https://github.com/username" defaultValue={profile.github_url} /></label>
                    <label>LinkedIn profile<input name="linkedin_url" type="url" placeholder="https://www.linkedin.com/in/username" defaultValue={profile.linkedin_url} /></label>
                    <label>Website<input name="website" type="url" placeholder="https://yourwebsite.com" defaultValue={profile.website} /></label>
                    <label>Skills <span className="rp-muted">(comma-separated)</span><input name="skills" placeholder="Python, React, Django" defaultValue={profile.skills.join(', ')} /></label>
                  </div>
                </div>
                {message && <p className="rp-success" role="status">{message}</p>}
                {error && <p className="rp-error" role="alert">{error}</p>}
                <div className="rp-inline-actions">
                  <button className="rp-button rp-button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
                  <button type="button" className="rp-button rp-button-quiet" onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </form>
            </section>
          )}

          <section className="rp-profile-telemetry">
            <article className="rp-card">
              <span className="rp-profile-stat-icon"><Users size={18} /></span>
              <p>Community reach</p>
              <strong>{profile.followers_count}</strong>
              <span>Followers</span>
            </article>
            <article className="rp-card">
              <span className="rp-profile-stat-icon rp-profile-stat-violet"><Users size={18} /></span>
              <p>Following</p>
              <strong>{profile.following_count}</strong>
              <span>Developers</span>
            </article>
          </section>

          <section className="rp-profile-projects">
            <div className="rp-profile-projects-heading">
              <div>
                <p className="section-label">Your work</p>
                <h2>GitHub projects</h2>
                <p className="rp-muted">Showcase your repositories with a short description and a direct link.</p>
              </div>
              <button type="button" className="rp-button rp-button-primary" onClick={() => setProjectFormOpen((open) => !open)}>
                {projectFormOpen ? 'Cancel' : '+ Add project'}
              </button>
            </div>

            {projectFormOpen && (
              <form className="rp-card rp-form rp-project-form rp-profile-add-project" onSubmit={addProject}>
                <h3>Add a GitHub project</h3>
                <label>Project name<input name="title" required maxLength={255} placeholder="e.g. CodeAtlas" /></label>
                <label>Description<textarea name="description" rows={3} maxLength={2000} placeholder="What does this project do?" /></label>
                <label>GitHub repository URL<input name="github_url" type="url" required placeholder="https://github.com/username/project" /></label>
                <button className="rp-button rp-button-primary" disabled={savingProject}>{savingProject ? 'Adding…' : 'Add project to profile'}</button>
              </form>
            )}

            {projects.length ? (
              <div className="rp-profile-project-grid">
                {projects.map((project) => (
                  <article className="rp-card rp-profile-project-card" key={project.id}>
                    <div className="rp-profile-project-icon"><GitFork size={18} /></div>
                    <h3>{project.title}</h3>
                    <p>{project.description || 'No description provided yet.'}</p>
                    <a href={project.github_url} target="_blank" rel="noreferrer">
                      View repository <ExternalLink size={14} />
                    </a>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rp-card rp-profile-project-empty">
                <GitFork size={20} />
                <p>No projects added yet. Add a repository to showcase your work.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </PageShell>
  )
}
