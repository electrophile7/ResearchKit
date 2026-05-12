import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '../hooks/useApi';
import type { EmergencyAlert } from '../types';
import { io, Socket } from 'socket.io-client';
import {
  Radio, AlertTriangle, CheckCircle, XCircle, FileText,
  MapPin, Clock, User, Heart, Pill, AlertCircle, Shield,
  Send, RefreshCw, Zap
} from 'lucide-react';

let socket: Socket | null = null;

export default function EmergencyMonitor() {
  const { user, token } = useAuth();
  const api = useApi();
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [dispatchNote, setDispatchNote] = useState('');
  const [dispatchedTo, setDispatchedTo] = useState('');
  const [activeAlertBanner, setActiveAlertBanner] = useState<any | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadAlerts = async () => {
    const data = await api.get<EmergencyAlert[]>('/api/emergency/alerts');
    setAlerts(data);
  };

  useEffect(() => {
    loadAlerts().finally(() => setLoading(false));

    // Socket for real-time
    if (!token) return;
    socket = io('/', { auth: { token }, transports: ['websocket'] });
    socket.emit('join:dispatch');

    socket.on('emergency:alert', (alert: any) => {
      setActiveAlertBanner(alert);
      loadAlerts();
      // Auto-dismiss banner after 10s
      setTimeout(() => setActiveAlertBanner(null), 10000);
    });

    socket.on('emergency:updated', () => loadAlerts());

    return () => { socket?.disconnect(); socket = null; };
  }, [token]);

  const loadDetail = async (alert: EmergencyAlert) => {
    const data = await api.get<any>(`/api/emergency/alerts/${alert.id}`);
    setSelected(data);
    setDispatchNote(data.alert.dispatch_notes || '');
    setDispatchedTo(data.alert.dispatched_to || '');
  };

  const updateStatus = async (status: string) => {
    if (!selected) return;
    await api.patch(`/api/emergency/alerts/${selected.alert.id}`, {
      status, dispatchNotes: dispatchNote, dispatchedTo
    });
    await loadAlerts();
    const updated = await api.get<any>(`/api/emergency/alerts/${selected.alert.id}`);
    setSelected(updated);
  };

  const simulate = async () => {
    await api.post('/api/emergency/simulate', {});
    await loadAlerts();
  };

  const statusColors: Record<string, string> = {
    active: 'badge-red',
    dispatched: 'badge-yellow',
    resolved: 'badge-green',
    false_alarm: 'badge-gray',
  };

  const alertTypeLabels: Record<string, string> = {
    fall: '🤸 Fall Detected',
    manual: '🆘 Manual Activation',
    auto_sos: '📱 Auto SOS',
    cardiac: '❤️ Cardiac Alert',
    inactivity: '😴 Inactivity Alert',
  };

  return (
    <div className="h-[calc(100vh-10rem)] flex gap-6">
      {/* Incoming alert banner */}
      {activeAlertBanner && (
        <div className="fixed top-4 right-4 z-50 max-w-sm bg-red-600 text-white rounded-xl shadow-2xl p-4 emergency-pulse">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle size={22} className="animate-bounce" />
            <span className="font-bold text-lg">INCOMING ALERT</span>
          </div>
          <p className="text-sm opacity-90">
            {alertTypeLabels[activeAlertBanner.alertType] || activeAlertBanner.alertType}
          </p>
          {activeAlertBanner.patient && (
            <p className="font-bold mt-1">{activeAlertBanner.patient.name}</p>
          )}
          <button onClick={() => setActiveAlertBanner(null)}
            className="mt-3 w-full text-center text-xs opacity-70 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {/* Alert list */}
      <div className="w-80 flex flex-col bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio size={18} className="text-red-500" />
            <span className="font-semibold text-gray-900">Alerts</span>
            {alerts.filter(a => a.status === 'active').length > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {alerts.filter(a => a.status === 'active').length}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={loadAlerts} className="text-gray-400 hover:text-gray-700 transition-colors" title="Refresh">
              <RefreshCw size={15} />
            </button>
            {(user?.role === 'dispatcher' || user?.role === 'admin') && (
              <button onClick={simulate}
                className="text-xs flex items-center gap-1 px-2 py-1 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100"
                title="Simulate demo alert">
                <Zap size={12} /> Demo
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />)}
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <CheckCircle size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No alerts</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {alerts.map(alert => (
                <button key={alert.id} onClick={() => loadDetail(alert)}
                  className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${selected?.alert?.id === alert.id ? 'bg-blue-50 border-r-2 border-r-blue-500' : ''}`}>
                  <div className="flex items-start gap-2">
                    {alert.status === 'active' && <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5 flex-shrink-0 emergency-pulse" />}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={statusColors[alert.status]}>{alert.status}</span>
                        <span className="text-xs text-gray-400">{alertTypeLabels[alert.alert_type] || alert.alert_type}</span>
                      </div>
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {alert.first_name ? `${alert.first_name} ${alert.last_name}` : 'Unknown patient'}
                      </p>
                      <p className="text-xs text-gray-400">{alert.device_name || alert.device_type}</p>
                      <p className="text-xs text-gray-400">{formatTime(alert.created_at)}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      <div className="flex-1 overflow-y-auto">
        {!selected ? (
          <div className="h-full flex items-center justify-center text-gray-400">
            <div className="text-center">
              <Radio size={48} className="mx-auto mb-3 opacity-20" />
              <p>Select an alert to view details</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Alert header */}
            <div className={`rounded-xl p-5 ${selected.alert.status === 'active' ? 'bg-red-600 text-white' : 'bg-gray-800 text-white'}`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle size={20} />
                    <span className="font-bold text-lg">
                      {alertTypeLabels[selected.alert.alert_type] || selected.alert.alert_type}
                    </span>
                  </div>
                  <p className="text-sm opacity-80">Alert ID: {selected.alert.id.slice(0, 8)}...</p>
                  <p className="text-sm opacity-80 flex items-center gap-1 mt-1">
                    <Clock size={14} /> {new Date(selected.alert.created_at).toLocaleString()}
                  </p>
                  {selected.alert.latitude && (
                    <p className="text-sm opacity-80 flex items-center gap-1">
                      <MapPin size={14} /> {selected.alert.latitude.toFixed(4)}, {selected.alert.longitude.toFixed(4)}
                    </p>
                  )}
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  selected.alert.status === 'active' ? 'bg-white text-red-600' :
                  selected.alert.status === 'dispatched' ? 'bg-yellow-200 text-yellow-800' :
                  'bg-gray-200 text-gray-700'
                }`}>{selected.alert.status}</span>
              </div>

              {selected.alert.vitals_snapshot && (
                <div className="mt-3 bg-white bg-opacity-10 rounded-lg p-3 grid grid-cols-3 gap-2 text-sm">
                  {Object.entries(JSON.parse(selected.alert.vitals_snapshot || '{}')).map(([k, v]) => (
                    <div key={k}>
                      <p className="opacity-60 text-xs uppercase">{k}</p>
                      <p className="font-bold">{String(v)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Patient info */}
            {selected.packet && (
              <div className="grid grid-cols-2 gap-4">
                <div className="card">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <User size={16} /> Patient
                  </h3>
                  <div className="space-y-1.5 text-sm">
                    <p><span className="text-gray-400">Name:</span> <strong>{selected.packet.patient.name}</strong></p>
                    <p><span className="text-gray-400">DOB:</span> {selected.packet.patient.dob}</p>
                    <p><span className="text-gray-400">Blood Type:</span> <strong className="text-red-600">{selected.packet.patient.bloodType}</strong></p>
                    <p><span className="text-gray-400">Address:</span> {selected.packet.patient.address}</p>
                    <p><span className="text-gray-400">Phone:</span> {selected.packet.patient.phone}</p>
                    <p><span className="text-gray-400">Insurance:</span> {selected.packet.patient.insurance.provider} ({selected.packet.patient.insurance.id})</p>
                  </div>
                </div>

                {selected.packet.polst && (
                  <div className="card border-2 border-orange-200 bg-orange-50">
                    <h3 className="font-semibold text-orange-800 mb-3 flex items-center gap-2">
                      <Shield size={16} /> POLST / Directives
                    </h3>
                    <div className="space-y-1.5 text-sm">
                      <p className={`font-bold ${selected.packet.polst.cprPreference === 'do_not_attempt' ? 'text-red-700' : 'text-green-700'}`}>
                        CPR: {selected.packet.polst.cprPreference === 'do_not_attempt' ? '⛔ DNR/DNAR' : '✅ Attempt CPR'}
                      </p>
                      <p><span className="text-gray-500">Ventilator:</span> {selected.packet.polst.ventilatorPreference.replace(/_/g, ' ')}</p>
                      <p><span className="text-gray-500">Hospitalization:</span> {selected.packet.polst.hospitalizationPreference.replace(/_/g, ' ')}</p>
                      <p><span className="text-gray-500">Organ Donation:</span> {selected.packet.polst.organDonation ? 'Yes' : 'No'}</p>
                      {selected.packet.polst.healthcareProxy.name && (
                        <p><span className="text-gray-500">Proxy:</span> {selected.packet.polst.healthcareProxy.name} ({selected.packet.polst.healthcareProxy.phone})</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="card">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <AlertCircle size={16} className="text-orange-500" /> Allergies
                  </h3>
                  {selected.packet.allergies.length === 0 ? <p className="text-gray-400 text-sm">None on file</p> : (
                    <div className="space-y-1">
                      {selected.packet.allergies.map((a: any) => (
                        <div key={a.id} className="flex items-center gap-2 text-sm">
                          <span className={a.severity === 'life-threatening' || a.severity === 'severe' ? 'badge-red' : 'badge-yellow'}>
                            {a.severity}
                          </span>
                          <span className="font-medium">{a.allergen}</span>
                          <span className="text-gray-400 text-xs">{a.reaction}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Pill size={16} className="text-blue-500" /> Current Medications
                  </h3>
                  {selected.packet.medications.length === 0 ? <p className="text-gray-400 text-sm">None on file</p> : (
                    <div className="space-y-1">
                      {selected.packet.medications.map((m: any) => (
                        <p key={m.id} className="text-sm">
                          <span className="font-medium">{m.name}</span>
                          <span className="text-gray-400"> {m.dose} {m.frequency}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {selected.packet.conditions.length > 0 && (
                  <div className="card">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Heart size={16} className="text-red-500" /> Medical History
                    </h3>
                    <div className="space-y-1">
                      {selected.packet.conditions.map((c: any) => (
                        <p key={c.id} className="text-sm">
                          <span className="font-medium">{c.condition}</span>
                          {c.icd10_code && <span className="text-gray-400 ml-1">({c.icd10_code})</span>}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {selected.packet.emergencyContacts.length > 0 && (
                  <div className="card">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <User size={16} /> Emergency Contacts
                    </h3>
                    <div className="space-y-2">
                      {selected.packet.emergencyContacts.map((c: any) => (
                        <div key={c.id} className="text-sm">
                          <span className="font-medium">{c.name}</span>
                          <span className="text-gray-400"> ({c.relationship}) · {c.phone}</span>
                          {c.is_primary ? <span className="badge-blue ml-1">Primary</span> : null}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Dispatch actions */}
            {(user?.role === 'dispatcher' || user?.role === 'admin') && selected.alert.status !== 'resolved' && (
              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Send size={16} /> Dispatch Actions
                </h3>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="label">Dispatched Unit / Resource</label>
                    <input className="input" value={dispatchedTo} onChange={e => setDispatchedTo(e.target.value)}
                      placeholder="e.g. Engine 7, Medic 12" />
                  </div>
                  <div>
                    <label className="label">Dispatch Notes</label>
                    <input className="input" value={dispatchNote} onChange={e => setDispatchNote(e.target.value)}
                      placeholder="Additional notes for EMS" />
                  </div>
                </div>
                <div className="flex gap-3">
                  {selected.alert.status === 'active' && (
                    <button className="btn-primary flex items-center gap-2" onClick={() => updateStatus('dispatched')}>
                      <Send size={15} /> Mark Dispatched
                    </button>
                  )}
                  <button className="btn-secondary flex items-center gap-2" onClick={() => updateStatus('resolved')}>
                    <CheckCircle size={15} /> Resolve
                  </button>
                  <button className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-2 px-3 py-2"
                    onClick={() => updateStatus('false_alarm')}>
                    <XCircle size={15} /> False Alarm
                  </button>
                </div>
              </div>
            )}

            {/* PCR preview */}
            {selected.pcr && (
              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText size={16} /> Auto-Generated PCR (Patient Care Report)
                </h3>
                <div className="bg-gray-50 rounded-lg p-4 text-sm font-mono whitespace-pre-wrap text-gray-700 max-h-48 overflow-y-auto">
                  {selected.pcr.narrative}
                  {'\n\nAllergies: '}{selected.pcr.allergies.map((a: any) => `${a.allergen} (${a.severity})`).join(', ') || 'None known'}
                  {'\nMedications: '}{selected.pcr.currentMedications.map((m: any) => `${m.name} ${m.dose}`).join(', ') || 'None'}
                  {'\nHistory: '}{selected.pcr.medicalHistory.join(', ') || 'None'}
                  {selected.pcr.polstSummary ? `\n\nDNR: ${selected.pcr.polstSummary.dnr ? 'YES' : 'NO'}` : ''}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
}
