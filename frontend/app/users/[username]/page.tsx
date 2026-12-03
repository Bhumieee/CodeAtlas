'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Suspense } from 'react'
import { useEffect, useState } from 'react'
import { CalendarDays, ExternalLink, GitFork, Globe, ShieldCheck, Users } from 'lucide-react'
import PageShell from '../../../components/layout/PageShell'
import { api, formatDate, type Page, type Project, type User } from '../../../lib/api'
import { useSession } from '../../providers'

function PublicProfileContent() {
  const { username } = useParams<{ username: string }>()
  const { user } = useSession()
  const [profile, setProfile] = useState<User | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    api<User>(`/api/auth/users/${encodeURIComponent(username)}/`)
      .then(setProfile)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Could not load profile.'))
    api<Page<Project> | Project[]>(`/api/projects/users/${encodeURIComponent(username)}/`)
      .then((result) => setProjects(Array.isArray(result) ? result : result.results))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Could not load developer projects.'))
  }, [username])

  async function toggleFollow() {
    if (!profile) return
    try {
      const result = await api<{ action: string; followers_count: number }>(`/api/auth/users/${encodeURIComponent(profile.username)}/follow/`, { method: 'POST' })
      setProfile({ ...profile, is_following: result.action === 'followed', followers_count: result.followers_count })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update follow.')
    }
  }

  return (
    <PageShell title={profile ? `@${profile.username}` : 'Developer profile'} description="A developer in the CodeAtlas community.">
      {error && <p className="rp-error rp-notice" role="alert">{error}</p>}
      {!profile ? <p className="rp-muted">Loading profile…</p> : (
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
              <span><ShieldCheck size={15} /> Public profile</span>
              <span className="rp-profile-status-meta">{profile.followers_count} followers</span>
            </div>

            <p className="rp-profile-bio">{profile.bio || 'This developer has not added a bio yet.'}</p>

            <div className="rp-profile-meta">
              <span><CalendarDays size={14} /> Joined {formatDate(profile.created_at)}</span>
              {profile.github_url && <a href={profile.github_url} target="_blank" rel="noreferrer"><GitFork size={14} /> GitHub</a>}
              {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> LinkedIn</a>}
              {profile.website && <a href={profile.website} target="_blank" rel="noreferrer"><Globe size={14} /> Website</a>}
            </div>

            <div className="rp-profile-actions">
              {user?.id === profile.id
                ? <Link className="rp-button rp-button-primary" href="/profile">Edit profile</Link>
                : user
                  ? <button className={`rp-button ${profile.is_following ? 'rp-button-secondary' : 'rp-button-primary'}`} onClick={() => void toggleFollow()}>{profile.is_following ? 'Unfollow' : 'Follow'}</button>
                  : <Link className="rp-button rp-button-primary" href="/login">Sign in to follow</Link>}
            </div>

            {profile.skills.length > 0 && (
              <div className="rp-profile-badges" aria-label="Developer skills">
                {profile.skills.slice(0, 6).map((skill) => <span key={skill}>{skill}</span>)}
              </div>
            )}
          </section>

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
                <p className="section-label">Selected work</p>
                <h2>GitHub projects</h2>
              </div>
            </div>
            {projects.length ? (
              <div className="rp-profile-project-grid">
                {projects.map((project) => (
                  <article className="rp-card rp-profile-project-card" key={project.id}>
                    <div className="rp-profile-project-icon"><GitFork size={18} /></div>
                    <h3>{project.title}</h3>
                    <p>{project.description || 'No description provided yet.'}</p>
                    {project.github_url && (
                      <a href={project.github_url} target="_blank" rel="noreferrer">
                        View repository <ExternalLink size={14} />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            ) : <div className="rp-card rp-profile-project-empty"><p>No public projects have been added yet.</p></div>}
          </section>
        </div>
      )}
    </PageShell>
  )
}

export default function PublicProfilePage() {
  return <Suspense fallback={<PageShell title="Developer profile" description="Loading profile details…"><p className="rp-muted">Loading…</p></PageShell>}><PublicProfileContent /></Suspense>
}
