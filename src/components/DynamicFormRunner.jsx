import React, { useState, useEffect } from 'react';
import Form from '@rjsf/core';
import validator from '@rjsf/validator-ajv8';
import { schemaEngine } from '../services/SchemaEngine';

export function DynamicFormRunner({ formKey, initialData = {}, onSubmit, onCancel }) {
  const [schemaData, setSchemaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function fetchSchema() {
      try {
        setLoading(true);
        setError(null);
        // Returns the database DynamicFormSchema entity
        const data = await schemaEngine.getSchema(formKey);
        
        if (mounted) {
          setSchemaData({
            schema: typeof data.schemaDefinition === 'string' ? JSON.parse(data.schemaDefinition) : data.schemaDefinition,
            uiSchema: typeof data.uiSchema === 'string' ? JSON.parse(data.uiSchema) : (data.uiSchema || {})
          });
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || 'Failed to load form schema');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchSchema();

    return () => { mounted = false; };
  }, [formKey]);

  if (loading) {
    return <div className="p-text-muted mt-4">Loading dynamic schema for {formKey}...</div>;
  }

  if (error || !schemaData) {
    return (
      <div className="alert alert-danger mt-4">
        <h4>Error Loading Form</h4>
        <p>{error}</p>
        <button className="btn btn-secondary mt-2" onClick={onCancel}>Back</button>
      </div>
    );
  }

  return (
    <div className="dynamic-form-wrap mt-4">
      <h3 className="section-title mb-4">{schemaData.schema.title || formKey.toUpperCase()}</h3>
      {schemaData.schema.description && <p className="p-text-muted mb-4">{schemaData.schema.description}</p>}
      
      <Form
        schema={schemaData.schema}
        widgets={{
           "uri": require('./CentralFileWidget').default,
           "court-selector": require('./CourtSelectorWidget').default
        }}
        uiSchema={{
          ...schemaData.uiSchema,
          "ui:submitButtonOptions": {
            norender: true
          }
        }}
        validator={validator}
        formData={initialData}
        onSubmit={(e) => onSubmit(e.formData)}
        showErrorList={false}
      >
        <div className="btn-container mt-4 pt-4 border-top">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary">Submit Task</button>
        </div>
      </Form>
    </div>
  );
}
