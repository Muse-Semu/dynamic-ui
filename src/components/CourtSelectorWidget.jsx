import React, { useState, useMemo } from 'react';
import { Search, MapPin, Building, GraduationCap, Gavel } from 'lucide-react';

const COURT_DATA = [
  // Region / Supreme
  { id: 151, name: "የአማራ ክልል ጠቅላይ ፍርድ ቤት (Amhara Supreme Court)", level: "Region", code: "AMRGC04" },
  { id: 74, name: "ANRS Justice Bureau", level: "Region", code: "ANRSJB" },
  { id: 100, name: "ሰበር ሰሚ ችሎት (Cassation Court)", level: "Region", code: "uq25431" },
  
  // Zone / High Court
  { id: 78, name: "Bahirdar City Court", level: "ZONE", code: "BHRDCTC" },
  { id: 165, name: "Centeral Gondar Zone Court Office", level: "ZONE", code: "CGZCO" },
  { id: 156, name: "የምስራቅ ጎጃም ዞን ከፍተኛ ፍርድ ቤት (East Gojjam Zone High Court)", level: "ZONE", code: "EGZHC04" },
  { id: 161, name: "CENTRAL GONDAR ZONE PROSECUTION OFFICE", level: "ZONE", code: "CGZCO12" },
  { id: 118, name: "testinst (BahirDar City Admin)", level: "ZONE", code: "Z9QEH" },
  { id: 80, name: "AtlasPOl", level: "ZONE", code: "12" },
  { id: 86, name: "DWolloPoliceInst", level: "ZONE", code: "321QU" },
  
  // Woreda / First Instance
  { id: 121, name: "Wolo Woreda 01 Court Office", level: "Woreda", code: "WWCO01" }
];

const CourtSelectorWidget = (props) => {
  const { value, onChange, label, required } = props;
  const [selectedLevel, setSelectedLevel] = useState('ZONE'); // Default to High Court
  const [searchQuery, setSearchQuery] = useState('');

  const levels = [
    { id: 'Woreda', label: 'First Instance (Woreda)', icon: <MapPin size={14} /> },
    { id: 'ZONE', label: 'High Court (Zone)', icon: <Building size={14} /> },
    { id: 'Region', label: 'Supreme Court (Region)', icon: <Gavel size={14} /> },
  ];

  const filteredCourts = useMemo(() => {
    return COURT_DATA.filter(c => 
      c.level === selectedLevel && 
      (c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
       c.code.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [selectedLevel, searchQuery]);

  return (
    <div className="court-selector-widget mb-4">
      <label className="form-label d-block mb-2" style={{ fontWeight: 600, color: 'var(--text-main)' }}>
        {label} {required && <span className="text-danger">*</span>}
      </label>
      
      {/* Level Selection Tabs */}
      <div className="d-flex mb-3 glass-tab-container p-1" style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '8px', gap: '4px' }}>
        {levels.map(level => (
          <button
            key={level.id}
            type="button"
            className={`btn flex-1 d-flex ai-center jc-center gap-2 ${selectedLevel === level.id ? 'btn-primary shadow-sm' : 'btn-ghost'}`}
            style={{ fontSize: '12px', padding: '0.6rem', transition: 'all 0.2s' }}
            onClick={() => {
              setSelectedLevel(level.id);
              setSearchQuery('');
            }}
          >
            {level.icon}
            {level.label}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="position-relative mb-2">
        <div className="position-absolute" style={{ left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
          <Search size={16} />
        </div>
        <input 
          type="text"
          className="form-control"
          style={{ paddingLeft: '40px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)' }}
          placeholder={`Search ${selectedLevel.toLowerCase()} courts...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Court List Container */}
      <div 
        className="court-list-scroll card-glass" 
        style={{ 
          maxHeight: '240px', 
          overflowY: 'auto', 
          border: '1px solid var(--glass-border)',
          borderRadius: '8px',
          background: 'rgba(0,0,0,0.1)'
        }}
      >
        {filteredCourts.length > 0 ? (
          filteredCourts.map(court => (
            <div 
              key={court.id}
              className={`court-item p-3 d-flex ai-center jc-between border-bottom ${value === court.code ? 'active-court' : ''}`}
              style={{ 
                cursor: 'pointer', 
                borderBottomColor: 'var(--glass-border)',
                background: value === court.code ? 'rgba(var(--primary-rgb), 0.1)' : 'transparent'
              }}
              onClick={() => {
                onChange(court.code);
                // Dispatch a custom event so the form wrapper can capture the name
                window.dispatchEvent(new CustomEvent('courtSelected', {
                   detail: { code: court.code, name: court.name }
                }));
              }}
            >
              <div>
                <div style={{ fontWeight: 500, color: value === court.code ? 'var(--primary)' : 'var(--text-main)' }}>
                  {court.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Code: {court.code} • Institution ID: #{court.id}
                </div>
              </div>
              {value === court.code && (
                <div className="badge badge-primary-subtle" style={{ borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  ✓
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="p-4 text-center text-muted" style={{ fontSize: '13px' }}>
            No courts found for "{searchQuery}" at this level.
          </div>
        )}
      </div>

      {value && (
        <div className="mt-2" style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 500 }}>
          Target Selection: {COURT_DATA.find(c => c.code === value)?.name}
        </div>
      )}
    </div>
  );
};

export default CourtSelectorWidget;
