import React, { useState, useEffect } from 'react';
import Form from '@rjsf/core';
import validator from '@rjsf/validator-ajv8';
import api from '../services/api';
import { toast } from 'sonner';
import S3FileWidget from './S3FileWidget';

export default function CaseInitiationFlow({ onCaseCreated, onCancel }) {
  const [schemaDef, setSchemaDef] = useState(null);
  const [uiDef, setUiDef] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFlow, setSelectedFlow] = useState('plaint-filing');

  useEffect(() => {
    async function fetchSchema() {
      setLoading(true);
      try {
        const res = await api.get(`/civil-cases/schemas/${selectedFlow}/ui`);
        setSchemaDef(res.data.schemaDefinition);
        setUiDef(res.data.uiSchema || {});
      } catch (err) {
        toast.error("Failed to load dynamic schema from Camunda backend.");
      } finally {
        setLoading(false);
      }
    }
    fetchSchema();
  }, [selectedFlow]);

  const handleSubmit = async ({ formData }) => {
    setSubmitting(true);
    try {
      const payload = {
        formKey: selectedFlow,
        formData: formData
      };
      
      const response = await api.post('/civil-cases', payload);
      toast.success(`Workflow Initialized! Case ID: ${response.data.id}`);
      onCaseCreated(response.data);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to initialize workflow.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="initiation-wizard">
      <div className="wizard-progress" style={{ display: 'flex', gap: '1rem', background: 'transparent', borderBottom: '1px solid var(--glass-border)' }}>
        <button 
          className={`btn ${selectedFlow === 'plaint-filing' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setSelectedFlow('plaint-filing')}
        >
          Statement of Claim
        </button>
        <button 
          className={`btn ${selectedFlow === 'advocate-licensing' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setSelectedFlow('advocate-licensing')}
        >
          Advocate Licensing
        </button>
      </div>

      <div className="wizard-body">
        {loading ? (
          <div className="fullscreen-center" style={{ height: '200px' }}>
            <div className="spin text-gradient" style={{ width: '30px', height: '30px', border: '3px solid', borderRadius: '50%', borderTopColor: 'transparent' }} />
            <p className="mt-3 p-text-muted">Fetching Schema Definition...</p>
          </div>
        ) : schemaDef ? (
          <div className="rise-in rjsf-glass-container">
            <Form 
              schema={schemaDef} 
              uiSchema={uiDef} 
              validator={validator}
              onSubmit={handleSubmit}
              showErrorList={false}
              widgets={{ "uri": S3FileWidget }}
              className="custom-rjsf"
            >
              <div className="d-flex jc-between mt-4 border-top pt-4">
                <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Authenticating & Initializing...' : 'Submit to Engine'}
                </button>
              </div>
            </Form>
          </div>
        ) : (
          <p className="p-text-muted">No schema available.</p>
        )}
      </div>
    </div>
  );
}
