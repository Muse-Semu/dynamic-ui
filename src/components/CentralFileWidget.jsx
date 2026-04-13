import React, { useState } from 'react';
import { UploadCloud, CheckCircle, Loader2, FileText, ImageIcon, Eye, XCircle } from 'lucide-react';
import api from '../services/api';
import { toast } from 'sonner';

export default function CentralFileWidget(props) {
  const { id, name, value, formData, required, disabled, readonly, onChange, multiple, schema, options } = props;
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  // Robust value detection for RJSF
  // 1. Objects/Primitives usually come in 'value' (Widget mode)
  // 2. Arrays or complex subtrees usually come in 'formData' (Field mode)
  const isArray = schema?.type === 'array' || multiple || options?.isArray === true;
  
  let effectiveValue = value;
  if (effectiveValue === undefined || effectiveValue === null) {
      effectiveValue = (name && formData?.[name]) ? formData[name] : formData;
  }

  // Final fallback: if we are an array field, ensure we have an array
  if (isArray && !Array.isArray(effectiveValue)) {
      effectiveValue = [];
  }

  const handleFileChange = async (event) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setProgress(0);

    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const payload = new FormData();
        payload.append('file', file);
        const caseNumber = props.formContext?.caseNumber || props.registry?.formContext?.caseNumber || 'DRAFT';
        payload.append('caseNumber', caseNumber);
        
        const res = await api.post('http://172.16.0.58:4487/api/v2/doc/documents/upload', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
             const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
             setProgress(percentCompleted);
          }
        });
        const doc = res.data.data ? res.data.data : res.data;
        
        // Normalize IDs for schema compatibility
        if (doc.id && !doc.documentId) doc.documentId = parseInt(doc.id);
        if (doc.documentId && !doc.id) doc.id = doc.documentId;
        if (schema?.title) doc.documentCategory = schema.title;
        
        return doc;
      });

      const newDocs = await Promise.all(uploadPromises);
      
      if (isArray) {
        const currentList = Array.isArray(effectiveValue) ? effectiveValue : [];
        onChange([...currentList, ...newDocs]);
      } else {
        onChange(newDocs[0]);
      }
      
      toast.success("Document(s) uploaded successfully.");
    } catch (err) {
      console.error("CentralFileWidget Upload Error:", err);
      toast.error('Failed to upload Document.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (event.target) event.target.value = null; 
    }
  };

  const handleRemove = (itemToRemove) => {
      if (isArray && Array.isArray(effectiveValue)) {
          onChange(effectiveValue.filter(item => item !== itemToRemove));
      } else {
          onChange(undefined);
      }
  };

  const getDisplayName = (item) => {
      if (!item || typeof item !== 'object') return 'Attached Document';
      return item.objectName || item.fileName || `Document #${item.documentId || item.id}`;
  };

  const getFileIcon = (item) => {
    const name = getDisplayName(item).toLowerCase();
    if (name.endsWith('.pdf')) return <FileText size={20} className="text-accent" />;
    if (name.match(/\.(jpg|jpeg|png|gif)$/)) return <ImageIcon size={20} className="text-secondary" color="#10b981" />;
    return <FileText size={20} className="p-text-muted" />;
  };

  const renderDocItem = (item, index) => {
    if (!item || typeof item !== 'object' || (!item.documentId && !item.id)) return null;
    return (
      <div key={index} className="rise-in" style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '0.75rem 1rem', 
          background: 'rgba(255,255,255,0.02)', 
          border: '1px solid var(--glass-border)', 
          borderRadius: '12px',
          marginBottom: '0.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', overflow: 'hidden' }}>
          {getFileIcon(item)}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {getDisplayName(item)}
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ID: {item.documentId || item.id}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <a 
            href={`http://172.16.0.58:4487/api/v2/doc/documents/download/${item.documentId || item.id}`} 
            target="_blank" 
            rel="noopener noreferrer"
            title="Preview Document"
            style={{ color: 'var(--accent-color)', display: 'flex', alignItems: 'center' }}
          >
            <Eye size={18} />
          </a>
          {!readonly && (
            <button 
              type="button" 
              onClick={() => handleRemove(item)} 
              style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}
              title="Remove Document"
            >
              <XCircle size={18} />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="central-file-widget" style={{ marginBottom: '1.5rem' }}>
      {schema?.title && <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>{schema.title}</label>}
      <div style={{
          position: 'relative',
          padding: '1.5rem',
          border: '2px dashed var(--glass-border)',
          borderRadius: '16px',
          background: 'rgba(255,255,255,0.01)',
          textAlign: 'center',
          transition: 'all 0.3s ease',
          cursor: 'pointer',
          opacity: disabled || readonly || uploading ? 0.6 : 1
      }} onMouseOver={e => e.currentTarget.style.borderColor = 'var(--accent-color)'} onMouseOut={e => e.currentTarget.style.borderColor = 'var(--glass-border)'}>
          <input
            id={id}
            type="file"
            multiple={isArray}
            disabled={disabled || readonly || uploading}
            onChange={handleFileChange}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0, cursor: 'pointer', zIndex: 10 }}
          />
          
          {uploading ? (
             <div className="d-flex" style={{ flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <Loader2 size={32} className="spin text-gradient" />
                <div style={{ color: 'var(--text-main)', fontWeight: 500 }}>Uploading: {progress}%</div>
                <div style={{ width: '100%', maxWidth: '200px', height: '4px', background: 'var(--glass-border)', borderRadius: '99px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: 'var(--accent-color)', width: `${progress}%` }} />
                </div>
             </div>
          ) : (
             <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <UploadCloud size={32} className="text-accent" style={{ marginBottom: '0.5rem' }} />
                <span style={{ fontSize: '14px', fontWeight: 500 }}>Drop file{(isArray) ? 's' : ''} here or click to upload</span>
                <span className="p-text-muted" style={{ fontSize: '11px' }}>Maximum size: 20MB</span>
             </div>
          )}
      </div>

      {effectiveValue && (
         <div style={{ marginTop: '1rem' }}>
             {isArray && Array.isArray(effectiveValue) 
                ? effectiveValue.map((item, i) => renderDocItem(item, i)) 
                : renderDocItem(effectiveValue, 0)}
         </div>
      )}
    </div>
  );
}

