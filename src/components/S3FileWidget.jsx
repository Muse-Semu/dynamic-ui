import React, { useState } from 'react';
import { UploadCloud, CheckCircle, Loader2 } from 'lucide-react';
import api from '../services/api';
import { toast } from 'sonner';

export default function S3FileWidget(props) {
  const { id, value, required, disabled, readonly, onChange, multiple } = props;
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileChange = async (event) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setProgress(0);

    try {
      if (multiple) {
        // Handle array of uploads seamlessly
        const uploadPromises = Array.from(files).map(async (file) => {
          const formData = new FormData();
          formData.append('file', file);
          const res = await api.post('/civil-cases/documents/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            onUploadProgress: (progressEvent) => {
               const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
               setProgress(percentCompleted);
            }
          });
          return res.data.url;
        });

        const urls = await Promise.all(uploadPromises);
        
        // Merge with existing array values native to JSONSchema
        const existingUrls = Array.isArray(value) ? value : [];
        onChange([...existingUrls, ...urls]);
        
      } else {
        // Solo File Upload
        const file = files[0];
        const formData = new FormData();
        formData.append('file', file);
        
        const res = await api.post('/civil-cases/documents/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
               const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
               setProgress(percentCompleted);
          }
        });
        
        // Pass strictly the generated URL string back into the schema structure mapping
        onChange(res.data.url);
      }
      
      toast.success("File securely localized to MinIO Engine!");
    } catch (err) {
      console.error(err);
      toast.error('Native file stream failed due to CORS or Network interlace.');
    } finally {
      setUploading(false);
      setProgress(0);
      // Clean up input value so user can upload same file again if they cancel
      event.target.value = null; 
    }
  };

  const handleRemove = (urlToRemove) => {
      if (multiple && Array.isArray(value)) {
          onChange(value.filter(url => url !== urlToRemove));
      } else {
          onChange(undefined);
      }
  };

  return (
    <div className="s3-file-widget" style={{ marginBottom: '1rem' }}>
      {/* Visual Upload Dropzone Area */}
      <div style={{
          position: 'relative',
          padding: '2rem',
          border: '2px dashed var(--glass-border)',
          borderRadius: '12px',
          background: 'rgba(255,255,255,0.03)',
          textAlign: 'center',
          transition: 'all 0.3s ease',
          opacity: disabled || readonly || uploading ? 0.6 : 1
      }}>
          <input
            id={id}
            type="file"
            multiple={multiple}
            disabled={disabled || readonly || uploading}
            onChange={handleFileChange}
            style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0, cursor: 'pointer', zIndex: 10
            }}
          />
          
          {uploading ? (
             <div className="d-flex" style={{ flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <Loader2 size={32} className="spin text-gradient" />
                <div style={{ color: 'var(--text-main)', fontWeight: 500 }}>Streaming Payload: {progress}%</div>
                <div style={{ width: '100%', maxWidth: '300px', height: '6px', background: 'var(--glass-border)', borderRadius: '99px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: 'linear-gradient(90deg, #3b82f6, #60a5fa)', width: `${progress}%`, transition: 'width 0.2s linear' }} />
                </div>
             </div>
          ) : (
             <>
                <UploadCloud size={42} color="var(--accent-color)" style={{ marginBottom: '1rem' }} />
                <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-main)' }}>Secure Binary Upload</h4>
                <p className="p-text-muted" style={{ margin: 0, fontSize: '13px' }}>Click or drag a file here to intercept direct to S3 bucket</p>
             </>
          )}
      </div>

      {/* Render uploaded URLs mapped within Schema State natively */}
      {value && (
         <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
             {(multiple && Array.isArray(value)) ? value.map((url, i) => (
                 <div key={i} className="rise-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: 'var(--surface-color)', border: '1px solid var(--accent-color)', borderRadius: '8px' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                         <CheckCircle size={18} color="var(--success)" />
                         <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', maxWidth: '300px' }}>{url.split('/').pop()}</span>
                     </div>
                     {!readonly && <button type="button" onClick={(e) => { e.preventDefault(); handleRemove(url); }} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>Revoke Link</button>}
                 </div>
             )) : (
                 <div className="rise-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: 'var(--surface-color)', border: '1px solid var(--accent-color)', borderRadius: '8px' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                         <CheckCircle size={18} color="var(--success)" />
                         <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', maxWidth: '300px' }}>{typeof value === 'string' ? value.split('/').pop() : 'Attached Object'}</span>
                     </div>
                     {!readonly && <button type="button" onClick={(e) => { e.preventDefault(); handleRemove(value); }} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>Revoke Link</button>}
                 </div>
             )}
         </div>
      )}
    </div>
  );
}
