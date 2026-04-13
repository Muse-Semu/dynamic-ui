import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="fullscreen-center">
        <div className="spin text-gradient" style={{ width: '40px', height: '40px', border: '3px solid', borderRadius: '50%', borderTopColor: 'transparent' }} />
        <p className="mt-4 p-text-muted">Authenticating Session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
