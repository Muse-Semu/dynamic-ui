import React, { useState, useEffect } from 'react';
import Form from '@rjsf/core';
import validator from '@rjsf/validator-ajv8';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'sonner';
import CentralFileWidget from './CentralFileWidget';
import CourtSelectorWidget from './CourtSelectorWidget';
import { Inbox, History, PlayCircle, Loader2, Clock, CheckCircle, FileText } from 'lucide-react';

export function TaskDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('inbox');
  
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Execution Modal State
  const [activeTask, setActiveTask] = useState(null);
  const [schemaDef, setSchemaDef] = useState(null);
  const [uiDef, setUiDef] = useState(null);
  const [executing, setExecuting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'inbox') {
        const res = await api.get('/civil-cases/tasks/inbox');
        setTasks(res.data);
      } else {
        const res = await api.get('/civil-cases/history');
        setHistory(res.data);
      }
    } catch (err) {
      toast.error(`Failed to load ${activeTab} data`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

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
      // 1. Fetch the schema
      const res = await api.get(`/civil-cases/schemas/${key}/ui`);
      
      // 2. Fetch the saved draft data from ijcms-common DraftService
      let draftVariables = task.variables || {};
      try {
        const draftRes = await api.get(`http://localhost:8090/drafts/by-task-id?taskId=${task.taskId}`);
        if (draftRes.data?.entityJson) {
          draftVariables = draftRes.data.entityJson;
        }
      } catch (draftErr) {
        // No draft found — may be a non-draft task, fall back to Camunda variables
        console.info('No draft document found for task, using Camunda variables');
      }
      
      // 3. Update activeTask with the fetched draft data
      setActiveTask(prev => ({ ...prev, variables: draftVariables }));

      // 4. Set schema — for plaint-filing, isolate only document fields for Step 2
      if (key === 'plaint-filing') {
         const fullSchema = res.data.schemaDefinition;
         const s2 = { ...fullSchema, properties: {}, required: [] };
         const newUiDef = { ...(res.data.uiSchema || {}) };
         
         const isDocumentField = (val) => {
           if (!val) return false;
           if (val.type === 'object' && val.properties?.documentId) return true;
           if (val.format === 'uri') return true;
           if (val.type === 'array') {
             const items = val.items;
             if (items?.type === 'object' && items?.properties?.documentId) return true;
             if (items?.format === 'uri') return true;
           }
           return false;
         };
         
         Object.entries(fullSchema.properties).forEach(([k, val]) => {
           if (isDocumentField(val)) {
             s2.properties[k] = val;
             if (fullSchema.required?.includes(k)) s2.required.push(k);
             newUiDef[k] = { "ui:field": "CentralFileWidget" };
           }
         });
         setSchemaDef(s2);
         setUiDef(newUiDef);
      } else {
         setSchemaDef(res.data.schemaDefinition);
         setUiDef(res.data.uiSchema || {});
      }
    } catch (err) {
      toast.error(`Schema '${key}' not found. Add ${key}.schema.json to the backend.`);
      setActiveTask(null);
    } finally {
      setExecuting(false);
    }
  };

  const handleTaskSubmit = async ({ formData }) => {
    setExecuting(true);
    toast.info('Committing workflow action...');
    try {
      if (!activeTask.caseId) {
         toast.error("Waiting for task variables to load properly. Retry in a moment.");
         return;
      }
      // 1. Unified document collection from current formData
      const newDocuments = [];
      const filteredFormData = { ...formData };
      
      Object.entries(formData).forEach(([fieldName, value]) => {
          if (!value) return;
          // Identify document fields: object with documentId or array of such
          const isDoc = (v) => v && typeof v === 'object' && (v.documentId || v.id);
          
          if (Array.isArray(value)) {
              if (value.length > 0 && isDoc(value[0])) {
                  value.forEach(doc => newDocuments.push({ ...doc, documentCategory: fieldName }));
                  delete filteredFormData[fieldName];
              }
          } else if (isDoc(value)) {
              newDocuments.push({ ...value, documentCategory: fieldName });
              delete filteredFormData[fieldName];
          }
      });

      // 2. Merge with existing variables
      const finalData = { 
        ...(activeTask.variables || {}), 
        ...filteredFormData,
        documents: [
            ...(activeTask.variables?.documents || []),
            ...newDocuments
        ]
      };

      await api.post(`/civil-cases/tasks/complete?caseId=${activeTask.caseId}&taskId=${activeTask.taskId}&formKey=${cleanKey(activeTask.formKey)}`, finalData);
      toast.success('Task successfully completed!');
      setActiveTask(null);
      fetchData(); // refresh inbox
    } catch (err) {
      console.error(err);
      toast.error('Failed to complete task. Core may be unreachable.');
    } finally {
      setExecuting(false);
    }
  };

  const renderInboxTable = () => {
    if (tasks.length === 0) {
      return (
        <div className="alert alert-info d-flex ai-center jc-center" style={{ minHeight: '200px', flexDirection: 'column', gap: '1rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px dashed var(--glass-border)' }}>
          <CheckCircle size={48} className="text-gradient" />
          <h3 style={{ margin: 0 }}>You're all caught up!</h3>
          <p className="p-text-muted">No pending workflow tasks require your attention.</p>
        </div>
      );
    }

    return (
      <div className="table-responsive rjsf-glass-container" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table custom-table">
          <thead>
            <tr>
              <th>Reference Number</th>
              <th>Task Nature</th>
              <th>Assigned To</th>
              <th>Generated On</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(t => (
              <tr key={t.taskId} className="rise-in">
                <td>
                  <span className="badge" style={{ background: 'var(--surface-hover)', border: '1px solid var(--accent-light)' }}>
                    {t.caseNumber || 'UNALLOCATED CORE'}
                  </span>
                </td>
                <td style={{ fontWeight: 500, color: 'var(--text-main)' }}>{t.taskName}</td>
                <td>
                  {t.assignee ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.2rem 0.6rem', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '4px', fontSize: '12px', fontWeight: 600 }}>
                      <User size={12} /> {t.assignee}
                    </span>
                  ) : <span className="p-text-muted" style={{ fontSize: '13px' }}>Unassigned (Queue)</span>}
                </td>
                <td style={{ fontSize: '13px' }}>{new Date(t.createTime).toLocaleDateString()} {new Date(t.createTime).toLocaleTimeString()}</td>
                <td className="text-right">
                  <button className="btn btn-primary d-inline-flex ai-center" style={{ padding: '0.4rem 1rem', fontSize: '13px', gap: '0.5rem' }} onClick={() => handleExecuteClick(t)}>
                    <PlayCircle size={16} /> Fulfill
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderHistoryTable = () => {
    if (history.length === 0) {
      return (
        <div className="alert alert-info d-flex ai-center jc-center" style={{ minHeight: '200px', flexDirection: 'column', gap: '1rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px dashed var(--glass-border)' }}>
          <History size={48} color="var(--text-muted)" />
          <h3 style={{ margin: 0, color: 'var(--text-muted)' }}>No Case History</h3>
          <p className="p-text-muted">You haven't interacted with any cases yet.</p>
        </div>
      );
    }

    return (
      <div className="table-responsive rjsf-glass-container" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table custom-table">
          <thead>
            <tr>
              <th>Legal Reference</th>
              <th>Status</th>
              <th>Plaintiff</th>
              <th>Defendant</th>
              <th>Jurisdiction</th>
              <th>Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {history.map(c => (
              <tr key={c.id} className="rise-in">
                <td style={{ fontWeight: 600, color: 'var(--accent-color)' }}>{c.caseNumber}</td>
                <td>
                  <span className={`badge ${c.status === 'FILED' ? 'badge-success' : c.status === 'DRAFT' ? 'badge-warning' : 'badge-primary'}`} style={{ fontSize: '11px', padding: '0.3rem 0.6rem' }}>
                    {c.status}
                  </span>
                </td>
                <td>{c.plaintiffName || '-'}</td>
                <td>{c.defendantName || '-'}</td>
                <td><span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{c.courtName}</span></td>
                <td style={{ fontSize: '13px' }}>{new Date(c.updatedAt || c.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <>
      <div className="dashboard-tabs d-flex mb-4" style={{ gap: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
        <button 
          className={`btn ${activeTab === 'inbox' ? 'btn-primary' : 'btn-secondary'} d-inline-flex ai-center`}
          style={{ gap: '0.5rem' }}
          onClick={() => setActiveTab('inbox')}
        >
          <Inbox size={18} /> Process Queue
        </button>
        <button 
          className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-secondary'} d-inline-flex ai-center`}
          style={{ gap: '0.5rem' }}
          onClick={() => setActiveTab('history')}
        >
          <Clock size={18} /> Active Matters (History)
        </button>
      </div>

      {loading ? (
        <div className="fullscreen-center" style={{ height: '300px' }}>
          <Loader2 size={40} className="spin text-gradient" />
          <p className="mt-4 p-text-muted">Synchronizing with Enterprise Core...</p>
        </div>
      ) : (
        <>
          {activeTab === 'inbox' && renderInboxTable()}
          {activeTab === 'history' && renderHistoryTable()}
        </>
      )}

      {/* Task Execution Modal */}
      {activeTask && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content rise-in" style={{ width: '100%', maxWidth: '800px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header d-flex jc-between ai-center">
              <div>
                <h3 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={20} className="text-gradient" />
                  Task Fulfillment
                </h3>
                <div className="badge" style={{ fontSize: '12px', background: 'var(--glass-border)', color: 'var(--text-main)', border: '1px solid var(--accent-light)' }}>
                  {activeTask.taskName} (Ref: {activeTask.caseNumber || 'PENDING'})
                </div>
              </div>
              <button className="btn btn-secondary" onClick={() => setActiveTask(null)} disabled={executing}>
                Dismiss
              </button>
            </div>
            <div className="modal-body" style={{ overflowY: 'auto' }}>
              {activeTask.taskName === 'Activity_FilePlaint' && activeTask.variables && (
                <div className="mb-4 alert alert-info p-3" style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid var(--accent-color)', borderRadius: '8px' }}>
                  <strong>Draft Notice:</strong> You are finalizing a draft case ({activeTask.caseNumber}). 
                  <br /><strong>Plaintiff: </strong> {activeTask.variables.plaintiffFullName || activeTask.variables.plaintiffCompanyName} 
                  <br /><strong>Defendant: </strong> {activeTask.variables.defendantFullName || activeTask.variables.defendantCompanyName}
                </div>
              )}

              {executing && !schemaDef ? (
                <div className="d-flex ai-center jc-center" style={{ minHeight: '200px' }}>
                  <Loader2 className="spin text-gradient" size={32} />
                </div>
              ) : schemaDef ? (
                <Form 
                  schema={schemaDef} 
                  uiSchema={uiDef} 
                  validator={validator}
                  formData={activeTask.variables || {}}
                  onSubmit={handleTaskSubmit}
                  className="custom-rjsf"
                  showErrorList={false}
                  formContext={{ caseNumber: activeTask.caseNumber }}
                  fields={{
                    CentralFileWidget: CentralFileWidget
                  }}
                  widgets={{ 
                    "uri": CentralFileWidget,
                    "CourtSelectorWidget": CourtSelectorWidget
                  }}
                >
                  <div className="d-flex jc-end mt-4 pt-4 border-top">
                    <button type="submit" className="btn btn-primary d-inline-flex ai-center" style={{ gap: '0.5rem' }} disabled={executing}>
                      {executing ? <Loader2 size={16} className="spin" /> : <CheckCircle size={16} />}
                      {executing ? 'Finalizing Action...' : 'Commit Workflow'}
                    </button>
                  </div>
                </Form>
              ) : (
                <p className="alert alert-danger">Schema initialization failed.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function User(props) {
    return <svg {...props} xmlns="http://www.w3.org/2000/svg" width={props.size || 24} height={props.size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
}
