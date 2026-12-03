import HeroSection from '../components/hero/HeroSection'
import Navbar from '../components/layout/Navbar'
import CodeExplorer from '../components/sections/CodeExplorer'
import Features from '../components/sections/Features'
import Link from 'next/link'
import { ArrowRight, Braces, MessageSquareText, Users } from 'lucide-react'

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <CodeExplorer />
        <section className="rp-benefits" aria-labelledby="benefits-title">
          <div className="rp-benefits-heading">
            <p className="section-label">Built for clarity</p>
            <h2 id="benefits-title">One workspace for understanding, sharing, and improving code.</h2>
          </div>
          <div className="rp-benefit-grid">
            <article className="rp-card rp-benefit-card">
              <span className="rp-benefit-icon"><Braces size={21} /></span>
              <p className="rp-benefit-index">01 / PROJECTS</p>
              <h3>Evaluate projects faster</h3>
              <p>Turn a repository link into a readable overview of the stack, structure, dependencies, documentation, and current activity—before cloning or contributing.</p>
              <Link href="/projects">Explore projects <ArrowRight size={15} /></Link>
            </article>
            <article className="rp-card rp-benefit-card">
              <span className="rp-benefit-icon"><MessageSquareText size={21} /></span>
              <p className="rp-benefit-index">02 / COMMUNITY</p>
              <h3>Learn in the open</h3>
              <p>Share discoveries, ask practical questions, publish updates, and discuss linked projects with developers who understand the work.</p>
              <Link href="/community">Visit the community <ArrowRight size={15} /></Link>
            </article>
            <article className="rp-card rp-benefit-card">
              <span className="rp-benefit-icon"><Users size={21} /></span>
              <p className="rp-benefit-index">03 / DEVELOPERS</p>
              <h3>Build your network</h3>
              <p>Find developers by username or interests, review public profiles, and follow people whose projects and experience match your goals.</p>
              <Link href="/users">Discover developers <ArrowRight size={15} /></Link>
            </article>
          </div>
        </section>
        <Features />
        <section id="get-started" className="rp-home-cta">
          <p className="section-label">Start exploring</p>
          <h2>One repo link.<br /><span className="gradient-text">The whole picture.</span></h2>
          <p>Understand the project structure, packages, documentation, and activity before you clone or contribute.</p>
          <div className="rp-inline-actions">
            <Link className="rp-button rp-button-primary" href="/analyze">Analyze a repository</Link>
            <Link className="rp-button rp-button-secondary" href="/projects">Browse shared projects</Link>
          </div>
        </section>
      </main>
      <footer className="rp-footer">
        <span>RepoPilot · Open-source developer community</span>
        <div><Link href="/projects">Projects</Link><Link href="/community">Community</Link><Link href="/users">Developers</Link></div>
      </footer>
    </>
  )
}
