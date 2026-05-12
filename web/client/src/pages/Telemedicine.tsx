import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '../hooks/useApi';
import type { TelemedicineSession } from '../types';
import { Video, Clock, CheckCircle, XCircle, Plus, Users, Phone } from 'lucide-react';

export default function Telemedicine() {
  const { user } = useAuth();
  const api = useApi();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<TelemedicineSession[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ providerId: '', chiefComplaint: '' });
  const [creating, setCreating] = useState(false);

  const isPatient = user?.role === 'patient';
  const isProvider = user?.role === 'provider' || user?.role === 'admin';

  const load = async () => {
    const [s, p] = await Promise.all([
      api.get<TelemedicineSession[]>('/api/telemedicine/sessions'),
      api.get<any[]>('/api/telemedicine/providers'),
    ]);
    setSessions(s);
    setProviders(p);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const createSession = async () => {
    if (!user?.patientProfileId || !form.providerId) return;
    setCreating(true);
    try {
      const { id, roomId } = await api.post<{ id: string; roomId: string }>('/api/telemedicine/sessions', {
        patientId: user.patientProfileId,
        providerId: form.providerId,
        chiefComplaint: form.chiefComplaint,
      });
      navigate(`/app/telemedicine/call/${roomId}`);
    } finally {
      setCreating(false);
    }
  };

  const joinCall = (session: TelemedicineSession) => {
    navigate(`/app/telemedicine/call/${session.room_id}`);
  };

  const cancelSession = async (id: string) => {
    await api.patch(`/api/telemedicine/sessions/${id}`, { status: 'cancelled' });
    load();
  };

  const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
    waiting: { color: 'badge-yellow', icon: Clock, label: 'Waiting' },
    active: { color: 'badge-green', icon: Video, label: 'In Progress' },
    scheduled: { color: 'badge-blue', icon: Clock, label: 'Scheduled' },
    completed: { color: 'badge-gray', icon: CheckCircle, label: 'Completed' },
    cancelled: { color: 'badge-gray', icon: XCircle, label: 'Cancelled' },
  };

  const activeSessions = sessions.filter(s => ['waiting', 'active'].includes(s.status));
  const pastSessions = sessions.filter(s => ['completed', 'cancelled'].includes(s.status));

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Video className="text-purple-600" size={26} /> Telemedicine
          </h1>
          <p className="text-gray-500 mt-1">
            {isPatient ? 'Connect with a provider from anywhere.' : 'Manage your virtual patient consultations.'}
          </p>
        </div>
        {isPatient && (
          <button onClick={() => setShowNew(!showNew)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> New Visit
          </button>
        )}
      </div>

      {/* New session form */}
      {showNew && isPatient && (
        <div className="card border-2 border-purple-100 bg-purple-50">
          <h3 className="font-semibold text-gray-900 mb-4">Schedule a Virtual Visit</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Select Provider *</label>
              <select className="input" value={form.providerId} onChange={e => setForm({ ...form, providerId: e.target.value })}>
                <option value="">Choose a provider...</option>
                {providers.map(p => (
                  <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Chief Complaint / Reason for visit</label>
              <textarea className="input" rows={3} value={form.chiefComplaint}
                onChange={e => setForm({ ...form, chiefComplaint: e.target.value })}
                placeholder="Briefly describe what you'd like to discuss..." />
            </div>
            <div className="flex gap-3">
              <button className="btn-primary flex items-center gap-2" disabled={!form.providerId || creating}
                onClick={createSession}>
                <Video size={16} /> {creating ? 'Connecting...' : 'Start Visit Now'}
              </button>
              <button className="btn-secondary" onClick={() => setShowNew(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Provider: waiting room */}
      {isProvider && activeSessions.length > 0 && (
        <div className="card border-2 border-green-200 bg-green-50">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Users size={18} className="text-green-600" /> Waiting Room ({activeSessions.length})
          </h3>
          <div className="space-y-2">
            {activeSessions.map(s => (
              <div key={s.id} className="flex items-center gap-4 bg-white rounded-lg p-3 border border-green-100">
                <div className="w-2 h-2 bg-green-500 rounded-full emergency-pulse" />
                <div className="flex-1">
                  <p className="font-medium text-gray-900 text-sm">
                    {s.patient_first} {s.patient_last}
                  </p>
                  {s.chief_complaint && <p className="text-xs text-gray-400">{s.chief_complaint}</p>}
                  <p className="text-xs text-gray-400">Waiting since {new Date(s.created_at).toLocaleTimeString()}</p>
                </div>
                <button className="btn-primary text-sm flex items-center gap-2 py-1.5" onClick={() => joinCall(s)}>
                  <Phone size={14} /> Join
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active / recent sessions */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="h-20 bg-gray-200 rounded-xl animate-pulse" />)}
        </div>
      ) : sessions.length === 0 ? (
        <div className="card text-center py-12">
          <Video size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="text-gray-400">No telemedicine sessions yet.</p>
          {isPatient && (
            <button className="btn-primary mt-4" onClick={() => setShowNew(true)}>
              Start your first visit
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {activeSessions.length > 0 && (
            <div>
              <h2 className="font-semibold text-gray-900 mb-3">Active Sessions</h2>
              <div className="space-y-3">
                {activeSessions.map(s => <SessionCard key={s.id} session={s} statusConfig={statusConfig}
                  onJoin={() => joinCall(s)} onCancel={() => cancelSession(s.id)} isPatient={isPatient} />)}
              </div>
            </div>
          )}
          {pastSessions.length > 0 && (
            <div>
              <h2 className="font-semibold text-gray-900 mb-3">Past Sessions</h2>
              <div className="space-y-3">
                {pastSessions.slice(0, 10).map(s => <SessionCard key={s.id} session={s}
                  statusConfig={statusConfig} isPatient={isPatient} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SessionCard({ session: s, statusConfig, onJoin, onCancel, isPatient }: any) {
  const sc = statusConfig[s.status];
  const Icon = sc?.icon || Clock;
  const canJoin = ['waiting', 'active'].includes(s.status);

  return (
    <div className="card flex items-center gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${canJoin ? 'bg-purple-100' : 'bg-gray-100'}`}>
        <Icon size={20} className={canJoin ? 'text-purple-700' : 'text-gray-400'} />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className={sc?.color}>{sc?.label}</span>
          <span className="text-xs text-gray-400">{new Date(s.created_at).toLocaleString()}</span>
        </div>
        <p className="text-sm font-medium text-gray-900">
          {isPatient
            ? `Dr. ${s.provider_first} ${s.provider_last}`
            : `${s.patient_first} ${s.patient_last}`}
        </p>
        {s.chief_complaint && <p className="text-xs text-gray-400">{s.chief_complaint}</p>}
        {s.started_at && s.ended_at && (
          <p className="text-xs text-gray-400">
            Duration: {Math.round((new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 60000)} min
          </p>
        )}
      </div>
      {canJoin && onJoin && (
        <div className="flex gap-2">
          <button className="btn-primary text-sm flex items-center gap-2 py-1.5" onClick={onJoin}>
            <Video size={14} /> Join
          </button>
          {onCancel && (
            <button className="btn-secondary text-sm py-1.5" onClick={onCancel}>Cancel</button>
          )}
        </div>
      )}
    </div>
  );
}
