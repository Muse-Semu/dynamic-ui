import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Clock, FileText, CheckCircle, Shield, FileCheck, Calendar } from 'lucide-react';
import { format } from 'date-fns';

export default function CaseHistoryTimeline({ caseId }) {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        
        async function fetchHistory() {
            try {
                const res = await api.get(`/civil-cases/${caseId}/history`);
                if (mounted) setHistory(res.data || []);
            } catch (err) {
                console.error("Failed to fetch case history: ", err);
            } finally {
                if (mounted) setLoading(false);
            }
        }
        
        fetchHistory();
        return () => { mounted = false; };
    }, [caseId]);

    const getIconForAction = (status, role) => {
        if (status === 'FILED') return <FileText size={18} color="var(--primary)" />;
        if (status === 'APPROVED') return <CheckCircle size={18} color="var(--success)" />;
        if (status === 'DOCUMENT_AUTHORIZED') return <FileCheck size={18} color="#a855f7" />;
        if (status === 'RESCHEDULED') return <Calendar size={18} color="var(--warning)" />;
        if (role && role.includes('JUDGE')) return <Shield size={18} color="#f43f5e" />;
        return <Clock size={18} color="var(--text-muted)" />;
    };

    if (loading) return <div className="p-text-muted mt-3">Extracting timeline...</div>;
    
    if (history.length === 0) return <div className="p-text-muted mt-3 text-center">No history documented yet.</div>;

    return (
        <div className="case-history-timeline mt-4 pt-3 border-top" style={{ borderColor: 'var(--glass-border)' }}>
            <h5 className="mb-4" style={{ color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={20} className="text-primary" /> Case Progression Audit
            </h5>
            
            <div className="timeline-container ps-3" style={{ borderLeft: '2px dashed var(--glass-border)', marginLeft: '10px' }}>
                {history.map((event, index) => {
                    const eventDate = new Date(event.timestamp);
                    return (
                        <div key={event.submissionId} className="timeline-event mb-4 position-relative" style={{ paddingLeft: '24px' }}>
                            {/* Icon Marker */}
                            <div className="position-absolute" style={{
                                left: '-35px',
                                background: 'var(--bg-color)',
                                padding: '4px',
                                borderRadius: '50%',
                                border: '1px solid var(--glass-border)',
                                display: 'flex'
                            }}>
                                {getIconForAction(event.status, event.roleAtSubmission)}
                            </div>
                            
                            {/* Content Card */}
                            <div className="card-glass p-3 rise-in" style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="d-flex jc-between ai-start mb-2">
                                    <div>
                                        <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '15px' }}>
                                            {event.formKey.replace(/_/g, ' ').toUpperCase()}
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            By: <span style={{ color: 'var(--primary)', fontWeight: 500 }}>{event.submittedBy}</span> • {event.roleAtSubmission}
                                        </div>
                                    </div>
                                    <div className="text-end">
                                        <div className={`badge ${event.status === 'APPROVED' ? 'badge-success-subtle' : 'badge-primary-subtle'}`}>
                                            {event.status || 'PROCESSED'}
                                        </div>
                                        <div className="mt-1" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                            {format(eventDate, "MMM d, yyyy 'at' h:mm a")}
                                        </div>
                                    </div>
                                </div>

                                {/* Attached Documents */}
                                {event.documents && event.documents.length > 0 && (
                                    <div className="mt-3 pt-2 border-top" style={{ borderColor: 'var(--glass-border)' }}>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Associated Evidence:</div>
                                        <div className="d-flex gap-2" style={{ flexWrap: 'wrap' }}>
                                            {event.documents.map(doc => (
                                                <div key={doc.id} className="d-flex ai-center gap-2 p-2" style={{ 
                                                    background: 'rgba(255,255,255,0.03)', 
                                                    border: '1px solid var(--glass-border)',
                                                    borderRadius: '6px',
                                                    fontSize: '12px'
                                                }}>
                                                    <FileText size={14} className="text-primary" />
                                                    <span style={{ color: 'var(--text-main)' }}>{doc.objectName}</span>
                                                    <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>({doc.documentType})</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
