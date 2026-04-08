import React, { useState, useEffect } from 'react';
import Form from '@rjsf/core';
import validator from '@rjsf/validator-ajv8';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'sonner';
import S3FileWidget from './S3FileWidget';

export function TaskDashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Execution Modal State
  const [activeTask, setActiveTask] = useState(null);
  const [schemaDef, setSchemaDef] = useState(null);
  const [uiDef, setUiDef] = useState(null);
  const [executing, setExecuting] = useState(false);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      // Backend automatically maps keycloak realm roles into Candidate Groups! No impersonation needed!
      const res = await api.get('/civil-cases/tasks/inbox');
      setTasks(res.data);
    } catch (err) {
      toast.error('Failed to load workflow assignments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // Strip Camunda's embedded prefix to get the bare schema key
  const cleanKey = (formKey) => {
    if (!formKey) return null;
    return formKey.includes('/') ? formKey.split('/').pop() : formKey;
  };
  const handleExecuteClick = async (task) => {
    setActiveTask(task);
    setExecuting(true);
    setSchemaDef(null);
    const key = cleanKey(task.formKey);
    if (!key) {
      toast.error('This task has no form schema assigned in the BPMN.');
      setActiveTask(null);
      setExecuting(false);
      return;
    }
    try {
      const res = await api.get(`/civil-cases/schemas/${key}/ui`);
      setSchemaDef(res.data.schemaDefinition);
      setUiDef(res.data.uiSchema || {});
    } catch (err) {
      toast.error(`Schema '${key}' not found. Add ${key}.schema.json to the backend.`);
      setActiveTask(null);
    } finally {
      setExecuting(false);
    }
  };

  const handleTaskSubmit = async ({ formData }) => {
    try {
      setExecuting(true);
      await api.post('/civil-cases/tasks/complete', formData, {
        params: {
          caseId: activeTask.caseId || '00000000-0000-0000-0000-000000000000',
          taskId: activeTask.taskId,
          formKey: cleanKey(activeTask.formKey)  // Always send clean key to backend
        }
      });
      toast.success(`Task "${activeTask.taskName}" completed!`);
      setActiveTask(null);
      setSchemaDef(null);
      fetchTasks();
    } catch (err) {
      toast.error('Failed to commit execution payload back to Workflow Engine');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="task-dashboard rise-in">
      <div className="d-flex jc-between ai-center mb-4">
        <div>
          <h2 className="text-gradient">Secure Inbox</h2>
          <p className="p-text-muted mt-1" style={{ fontSize: '13px' }}>
            Displaying Tasks filtered securely by your Vault Identity Authorities
          </p>
        </div>
        <button className="btn btn-secondary" onClick={fetchTasks} disabled={loading}>
          {loading ? 'Decrypting...' : 'Sync Workflow'}
        </button>
      </div>

      {loading && !activeTask ? (
        <div className="fullscreen-center" style={{ height: '30vh' }}>
          <div className="spin text-gradient" style={{ width: '40px', height: '40px', border: '3px solid', borderRadius: '50%', borderTopColor: 'transparent' }} />
        </div>
      ) : tasks.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <p className="p-text-muted mb-3" style={{ fontSize: '1.2rem' }}>Inbox is clean.</p>
          <div className="badge">No active executions mapped to your Keycloak Roles.</div>
        </div>
      ) : (
        <div className="table-responsive glass-panel" style={{ overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Workflow ID</th>
                <th>Required Execution</th>
                <th style={{ width: '150px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.taskId} className="rise-in">
                  <td>
                    <span style={{ fontSize: '12px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                      {task.taskId.split('-')[0]}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.25rem' }}>{task.taskName}</div>
                    <div className="badge">{task.formKey}</div>
                  </td>
                  <td>
                    <button 
                      className="btn btn-primary btn-sm"
                      onClick={() => handleExecuteClick(task)}
                    >
                      Process Target
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dynamic Execution Modal Overlay */}
      {activeTask && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: '2rem'
        }}>
          <div className="card rise-in" style={{ width: '100%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
            <div className="d-flex jc-between ai-center mb-4 pb-3 border-bottom">
              <div>
                <h2 className="text-gradient m-0">{activeTask.taskName}</h2>
                <div className="p-text-muted" style={{ fontSize: '12px', marginTop: '4px' }}>Runtime Form Signature: {activeTask.formKey}</div>
              </div>
              <button className="btn btn-secondary" onClick={() => setActiveTask(null)}>Abandon</button>
            </div>

            {executing && !schemaDef ? (
              <div className="fullscreen-center" style={{ height: '20vh' }}>
                <div className="spin text-gradient" style={{ width: '30px', height: '30px', border: '3px solid', borderRadius: '50%', borderTopColor: 'transparent' }} />
                <p className="mt-3 p-text-muted">Resolving Schema Formats...</p>
              </div>
            ) : schemaDef ? (
              <div className="d-flex" style={{ gap: '2rem' }}>
                <div style={{ flex: '1 1 50%' }}>
                  <Form 
                    schema={schemaDef} 
                    uiSchema={uiDef} 
                    validator={validator}
                    formContext={{ 
                      caseId: activeTask.caseId,
                      caseNumber: activeTask.caseNumber 
                    }}
                    onSubmit={handleTaskSubmit}
                    showErrorList={false}
                    widgets={{ "uri": require('./CentralFileWidget').default, "court-selector": require('./CourtSelectorWidget').default }}
                  >
                    <div className="d-flex jc-between mt-4 border-top pt-4">
                      <div/>
                      <button type="submit" className="btn btn-primary" disabled={executing}>
                        {executing ? 'Committing Immutable Log...' : 'Finalize & Dispatch'}
                      </button>
                    </div>
                  </Form>
                </div>
                <div style={{ flex: '1 1 50%', borderLeft: '1px solid var(--glass-border)', paddingLeft: '2rem' }}>
                   {activeTask.caseId ? (
                     <CaseHistoryTimeline caseId={activeTask.caseId} />
                   ) : (
                     <div className="p-text-muted mt-4">History unavailable - No Case ID linked to this task.</div>
                   )}
                </div>
              </div>
            ) : (
              <div className="panel-danger p-text-danger">Critical: Schema artifact could not be localized on the backend graph.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
