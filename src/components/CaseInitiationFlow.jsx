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
          const isDoc = (v) => v && (v.type === 'object' && v.properties?.documentId) || (v.type === 'array' && v.items?.properties?.documentId);
          if (isDoc(val)) {
            newUiDef[key] = { "ui:field": "CentralFileWidget" };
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

  const saveDraft = async (data) => {
    setSubmitting(true);
    try {
      // 1. Unify all documents from all fields into 'documents' array for backend
      const documents = [];
      Object.entries(data).forEach(([fieldName, value]) => {
          if (!value) return;
          const isDocField = (v) => v && (v.documentId || (Array.isArray(v) && v.length > 0 && v[0].documentId));
          if (isDocField(value)) {
              if (Array.isArray(value)) {
                  value.forEach(doc => documents.push({ ...doc, documentCategory: fieldName }));
              } else {
                  documents.push({ ...value, documentCategory: fieldName });
              }
          }
      });

      const payload = {
        status: 'draft',
        processKey: 'ftha_biher_main',
        caseNumber: caseContext?.caseNumber || '', 
        taskId: caseContext?.taskId || '',         
        instanceId: caseContext?.instanceId || '', 
        formKey: selectedFlow,
        ...data,
        documents: documents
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
      await saveDraft(updatedData);
      if (step < 4) {
        setStep(step + 1);
        toast.info(`Step ${step} completed. Progress saved.`);
      } else {
        // Complete Filing
        await completeFiling(updatedData);
      }
    } catch (e) {
      // toast shown in saveDraft
    }
  };

  const completeFiling = async (data) => {
    setSubmitting(true);
    try {
       const documents = [];
       Object.entries(data).forEach(([fieldName, value]) => {
           if (!value) return;
           const isDocField = (v) => v && (v.documentId || (Array.isArray(v) && v.length > 0 && v[0].documentId));
           if (isDocField(value)) {
               if (Array.isArray(value)) value.forEach(doc => documents.push({ ...doc, documentCategory: fieldName }));
               else documents.push({ ...value, documentCategory: fieldName });
           }
       });

       const finalPayload = {
         status: 'submit',
         processKey: 'ftha_biher_main',
         caseNumber: caseContext.caseNumber,
         taskId: caseContext.taskId,
         instanceId: caseContext.instanceId,
         formKey: selectedFlow,
         ...data,
         documents: documents
       };

       await api.post(`/civil-cases/tasks/complete?caseId=${caseContext.caseId}&taskId=${caseContext.taskId}&formKey=${selectedFlow}`, finalPayload);
       toast.success("Filing completed successfully!");
       onCaseCreated({ id: caseContext.caseId, caseNumber: caseContext.caseNumber });
    } catch (err) {
       toast.error("Failed to complete filing.");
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
                onSubmit={handleNext}
                showErrorList={false}
                formContext={{ caseNumber: caseContext?.caseNumber }}
                fields={{ CentralFileWidget }}
                widgets={{ CourtSelectorWidget }}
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
          </div>
        ) : (
          <p className="p-text-muted">No schema available for this step.</p>
        )}
      </div>
    </div>
  );
}

