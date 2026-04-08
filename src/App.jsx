import React from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { TaskDashboard } from './components/TaskDashboard';
import CaseInitiationFlow from './components/CaseInitiationFlow';
import LoginPage from './components/LoginPage';
import ProtectedRoute from './components/ProtectedRoute';
import { LayoutDashboard, FilePlus, ChevronRight, LogOut, User } from 'lucide-react';

function App() {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentPath = location.pathname;

  if (loading) {
    return (
      <div className="fullscreen-center">
        <div className="spin text-gradient" style={{ width: '40px', height: '40px', border: '3px solid', borderRadius: '50%', borderTopColor: 'transparent' }} />
        <p className="mt-4 p-text-muted">Loading Secure Ecosystem...</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      {isAuthenticated && (
        <aside className="sidebar">
          <div className="brand">
            <LayoutDashboard size={28} className="text-gradient" />
            <span className="text-gradient" style={{ letterSpacing: '1px' }}>CIVIL CASE</span>
          </div>
          
          <nav style={{ flex: 1 }}>
            <div 
              className={`nav-item ${currentPath === '/inbox' || currentPath === '/' ? 'active' : ''}`}
              onClick={() => navigate('/inbox')}
            >
              <FolderOpenIcon /> Task Queue
            </div>
            <div 
              className={`nav-item ${currentPath === '/file-case' ? 'active' : ''}`}
              onClick={() => navigate('/file-case')}
            >
              <FilePlus size={18} /> File Plaint
            </div>
          </nav>

          <div className="mt-auto pt-4" style={{ borderTop: '1px solid var(--glass-border)' }}>
            <div className="d-flex ai-center mb-4" style={{ gap: '0.75rem' }}>
              <div style={{ width: 40, height: 40, borderRadius: '10px', background: 'var(--surface-hover)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={20} className="text-gradient" />
              </div>
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                  {user?.name || user?.preferred_username}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {user?.uirole || 'Court Officer'}
                </div>
              </div>
            </div>
            <button className="btn btn-secondary" style={{ width: '100%', padding: '0.6rem', fontSize: '13px' }} onClick={logout}>
              <LogOut size={16} /> Logout System
            </button>
          </div>
        </aside>
      )}

      <main className="main-content" style={{ padding: isAuthenticated ? '3rem 4rem' : '0' }}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/inbox" replace />} />
          <Route path="/inbox" element={
            <ProtectedRoute>
              <div className="rise-in">
                <header className="page-header">
                  <h1 className="page-title text-gradient">Electronic Task Queue</h1>
                  <p className="p-text-muted">Secure judicial workflow processing for {user?.primaryInst}.</p>
                </header>
                <TaskDashboard />
              </div>
            </ProtectedRoute>
          } />
          <Route path="/file-case" element={
            <ProtectedRoute>
              <div className="rise-in">
                <header className="page-header">
                  <h1 className="page-title text-gradient">Initiate Civil Action</h1>
                  <p className="p-text-muted">Compose and submit new legal claims to the centralized portal.</p>
                </header>
                <div className="card" style={{ maxWidth: 900 }}>
                  <CaseInitiationFlow onCaseCreated={() => navigate('/inbox')} onCancel={() => navigate('/inbox')} />
                </div>
              </div>
            </ProtectedRoute>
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
