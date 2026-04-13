import React, { useState, useEffect } from 'react';
import Form from '@rjsf/core';
import validator from '@rjsf/validator-ajv8';
import api from '../services/api';
import { toast } from 'sonner';
import CentralFileWidget from './CentralFileWidget';
import CourtSelectorWidget from './CourtSelectorWidget';

export default function CaseInitiationFlow({ onCaseCreated, onCancel }) {
  const [schemas, setSchemas] = useState([null, null, null, null]);
  const [uiDef, setUiDef] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFlow, setSelectedFlow] = useState('plaint-filing');
  const [caseContext, setCaseContext] = useState(null); // { caseNumber, taskId, caseId }
  const [allFormData, setAllFormData] = useState({});
  const [step, setStep] = useState(1);

  // Fetch and split schema into 4 logical steps
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const schemaRes = await api.get(`/civil-cases/schemas/${selectedFlow}/ui`);
        const fullSchema = schemaRes.data.schemaDefinition;
        const newUiDef = { ...(schemaRes.data.uiSchema || {}) };
        
        // Define property groups for each step
        const step1Props = ['targetCourtCode', 'courtLevel', 'caseCategory', 'claimType', 'materialFacts', 'causeOfAction', 'reliefSought', 'suitValue', 'dateClaimArose', 'representationType', 'advocateLicenseNumber'];
        const step2Props = ['plaintiffs'];
        const step3Props = ['defendants'];
        const step4Props = ['witnesses', 'supportingDocuments', 'plaintRequestDocument'];

        const partition = (propNames) => {
          const s = { ...fullSchema, properties: {}, required: [] };
          propNames.forEach(p => {
            if (fullSchema.properties[p]) {
              s.properties[p] = fullSchema.properties[p];
              if (fullSchema.required?.includes(p)) s.required.push(p);
            }
          });
          return s;
        };

        const s1 = partition(step1Props);
        const s2 = partition(step2Props);
        const s3 = partition(step3Props);
        const s4 = partition(step4Props);

        // Auto-wire UI components for special fields
        Object.entries(fullSchema.properties).forEach(([key, val]) => {
          // Detect document fields
          const isDoc = (v) => v && ((v.type === 'object' && v.properties?.documentId) || (v.type === 'array' && v.items?.properties?.documentId));
          if (isDoc(val)) {
            // SPOOF SCHEMA: trick RJSF into treating this as a simple un-nested primitive for rendering
            // but explicitly allow object/array in validation so Ajv doesn't throw a validation error!
            const originalType = val.type;
            val.type = ["string", "object", "array", "null"]; 
            delete val.properties;
            delete val.items;
            newUiDef[key] = { "ui:widget": "CentralFileWidget", "ui:options": { "isArray": originalType === 'array' } };
          }
          if (key === 'targetCourtCode') {
            newUiDef[key] = { "ui:widget": "CourtSelectorWidget" };
          }
        });

        setSchemas([s1, s2, s3, s4]);
        setUiDef(newUiDef);
        setStep(1);
        setCaseContext(null);
        setAllFormData({});
      } catch (err) {
        toast.error("Failed to fetch schema definition.");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [selectedFlow]);

  const sanitizeData = (data) => {
    const clean = { ...data };
    delete clean.caseId;
    delete clean.caseNumber;
    delete clean.taskId;
    delete clean.instanceId;
    delete clean.formKey;
    delete clean.processKey;
    delete clean.status;
    return clean;
  };

  const saveDraft = async (data) => {
    setSubmitting(true);
    try {
      const payload = {
        status: 'draft',
        processKey: 'ftha_biher_main',
        caseNumber: caseContext?.caseNumber || '', 
        taskId: caseContext?.taskId || '',         
        instanceId: caseContext?.instanceId || '', 
        formKey: selectedFlow,
        ...sanitizeData(data)
      };

      const response = await api.post('/civil-cases/initiate', payload);
      const draft = response.data.data || response.data;
      
      const newCtx = {
        caseNumber: draft.entityJson?.caseNumber || draft.caseNumber,
        taskId: draft.taskId,
        instanceId: draft.instanceId,
        caseId: draft.entityJson?.caseId || draft.id
      };
      setCaseContext(newCtx);
      return newCtx;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save progress.');
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async ({ formData }) => {
    const updatedData = { ...allFormData, ...formData };
    setAllFormData(updatedData);
    
    try {
      // 1. Save progress first. This returns the latest IDs from the DB.
      const freshContext = await saveDraft(updatedData);
      
      if (step < 4) {
        setStep(step + 1);
        toast.info(`Step ${step} completed. Progress saved.`);
      } else {
        // 2. Final Step: Trigger full task completion
        toast.loading("Finalizing filing...", { id: "filing-toast" });
        await completeFiling(updatedData, freshContext);
        toast.success("Filing completed successfully!", { id: "filing-toast" });
      }
    } catch (e) {
      console.error("Submission interrupted:", e);
      toast.error("Filing failed. Please check the form and try again.", { id: "filing-toast" });
    }
  };

  const completeFiling = async (data, explicitContext = null) => {
    setSubmitting(true);
    const ctx = explicitContext || caseContext;
    
    if (!ctx || !ctx.taskId) {
      toast.error("Process IDs are missing. Try saving as draft first.");
      setSubmitting(false);
      return;
    }

    try {
       const finalPayload = {
         status: 'submit',
         processKey: 'ftha_biher_main',
         caseNumber: ctx.caseNumber,
         taskId: ctx.taskId,
         instanceId: ctx.instanceId,
         formKey: selectedFlow,
         ...sanitizeData(data)
       };

       await api.post(`/civil-cases/tasks/complete?caseId=${ctx.caseId}&taskId=${ctx.taskId}&formKey=${selectedFlow}`, finalPayload);
       onCaseCreated({ id: ctx.caseId, caseNumber: ctx.caseNumber });
    } catch (err) {
       console.error("Task Completion Error:", err);
       throw err; 
    } finally {
       setSubmitting(false);
    }
  };

  const stepTitles = ["General Info", "Plaintiffs", "Defendants", "Evidence & Witness"];

  return (
    <div className="initiation-wizard">
      <div className="wizard-progress-bar mb-4" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
         <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            {stepTitles.map((t, i) => (
                <div key={i} style={{ 
                    flex: 1, 
                    textAlign: 'center', 
                    padding: '0.5rem', 
                    borderBottom: i + 1 <= step ? '3px solid var(--accent-color)' : '3px solid var(--glass-border)',
                    color: i + 1 <= step ? 'var(--text-color)' : 'var(--text-muted)',
                    fontWeight: i + 1 === step ? '600' : '400',
                    transition: 'all 0.3s'
                }}>
                   {i+1}. {t}
                </div>
            ))}
         </div>
         {caseContext && (
             <div className="text-center p-text-muted mt-2" style={{ fontSize: '0.85rem' }}>
                Draft Ref: <span className="text-accent">{caseContext.caseNumber}</span>
             </div>
         )}
      </div>

      <div className="wizard-body">
        {loading ? (
          <div className="fullscreen-center" style={{ height: '300px' }}>
             <div className="spin text-gradient" style={{ width: '40px', height: '40px', border: '4px solid', borderRadius: '50%', borderTopColor: 'transparent' }} />
             <p className="mt-3 p-text-muted">Loading Step {step}...</p>
          </div>
        ) : schemas[step - 1] ? (
          <div className="rise-in rjsf-glass-container">
              <h2 className="mb-4">Step {step}: {stepTitles[step - 1]}</h2>
              <Form 
                schema={schemas[step - 1]} 
                uiSchema={uiDef} 
                validator={validator}
                formData={allFormData}
                onChange={({ formData }) => {
                  console.log("Wizard Step Update:", formData);
                  setAllFormData(prev => ({ ...prev, ...formData }));
                }}
                onSubmit={handleNext}
                showErrorList={true}
                formContext={{ caseNumber: caseContext?.caseNumber }}
                fields={{ CentralFileWidget }}
                widgets={{ 
                   CentralFileWidget: CentralFileWidget,
                   CourtSelectorWidget: CourtSelectorWidget 
                 }}
                className="custom-rjsf"
              >
                <div className="d-flex jc-between mt-4 border-top pt-4">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => step === 1 ? onCancel() : setStep(step - 1)} 
                    disabled={submitting}
                  >
                    {step === 1 ? 'Cancel' : 'Back'}
                  </button>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                     {caseContext && (
                         <button type="button" className="btn btn-secondary" onClick={() => saveDraft(allFormData).then(() => toast.success("Draft saved!"))} disabled={submitting}>
                           Manual Save
                         </button>
                     )}
                     <button type="submit" className="btn btn-primary" disabled={submitting}>
                       {submitting ? 'Processing...' : (step === 4 ? 'Complete Filing' : 'Save & Next')}
                     </button>
                  </div>
                </div>
              </Form>

              {/* LIVE DEBUG VIEW */}
              <div className="mt-4 p-3" style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '12px', border: '1px solid var(--accent-light)' }}>
                 <div className="d-flex jc-between ai-center mb-2">
                    <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Wizard State JSON (Debug)</span>
                    <span className="badge badge-primary" style={{ fontSize: '10px' }}>Step: {step}</span>
                 </div>
                 <pre style={{ 
                    fontSize: '11px', 
                    margin: 0, 
                    maxHeight: '150px', 
                    overflowY: 'auto', 
                    color: '#60a5fa',
                    fontFamily: 'monospace'
                 }}>
                    {JSON.stringify(allFormData, null, 2)}
                 </pre>
              </div>
          </div>
        ) : (
          <p className="p-text-muted">No schema available for this step.</p>
        )}
      </div>
    </div>
  );
}
