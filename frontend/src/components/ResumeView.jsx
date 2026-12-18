import {
  Award,
  Briefcase,
  Code2,
  FolderGit2,
  GraduationCap,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Upload,
  User,
} from 'lucide-react';

export default function ResumeView({
  resume,
  filename,
  allowUpload,
  loading,
  error,
  onRetry,
  onTriggerUpload,
  onAskAboutResume,
}) {
  if (loading) {
    return (
      <div className="panel-container">
        <div className="panel-card" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <div className="typing-dots" style={{ justifyContent: 'center', marginBottom: 12 }}>
            <span />
            <span />
            <span />
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Parsing and loading resume from backend...
          </p>
        </div>
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className="panel-container">
        <div className="panel-card" style={{ textAlign: 'center', padding: '36px 24px' }}>
          <p style={{ color: '#f87171', fontWeight: 600, marginBottom: 8 }}>
            Could not load resume
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 18 }}>
            {error || 'Make sure the FastAPI server is running on port 8000.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="primary-btn" onClick={onRetry}>
              <RefreshCw size={15} />
              Retry Connection
            </button>
            <button type="button" className="secondary-btn" onClick={onTriggerUpload}>
              <Upload size={15} />
              Upload PDF
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="panel-container">
      {/* Header Card */}
      <div className="panel-card">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="avatar-circle" style={{ width: 52, height: 52, fontSize: 20 }}>
              {resume.name ? resume.name.charAt(0).toUpperCase() : <User size={22} />}
            </div>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>
                {resume.name || 'Candidate Resume'}
              </h2>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 14,
                  marginTop: 5,
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                }}
              >
                {resume.email && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Mail size={13} />
                    {resume.email}
                  </span>
                )}
                {resume.phone && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Phone size={13} />
                    {resume.phone}
                  </span>
                )}
                {resume.total_experience_years != null && (
                  <span>{resume.total_experience_years} yrs experience</span>
                )}
                {filename && (
                  <span style={{ color: '#a78bfa' }}>Source: {filename}</span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {allowUpload && (
              <button type="button" className="secondary-btn" onClick={onTriggerUpload}>
                <Upload size={15} />
                Upload New PDF
              </button>
            )}
            <button type="button" className="primary-btn" onClick={onAskAboutResume}>
              <MessageSquare size={15} />
              Ask AI Assistant
            </button>
          </div>
        </div>
      </div>

      {/* Skills */}
      {resume.skills?.length > 0 && (
        <div className="panel-card">
          <div className="section-heading">
            <Code2 size={17} color="#a78bfa" />
            <span>Technical &amp; Core Skills ({resume.skills.length})</span>
          </div>
          <div className="skill-grid">
            {resume.skills.map((skill, idx) => (
              <span key={`${skill}-${idx}`} className="skill-chip">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Experience */}
      {resume.experiences?.length > 0 && (
        <div className="panel-card">
          <div className="section-heading">
            <Briefcase size={17} color="#a78bfa" />
            <span>Experience &amp; Internships</span>
          </div>
          {resume.experiences.map((exp, idx) => (
            <div key={idx} className="exp-item">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 6,
                  marginBottom: 6,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>
                    {exp.role || 'Role'}
                  </div>
                  <div style={{ fontSize: 13.5, color: '#a78bfa' }}>
                    {exp.company || 'Company'}
                  </div>
                </div>
                {exp.duration && (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    {exp.duration}
                  </span>
                )}
              </div>
              {exp.description && (
                <p
                  style={{
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    color: 'var(--text-secondary)',
                    marginTop: 6,
                  }}
                >
                  {exp.description}
                </p>
              )}
              {exp.skills_used?.length > 0 && (
                <div className="skill-grid" style={{ marginTop: 10 }}>
                  {exp.skills_used.map((s, sIdx) => (
                    <span
                      key={sIdx}
                      className="skill-chip"
                      style={{ fontSize: 11.5, padding: '3px 9px' }}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Projects */}
      {resume.projects?.length > 0 && (
        <div className="panel-card">
          <div className="section-heading">
            <FolderGit2 size={17} color="#a78bfa" />
            <span>Projects</span>
          </div>
          {resume.projects.map((proj, idx) => (
            <div key={idx} className="exp-item">
              <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                {proj}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Education & Certifications */}
      {(resume.education?.length > 0 || resume.certifications?.length > 0) && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 18,
          }}
        >
          {resume.education?.length > 0 && (
            <div className="panel-card">
              <div className="section-heading">
                <GraduationCap size={17} color="#a78bfa" />
                <span>Education</span>
              </div>
              {resume.education.map((edu, idx) => (
                <div key={idx} className="exp-item">
                  <p style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                    {edu}
                  </p>
                </div>
              ))}
            </div>
          )}

          {resume.certifications?.length > 0 && (
            <div className="panel-card">
              <div className="section-heading">
                <Award size={17} color="#a78bfa" />
                <span>Certifications</span>
              </div>
              {resume.certifications.map((cert, idx) => (
                <div key={idx} className="exp-item">
                  <p style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                    {cert}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
