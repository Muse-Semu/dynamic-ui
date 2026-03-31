import React from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useKeycloak } from '@react-keycloak/web';
import { TaskDashboard } from './components/TaskDashboard';
import CaseInitiationFlow from './components/CaseInitiationFlow';
import { LayoutDashboard, FilePlus, ChevronRight } from 'lucide-react';

function App() {
  const { keycloak, initialized } = useKeycloak();
  const navigate = useNavigate();
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="fullscreen-center">
        <div className="spin text-gradient" style={{ width: '40px', height: '40px', border: '3px solid', borderRadius: '50%', borderTopColor: 'transparent' }} />
        <p className="mt-4 p-text-muted">Initializing Secure Context...</p>
      </div>
    );
  }

  if (!keycloak.authenticated) {
    return (
      <div className="fullscreen-center rise-in">
        <h1 className="text-gradient" style={{ fontSize: '3rem', marginBottom: '1rem' }}>Civil Case Management</h1>
        <p className="p-text-muted mb-4">Enterprise Grade Workflow Orchestration Platform</p>
        <button 
          className="btn btn-primary" 
          style={{ padding: '1rem 2rem', fontSize: '1.2rem' }}
          onClick={() => keycloak.login()}
        >
          Secure Auth Login
        </button>
      </div>
    );
  }

  const handleLogout = () => {
    keycloak.logout();
  };

  const currentPath = location.pathname;

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <LayoutDashboard size={28} className="text-gradient" />
          <span className="text-gradient">CivilCase Matrix</span>
        </div>
        
        <nav style={{ flex: 1 }}>
          <div 
            className={`nav-item ${currentPath === '/inbox' || currentPath === '/' ? 'active' : ''}`}
            onClick={() => navigate('/inbox')}
          >
            <FolderOpenIcon /> Active Assignments
          </div>
          <div 
            className={`nav-item ${currentPath === '/file-case' ? 'active' : ''}`}
            onClick={() => navigate('/file-case')}
          >
            <FilePlus size={18} /> File Statement of Claim
          </div>
        </nav>

        <div className="mt-auto pt-4" style={{ borderTop: '1px solid var(--glass-border)' }}>
          <div className="d-flex ai-center mb-3" style={{ gap: '0.75rem' }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {keycloak.tokenParsed?.preferred_username?.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-main)' }}>
                {keycloak.tokenParsed?.name || keycloak.tokenParsed?.preferred_username}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Security Level: Enforced</div>
            </div>
          </div>
          <button className="btn btn-secondary" style={{ width: '100%', fontSize: '12px', padding: '0.4rem' }} onClick={handleLogout}>
            Terminate Session
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/inbox" replace />} />
          <Route path="/inbox" element={
            <div className="rise-in">
              <header className="page-header">
                <h1 className="page-title text-gradient">Your Task Queue</h1>
                <p className="p-text-muted">Workflow tasks securely assigned based on your cryptographic Keycloak Authorities.</p>
              </header>
              <TaskDashboard />
            </div>
          } />
          <Route path="/file-case" element={
            <div className="rise-in">
              <header className="page-header">
                <h1 className="page-title text-gradient">Initialize Legal Action</h1>
                <p className="p-text-muted">Instantiate a completely dynamic execution flow based directly on JSON schema parsing.</p>
              </header>
              <div className="card" style={{ maxWidth: 900 }}>
                <CaseInitiationFlow onCaseCreated={() => navigate('/inbox')} onCancel={() => navigate('/inbox')} />
              </div>
            </div>
          } />
        </Routes>
      </main>
    </div>
  );
}

function FolderOpenIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2"></path>
    </svg>
  );
}

export default App;
