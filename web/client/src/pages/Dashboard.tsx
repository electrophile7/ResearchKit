import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '../hooks/useApi';
import type { PatientRecord, EmergencyAlert } from '../types';
import {
  Activity, AlertTriangle, FileText, Video, ChevronRight,
  Heart, Pill, AlertCircle, Phone, Shield, Wifi
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const api = useApi();
  const navigate = useNavigate();
  const [record, setRecord] = useState<PatientRecord | null>(null);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        if (user?.patientProfileId) {
          const r = await api.get<PatientRecord>(`/api/patients/${user.patientProfileId}`);
          setRecord(r);
        }
        if (user?.role === 'dispatcher' || user?.role === 'admin' || user?.role === 'provider') {
          const a = await api.get<EmergencyAlert[]>('/api/emergency/alerts');
          setAlerts(a.filter(x => x.status === 'active').slice(0, 5));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-32 bg-gray-200 rounded-xl" /><div className="h-48 bg-gray-200 rounded-xl" /></div>;

  const isPatient = user?.role === 'patient';
  const isDispatch = user?.role === 'dispatcher' || user?.role === 'admin';
  const isProvider = user?.role === 'provider';

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Good {hour()}, {user?.firstName} 👋
        </h1>
        <p className="text-gray-500 mt-1">
          {isPatient ? 'Manage your health records and access care.' :
           isDispatch ? 'Monitor active emergency alerts and dispatch resources.' :
           'Manage patient consultations and telemedicine sessions.'}
        </p>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <QuickAction icon={Activity} label="Symptom Triage" color="blue" onClick={() => navigate('/app/triage')} />
        <QuickAction icon={FileText} label="Health Records" color="green" onClick={() => navigate('/app/records')} />
        {(isDispatch || isProvider) && (
          <QuickAction icon={AlertTriangle} label="Emergency Monitor" color="red" onClick={() => navigate('/app/emergency')}
            badge={alerts.length > 0 ? alerts.length : undefined} />
        )}
        <QuickAction icon={Video} label="Telemedicine" color="purple" onClick={() => navigate('/app/telemedicine')} />
      </div>

      {/* Patient: health snapshot */}
      {isPatient && record && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Heart size={18} className="text-red-500" /> Health Summary
            </h2>
            <div className="space-y-3">
              <Row label="Blood Type" value={record.profile.blood_type || '—'} />
              <Row label="Conditions" value={`${record.conditions.length} active`} />
              <Row label="Medications" value={`${record.medications.length} current`} />
              <Row label="Allergies" value={`${record.allergies.length} on file`} />
              <Row label="POLST/Directive" value={record.polst ? '✓ On file' : 'Not completed'} />
            </div>
            <button onClick={() => navigate('/app/records')} className="mt-4 text-sm text-blue-600 hover:underline flex items-center gap-1">
              View full records <ChevronRight size={14} />
            </button>
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Wifi size={18} className="text-green-500" /> Registered Devices
            </h2>
            {record.devices.length === 0 ? (
              <p className="text-sm text-gray-400">No devices registered. Add a wearable in Health Records.</p>
            ) : (
              <div className="space-y-3">
                {record.devices.map(d => (
                  <div key={d.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                      <Shield size={16} className="text-green-700" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{d.device_name || d.device_type}</p>
                      <p className="text-xs text-gray-400">{d.device_identifier}</p>
                    </div>
                    <span className="ml-auto badge-green">Active</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {record.medications.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Pill size={18} className="text-blue-500" /> Current Medications
              </h2>
              <div className="space-y-2">
                {record.medications.slice(0, 4).map(m => (
                  <div key={m.id} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                    <div>
                      <span className="text-sm font-medium text-gray-800">{m.name}</span>
                      <span className="text-xs text-gray-400 ml-2">{m.dose} · {m.frequency}</span>
                    </div>
                  </div>
                ))}
                {record.medications.length > 4 && (
                  <p className="text-xs text-gray-400">+{record.medications.length - 4} more</p>
                )}
              </div>
            </div>
          )}

          {record.allergies.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <AlertCircle size={18} className="text-orange-500" /> Allergies
              </h2>
              <div className="space-y-2">
                {record.allergies.map(a => (
                  <div key={a.id} className="flex items-center gap-2">
                    <span className={`badge-${a.severity === 'life-threatening' ? 'red' : a.severity === 'severe' ? 'red' : a.severity === 'moderate' ? 'yellow' : 'gray'}`}>
                      {a.severity}
                    </span>
                    <span className="text-sm text-gray-800">{a.allergen}</span>
                    <span className="text-xs text-gray-400">— {a.reaction}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dispatcher/Provider: active alerts */}
      {(isDispatch || isProvider) && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-500" /> Active Alerts
            </h2>
            <button onClick={() => navigate('/app/emergency')} className="text-sm text-blue-600 hover:underline">
              View all
            </button>
          </div>
          {alerts.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <AlertTriangle size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No active alerts at this time</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map(a => (
                <div key={a.id} onClick={() => navigate('/app/emergency')}
                  className="flex items-center gap-4 p-3 bg-red-50 border border-red-100 rounded-lg cursor-pointer hover:bg-red-100 transition-colors">
                  <div className="w-2 h-2 bg-red-500 rounded-full emergency-pulse" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {a.first_name} {a.last_name}
                      {!a.first_name && <span className="text-gray-400">Unknown patient</span>}
                    </p>
                    <p className="text-xs text-gray-500">
                      {a.alert_type} · {a.device_name || a.device_type} · {formatTime(a.created_at)}
                    </p>
                  </div>
                  <span className="badge-red">{a.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function QuickAction({ icon: Icon, label, color, onClick, badge }: {
  icon: any; label: string; color: string; onClick: () => void; badge?: number;
}) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
    green: 'bg-green-50 text-green-700 hover:bg-green-100',
    red: 'bg-red-50 text-red-700 hover:bg-red-100',
    purple: 'bg-purple-50 text-purple-700 hover:bg-purple-100',
  };
  return (
    <button onClick={onClick}
      className={`relative card p-4 flex flex-col items-center gap-3 text-center transition-colors cursor-pointer hover:shadow-md ${colors[color]}`}>
      {badge && badge > 0 && (
        <span className="absolute top-3 right-3 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
          {badge}
        </span>
      )}
      <Icon size={28} />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );
}

function hour() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
