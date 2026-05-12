import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '../hooks/useApi';
import type { PatientRecord, Condition, Medication, Allergy, Device, EmergencyContact } from '../types';
import {
  FileText, Heart, Pill, AlertCircle, Wifi, Users, Shield,
  Plus, Trash2, Edit, Check, X, ChevronDown, ChevronUp, Download
} from 'lucide-react';

type Tab = 'profile' | 'conditions' | 'medications' | 'allergies' | 'polst' | 'devices' | 'contacts';

export default function Records() {
  const { user } = useAuth();
  const { patientId: paramId } = useParams();
  const api = useApi();

  const profileId = paramId || user?.patientProfileId;
  const [record, setRecord] = useState<PatientRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [error, setError] = useState('');

  const load = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const r = await api.get<PatientRecord>(`/api/patients/${profileId}`);
      setRecord(r);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [profileId]);

  if (!profileId) return (
    <div className="card text-center py-12 text-gray-400">
      <FileText size={40} className="mx-auto mb-3 opacity-30" />
      <p>No patient profile linked to your account.</p>
    </div>
  );

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-16 bg-gray-200 rounded-xl" /><div className="h-64 bg-gray-200 rounded-xl" /></div>;
  if (error) return <div className="text-red-600 p-4">{error}</div>;
  if (!record) return null;

  const tabs: { id: Tab; label: string; icon: any; count?: number }[] = [
    { id: 'profile', label: 'Profile', icon: Heart },
    { id: 'conditions', label: 'Conditions', icon: Heart, count: record.conditions.length },
    { id: 'medications', label: 'Medications', icon: Pill, count: record.medications.length },
    { id: 'allergies', label: 'Allergies', icon: AlertCircle, count: record.allergies.length },
    { id: 'polst', label: 'POLST / Directive', icon: Shield },
    { id: 'devices', label: 'Devices', icon: Wifi, count: record.devices.length },
    { id: 'contacts', label: 'Emergency Contacts', icon: Users, count: record.contacts.length },
  ];

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FileText className="text-green-600" size={26} /> Health Records
          </h1>
          <p className="text-gray-500 mt-1">
            {record.profile.first_name} {record.profile.last_name} — DOB: {record.profile.date_of_birth}
          </p>
        </div>
        <div className="flex gap-2">
          {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].includes(record.profile.blood_type) && (
            <span className="badge-red text-sm px-3 py-1 font-bold">{record.profile.blood_type}</span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === t.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            <t.icon size={15} />
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span className={`text-xs rounded-full w-5 h-5 flex items-center justify-center ${activeTab === t.id ? 'bg-blue-100 text-blue-700' : 'bg-gray-200'}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="card">
        {activeTab === 'profile' && <ProfileTab record={record} profileId={profileId} onSave={load} api={api} />}
        {activeTab === 'conditions' && <ConditionsTab record={record} profileId={profileId} onSave={load} api={api} />}
        {activeTab === 'medications' && <MedicationsTab record={record} profileId={profileId} onSave={load} api={api} />}
        {activeTab === 'allergies' && <AllergiesTab record={record} profileId={profileId} onSave={load} api={api} />}
        {activeTab === 'polst' && <POLSTTab record={record} profileId={profileId} onSave={load} api={api} />}
        {activeTab === 'devices' && <DevicesTab record={record} profileId={profileId} onSave={load} api={api} />}
        {activeTab === 'contacts' && <ContactsTab record={record} profileId={profileId} onSave={load} api={api} />}
      </div>
    </div>
  );
}

function ProfileTab({ record, profileId, onSave, api }: any) {
  const p = record.profile;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    dateOfBirth: p.date_of_birth || '', gender: p.gender || '',
    bloodType: p.blood_type || '', heightCm: p.height_cm || '',
    weightKg: p.weight_kg || '', address: p.address || '',
    city: p.city || '', state: p.state || '', zip: p.zip || '',
    insuranceProvider: p.insurance_provider || '', insuranceId: p.insurance_id || '',
  });

  const save = async () => {
    await api.put(`/api/patients/${profileId}/profile`, form);
    setEditing(false);
    onSave();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-gray-900">Patient Profile</h3>
        <button onClick={() => setEditing(!editing)} className="btn-secondary text-sm flex items-center gap-2">
          <Edit size={14} /> {editing ? 'Cancel' : 'Edit'}
        </button>
      </div>

      {editing ? (
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Date of Birth', key: 'dateOfBirth', type: 'date' },
            { label: 'Gender', key: 'gender' },
            { label: 'Blood Type', key: 'bloodType' },
            { label: 'Height (cm)', key: 'heightCm', type: 'number' },
            { label: 'Weight (kg)', key: 'weightKg', type: 'number' },
            { label: 'Address', key: 'address' },
            { label: 'City', key: 'city' },
            { label: 'State', key: 'state' },
            { label: 'ZIP', key: 'zip' },
            { label: 'Insurance Provider', key: 'insuranceProvider' },
            { label: 'Insurance ID', key: 'insuranceId' },
          ].map(({ label, key, type }) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input type={type || 'text'} className="input"
                value={(form as any)[key]}
                onChange={e => setForm({ ...form, [key]: e.target.value })} />
            </div>
          ))}
          <div className="col-span-2">
            <button className="btn-primary" onClick={save}>Save Changes</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-y-4">
          {[
            ['Name', `${p.first_name} ${p.last_name}`],
            ['Email', p.email],
            ['Phone', p.user_phone || '—'],
            ['Date of Birth', p.date_of_birth || '—'],
            ['Gender', p.gender || '—'],
            ['Blood Type', p.blood_type || '—'],
            ['Height', p.height_cm ? `${p.height_cm} cm` : '—'],
            ['Weight', p.weight_kg ? `${p.weight_kg} kg` : '—'],
            ['Address', p.address ? `${p.address}, ${p.city}, ${p.state} ${p.zip}` : '—'],
            ['Insurance', p.insurance_provider ? `${p.insurance_provider} · ${p.insurance_id}` : '—'],
          ].map(([label, val]) => (
            <div key={label}>
              <p className="text-xs text-gray-400 mb-0.5">{label}</p>
              <p className="text-sm font-medium text-gray-900">{val}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ConditionsTab({ record, profileId, onSave, api }: any) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ condition: '', icd10Code: '', diagnosedDate: '', status: 'active', notes: '' });

  const add = async () => {
    await api.post(`/api/patients/${profileId}/conditions`, form);
    setAdding(false);
    setForm({ condition: '', icd10Code: '', diagnosedDate: '', status: 'active', notes: '' });
    onSave();
  };

  const remove = async (id: string) => {
    if (!confirm('Remove this condition?')) return;
    await api.del(`/api/patients/${profileId}/conditions/${id}`);
    onSave();
  };

  const statusBadge = (s: string) => s === 'active' ? 'badge-red' : s === 'chronic' ? 'badge-yellow' : 'badge-gray';

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Medical Conditions</h3>
        <button onClick={() => setAdding(!adding)} className="btn-primary text-sm flex items-center gap-2">
          <Plus size={14} /> Add
        </button>
      </div>

      {adding && (
        <div className="bg-blue-50 rounded-lg p-4 mb-4 grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Condition *</label>
            <input className="input" value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value })} placeholder="e.g. Hypertension" />
          </div>
          <div>
            <label className="label">ICD-10 Code</label>
            <input className="input" value={form.icd10Code} onChange={e => setForm({ ...form, icd10Code: e.target.value })} placeholder="e.g. I10" />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="chronic">Chronic</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
          <div>
            <label className="label">Diagnosed Date</label>
            <input type="date" className="input" value={form.diagnosedDate} onChange={e => setForm({ ...form, diagnosedDate: e.target.value })} />
          </div>
          <div>
            <label className="label">Notes</label>
            <input className="input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="col-span-2 flex gap-2">
            <button className="btn-primary text-sm" onClick={add} disabled={!form.condition}>Save</button>
            <button className="btn-secondary text-sm" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {record.conditions.length === 0 && !adding ? (
        <p className="text-gray-400 text-sm py-4">No conditions recorded.</p>
      ) : (
        <div className="space-y-2">
          {record.conditions.map((c: Condition) => (
            <div key={c.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">{c.condition}</span>
                  {c.icd10_code && <span className="text-xs text-gray-400">({c.icd10_code})</span>}
                  <span className={statusBadge(c.status)}>{c.status}</span>
                </div>
                {c.notes && <p className="text-xs text-gray-400 mt-0.5">{c.notes}</p>}
              </div>
              <button onClick={() => remove(c.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MedicationsTab({ record, profileId, onSave, api }: any) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', dose: '', frequency: '', route: 'oral', prescriber: '', startDate: '', notes: '' });

  const add = async () => {
    await api.post(`/api/patients/${profileId}/medications`, form);
    setAdding(false);
    setForm({ name: '', dose: '', frequency: '', route: 'oral', prescriber: '', startDate: '', notes: '' });
    onSave();
  };

  const remove = async (id: string) => {
    if (!confirm('Discontinue this medication?')) return;
    await api.del(`/api/patients/${profileId}/medications/${id}`);
    onSave();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Current Medications</h3>
        <button onClick={() => setAdding(!adding)} className="btn-primary text-sm flex items-center gap-2">
          <Plus size={14} /> Add
        </button>
      </div>

      {adding && (
        <div className="bg-blue-50 rounded-lg p-4 mb-4 grid grid-cols-2 gap-3">
          {[
            { label: 'Medication Name *', key: 'name', placeholder: 'e.g. Metoprolol' },
            { label: 'Dose *', key: 'dose', placeholder: 'e.g. 50mg' },
            { label: 'Frequency *', key: 'frequency', placeholder: 'e.g. once daily' },
            { label: 'Prescriber', key: 'prescriber', placeholder: 'Dr. Name' },
          ].map(({ label, key, placeholder }) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input className="input" placeholder={placeholder}
                value={(form as any)[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
            </div>
          ))}
          <div>
            <label className="label">Route</label>
            <select className="input" value={form.route} onChange={e => setForm({ ...form, route: e.target.value })}>
              {['oral', 'sublingual', 'inhaled', 'topical', 'subcutaneous', 'intravenous', 'intramuscular', 'rectal', 'other'].map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" className="input" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
          </div>
          <div className="col-span-2 flex gap-2">
            <button className="btn-primary text-sm" onClick={add} disabled={!form.name || !form.dose || !form.frequency}>Save</button>
            <button className="btn-secondary text-sm" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {record.medications.length === 0 && !adding ? (
        <p className="text-gray-400 text-sm py-4">No medications recorded.</p>
      ) : (
        <div className="space-y-2">
          {record.medications.map((m: Medication) => (
            <div key={m.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Pill size={16} className="text-blue-700" />
              </div>
              <div className="flex-1">
                <span className="text-sm font-medium text-gray-900">{m.name}</span>
                <span className="text-xs text-gray-400 ml-2">{m.dose} · {m.frequency} · {m.route}</span>
                {m.prescriber && <span className="text-xs text-gray-400"> · Rx: {m.prescriber}</span>}
              </div>
              <button onClick={() => remove(m.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AllergiesTab({ record, profileId, onSave, api }: any) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ allergen: '', type: 'drug', reaction: '', severity: 'moderate', notes: '' });

  const add = async () => {
    await api.post(`/api/patients/${profileId}/allergies`, form);
    setAdding(false);
    setForm({ allergen: '', type: 'drug', reaction: '', severity: 'moderate', notes: '' });
    onSave();
  };

  const remove = async (id: string) => {
    if (!confirm('Remove this allergy?')) return;
    await api.del(`/api/patients/${profileId}/allergies/${id}`);
    onSave();
  };

  const severityColors: Record<string, string> = {
    'life-threatening': 'badge-red',
    severe: 'badge-red',
    moderate: 'badge-yellow',
    mild: 'badge-gray',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Allergies</h3>
        <button onClick={() => setAdding(!adding)} className="btn-primary text-sm flex items-center gap-2">
          <Plus size={14} /> Add
        </button>
      </div>

      {adding && (
        <div className="bg-orange-50 rounded-lg p-4 mb-4 grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Allergen *</label>
            <input className="input" value={form.allergen} onChange={e => setForm({ ...form, allergen: e.target.value })} placeholder="e.g. Penicillin" />
          </div>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              <option value="drug">Drug</option>
              <option value="food">Food</option>
              <option value="environmental">Environmental</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Severity *</label>
            <select className="input" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value })}>
              <option value="mild">Mild</option>
              <option value="moderate">Moderate</option>
              <option value="severe">Severe</option>
              <option value="life-threatening">Life-threatening</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Reaction *</label>
            <input className="input" value={form.reaction} onChange={e => setForm({ ...form, reaction: e.target.value })} placeholder="e.g. Anaphylaxis, hives, difficulty breathing" />
          </div>
          <div className="col-span-2 flex gap-2">
            <button className="btn-primary text-sm" onClick={add} disabled={!form.allergen || !form.reaction}>Save</button>
            <button className="btn-secondary text-sm" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {record.allergies.length === 0 && !adding ? (
        <p className="text-gray-400 text-sm py-4">No allergies recorded. Always add known allergies.</p>
      ) : (
        <div className="space-y-2">
          {record.allergies.map((a: Allergy) => (
            <div key={a.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <AlertCircle size={18} className={a.severity === 'life-threatening' || a.severity === 'severe' ? 'text-red-500' : 'text-orange-400'} />
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-900">{a.allergen}</span>
                  <span className="badge-blue text-xs">{a.type}</span>
                  <span className={severityColors[a.severity]}>{a.severity}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{a.reaction}</p>
              </div>
              <button onClick={() => remove(a.id)} className="text-gray-300 hover:text-red-500">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function POLSTTab({ record, profileId, onSave, api }: any) {
  const p = record.polst;
  const [editing, setEditing] = useState(!p);
  const [form, setForm] = useState({
    cprPreference: p?.cpr_preference || 'attempt',
    ventilatorPreference: p?.ventilator_preference || 'full_support',
    hospitalizationPreference: p?.hospitalization_preference || 'full_treatment',
    feedingTubePreference: p?.feeding_tube_preference || 'long_term',
    antibioticsPreference: p?.antibiotics_preference || 'full_treatment',
    organDonation: p?.organ_donation ? true : false,
    healthcareProxyName: p?.healthcare_proxy_name || '',
    healthcareProxyPhone: p?.healthcare_proxy_phone || '',
    healthcareProxyRelationship: p?.healthcare_proxy_relationship || '',
    physicianName: p?.physician_name || '',
    physicianNpi: p?.physician_npi || '',
    signedDate: p?.signed_date || '',
    notes: p?.notes || '',
  });

  const save = async () => {
    await api.put(`/api/patients/${profileId}/polst`, form);
    setEditing(false);
    onSave();
  };

  const Field = ({ label, field, options }: { label: string; field: string; options: [string, string][] }) => (
    <div className="border border-gray-200 rounded-lg p-4">
      <p className="text-sm font-medium text-gray-700 mb-3">{label}</p>
      {editing ? (
        <div className="space-y-2">
          {options.map(([val, display]) => (
            <label key={val} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name={field} value={val}
                checked={(form as any)[field] === val}
                onChange={() => setForm({ ...form, [field]: val })}
                className="accent-blue-600" />
              <span className="text-sm">{display}</span>
            </label>
          ))}
        </div>
      ) : (
        <p className="text-sm font-medium text-blue-700">
          {options.find(([v]) => v === (form as any)[field])?.[1] || '—'}
        </p>
      )}
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">POLST & Advance Directive</h3>
          <p className="text-xs text-gray-400 mt-0.5">Physician Orders for Life-Sustaining Treatment</p>
        </div>
        {p && (
          <button onClick={() => setEditing(!editing)} className="btn-secondary text-sm flex items-center gap-2">
            <Edit size={14} /> {editing ? 'Cancel' : 'Edit'}
          </button>
        )}
      </div>

      {!p && !editing && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4 text-sm text-yellow-800">
          <Shield size={16} className="inline mr-2" />
          No advance directive on file. Complete your POLST to ensure your wishes are honored in an emergency.
          <button className="ml-2 underline font-medium" onClick={() => setEditing(true)}>Complete now</button>
        </div>
      )}

      <div className="space-y-4">
        <Field label="CPR / Resuscitation" field="cprPreference" options={[
          ['attempt', 'Attempt CPR — Full resuscitation efforts'],
          ['do_not_attempt', 'Do Not Attempt CPR (DNAR) — Allow natural death'],
        ]} />
        <Field label="Ventilator / Breathing Support" field="ventilatorPreference" options={[
          ['full_support', 'Full ventilator support'],
          ['time_limited', 'Time-limited trial only'],
          ['comfort_only', 'Comfort measures only — No ventilator'],
        ]} />
        <Field label="Hospitalization" field="hospitalizationPreference" options={[
          ['full_treatment', 'Full treatment including ICU care'],
          ['selective', 'Selective — Hospitalize if needed, avoid ICU'],
          ['comfort_only', 'Comfort measures at home or hospice'],
        ]} />
        <Field label="Feeding Tube" field="feedingTubePreference" options={[
          ['long_term', 'Long-term feeding tube'],
          ['time_limited', 'Time-limited trial only'],
          ['no_feeding_tube', 'No feeding tube'],
        ]} />
        <Field label="Antibiotics" field="antibioticsPreference" options={[
          ['full_treatment', 'Full antibiotic treatment'],
          ['time_limited', 'Time-limited trial only'],
          ['comfort_only', 'Comfort measures only'],
        ]} />

        {editing ? (
          <>
            <div className="border border-gray-200 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-700 mb-3">Organ Donation</p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.organDonation}
                  onChange={e => setForm({ ...form, organDonation: e.target.checked })} className="accent-blue-600" />
                <span className="text-sm">I wish to donate organs/tissues</span>
              </label>
            </div>

            <div className="border border-gray-200 rounded-lg p-4 grid grid-cols-2 gap-3">
              <p className="col-span-2 text-sm font-medium text-gray-700">Healthcare Proxy / Agent</p>
              {[
                { label: 'Proxy Name', key: 'healthcareProxyName', placeholder: 'Full name' },
                { label: 'Proxy Phone', key: 'healthcareProxyPhone', placeholder: '555-000-0000' },
                { label: 'Relationship', key: 'healthcareProxyRelationship', placeholder: 'e.g. Spouse' },
                { label: 'Physician Name', key: 'physicianName', placeholder: 'Dr. Name' },
                { label: 'Physician NPI', key: 'physicianNpi', placeholder: '10-digit NPI' },
                { label: 'Date Signed', key: 'signedDate', type: 'date' },
              ].map(({ label, key, placeholder, type }) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  <input type={type || 'text'} className="input" placeholder={placeholder}
                    value={(form as any)[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
                </div>
              ))}
              <div className="col-span-2">
                <label className="label">Additional Notes</label>
                <textarea className="input" rows={3} value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>

            <div className="flex gap-3">
              <button className="btn-primary" onClick={save}>Save POLST</button>
              {p && <button className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>}
            </div>
          </>
        ) : (
          p && (
            <div className="border border-gray-200 rounded-lg p-4 grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-gray-400 text-xs">Organ Donation</p><p className="font-medium">{p.organ_donation ? 'Yes' : 'No'}</p></div>
              <div><p className="text-gray-400 text-xs">Healthcare Proxy</p><p className="font-medium">{p.healthcare_proxy_name || '—'}</p></div>
              <div><p className="text-gray-400 text-xs">Proxy Phone</p><p className="font-medium">{p.healthcare_proxy_phone || '—'}</p></div>
              <div><p className="text-gray-400 text-xs">Proxy Relationship</p><p className="font-medium">{p.healthcare_proxy_relationship || '—'}</p></div>
              <div><p className="text-gray-400 text-xs">Physician</p><p className="font-medium">{p.physician_name || '—'}</p></div>
              <div><p className="text-gray-400 text-xs">Date Signed</p><p className="font-medium">{p.signed_date || '—'}</p></div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

function DevicesTab({ record, profileId, onSave, api }: any) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ deviceType: 'life_alert', deviceIdentifier: '', deviceName: '' });

  const add = async () => {
    await api.post(`/api/patients/${profileId}/devices`, form);
    setAdding(false);
    setForm({ deviceType: 'life_alert', deviceIdentifier: '', deviceName: '' });
    onSave();
  };

  const remove = async (id: string) => {
    if (!confirm('Deactivate this device?')) return;
    await api.del(`/api/patients/${profileId}/devices/${id}`);
    onSave();
  };

  const deviceIcons: Record<string, string> = {
    iphone: '📱', life_alert: '🚨', apple_watch: '⌚', fitbit: '⌚', garmin: '⌚', other: '📡'
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">Registered Emergency Devices</h3>
          <p className="text-xs text-gray-400 mt-0.5">Devices that can trigger 911 alerts with your health data</p>
        </div>
        <button onClick={() => setAdding(!adding)} className="btn-primary text-sm flex items-center gap-2">
          <Plus size={14} /> Register Device
        </button>
      </div>

      {adding && (
        <div className="bg-green-50 rounded-lg p-4 mb-4 grid grid-cols-2 gap-3">
          <div>
            <label className="label">Device Type *</label>
            <select className="input" value={form.deviceType} onChange={e => setForm({ ...form, deviceType: e.target.value })}>
              <option value="life_alert">Life Alert Pendant</option>
              <option value="iphone">iPhone (SOS)</option>
              <option value="apple_watch">Apple Watch</option>
              <option value="fitbit">Fitbit</option>
              <option value="garmin">Garmin</option>
              <option value="other">Other Wearable</option>
            </select>
          </div>
          <div>
            <label className="label">Device ID / Serial *</label>
            <input className="input" value={form.deviceIdentifier}
              onChange={e => setForm({ ...form, deviceIdentifier: e.target.value })}
              placeholder="e.g. LA-XXXXXX" />
          </div>
          <div className="col-span-2">
            <label className="label">Device Name (optional)</label>
            <input className="input" value={form.deviceName}
              onChange={e => setForm({ ...form, deviceName: e.target.value })}
              placeholder="e.g. Mom's Life Alert" />
          </div>
          <div className="col-span-2 flex gap-2">
            <button className="btn-primary text-sm" onClick={add} disabled={!form.deviceIdentifier}>Register</button>
            <button className="btn-secondary text-sm" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {record.devices.length === 0 && !adding ? (
        <div className="text-center py-8 text-gray-400">
          <Wifi size={32} className="mx-auto mb-2 opacity-30" />
          <p className="text-sm">No devices registered. Register a wearable to enable automatic emergency alerts.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {record.devices.map((d: Device) => (
            <div key={d.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
              <span className="text-2xl">{deviceIcons[d.device_type] || '📡'}</span>
              <div className="flex-1">
                <p className="font-medium text-gray-900">{d.device_name || d.device_type}</p>
                <p className="text-xs text-gray-400">ID: {d.device_identifier}</p>
                {d.last_ping && <p className="text-xs text-gray-400">Last ping: {new Date(d.last_ping).toLocaleString()}</p>}
              </div>
              <span className="badge-green">Active</span>
              <button onClick={() => remove(d.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ContactsTab({ record, profileId, onSave, api }: any) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', relationship: '', phone: '', isPrimary: false });

  const add = async () => {
    await api.post(`/api/patients/${profileId}/contacts`, form);
    setAdding(false);
    setForm({ name: '', relationship: '', phone: '', isPrimary: false });
    onSave();
  };

  const remove = async (id: string) => {
    if (!confirm('Remove this contact?')) return;
    await api.del(`/api/patients/${profileId}/contacts/${id}`);
    onSave();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Emergency Contacts</h3>
        <button onClick={() => setAdding(!adding)} className="btn-primary text-sm flex items-center gap-2">
          <Plus size={14} /> Add Contact
        </button>
      </div>

      {adding && (
        <div className="bg-blue-50 rounded-lg p-4 mb-4 grid grid-cols-2 gap-3">
          <div>
            <label className="label">Full Name *</label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Relationship *</label>
            <input className="input" value={form.relationship} onChange={e => setForm({ ...form, relationship: e.target.value })} placeholder="e.g. Spouse, Child" />
          </div>
          <div>
            <label className="label">Phone *</label>
            <input type="tel" className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isPrimary}
                onChange={e => setForm({ ...form, isPrimary: e.target.checked })} className="accent-blue-600" />
              <span className="text-sm">Primary contact</span>
            </label>
          </div>
          <div className="col-span-2 flex gap-2">
            <button className="btn-primary text-sm" onClick={add} disabled={!form.name || !form.phone}>Save</button>
            <button className="btn-secondary text-sm" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {record.contacts.length === 0 && !adding ? (
        <p className="text-gray-400 text-sm py-4">No emergency contacts added.</p>
      ) : (
        <div className="space-y-3">
          {record.contacts.map((c: EmergencyContact) => (
            <div key={c.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-700 text-sm">
                {c.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 text-sm">{c.name}</span>
                  {c.is_primary ? <span className="badge-blue">Primary</span> : null}
                </div>
                <p className="text-xs text-gray-400">{c.relationship} · {c.phone}</p>
              </div>
              <a href={`tel:${c.phone}`} className="text-blue-500 hover:text-blue-700 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 7V5z" />
                </svg>
              </a>
              <button onClick={() => remove(c.id)} className="text-gray-300 hover:text-red-500">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
