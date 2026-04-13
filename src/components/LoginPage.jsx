import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Lock, User, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(username, password);

    if (result.success) {
      toast.success('Login Successful!');
      navigate('/inbox');
    } else {
      setError(result.message);
      toast.error(result.message);
    }
    setLoading(false);
  };

  return (
    <div className="fullscreen-center animate-in">
      <div className="card glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '3rem' }}>
        <div className="text-center mb-5">
          <div className="d-flex ai-center jc-center mb-3" style={{ gap: '1rem' }}>
            <LayoutDashboard size={40} className="text-gradient" />
            <h1 className="text-gradient" style={{ fontSize: '2.4rem', margin: 0 }}>IJCMS 2.0</h1>
          </div>
          <p className="p-text-muted">Integrated Judicial Case Management System</p>
        </div>

        {error && (
          <div className="panel-danger d-flex ai-center gap-2 mb-4 animate-in">
            <AlertCircle size={18} className="text-danger" />
            <span className="p-text-danger" style={{ fontWeight: 500 }}>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-group mb-4">
            <label>Username / Email</label>
            <div className="position-relative">
              <User size={18} className="position-absolute" style={{ left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                className="form-control" 
                style={{ paddingLeft: '40px' }}
                placeholder="Enter your system identifier"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group mb-5">
            <label>Secure Password</label>
            <div className="position-relative">
              <Lock size={18} className="position-absolute" style={{ left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="password" 
                className="form-control" 
                style={{ paddingLeft: '40px' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', height: '48px', fontSize: '1.1rem' }}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="spin" />
                Validating Identity...
              </>
            ) : (
              'Authenticate Session'
            )}
          </button>
        </form>

        <div className="mt-5 text-center" style={{ borderTop: '1px solid var(--glass-border)', pt: '1.5rem' }}>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            &copy; 2026 Ministry of Justice Digital Transformation<br />
            Secure Judicial Access Layer
          </p>
        </div>
      </div>
    </div>
  );
}
