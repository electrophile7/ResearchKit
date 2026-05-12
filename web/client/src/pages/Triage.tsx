import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '../hooks/useApi';
import type { TriageResult } from '../types';
import {
  Activity, AlertTriangle, Phone, Car, Clock, Monitor,
  Building, CheckCircle, ChevronRight, RotateCcw, Video
} from 'lucide-react';

const COMMON_COMPLAINTS = [
  'Chest pain or pressure', 'Shortness of breath', 'Stroke symptoms (face drooping, arm weakness, speech)',
  'Severe allergic reaction', 'Uncontrolled bleeding', 'Seizure', 'Unconscious/unresponsive',
  'Abdominal pain', 'Fever', 'Headache', 'Back pain', 'Nausea/vomiting',
  'Urinary symptoms', 'Rash or skin issue', 'Joint or muscle pain',
  'Ear pain', 'Sore throat', 'Cough / cold symptoms', 'Dizziness', 'Anxiety/mental health',
];

const SYMPTOM_TAGS = [
  'Sweating', 'Radiating pain', 'Nausea', 'Vomiting', 'Diarrhea', 'Fever',
  'Chills', 'Fatigue', 'Dizziness', 'Confusion', 'Weakness', 'Numbness',
  'Difficulty breathing', 'Palpitations', 'Blurred vision', 'Swelling',
];

interface Step { id: number; }

export default function Triage() {
  const { user } = useAuth();
  const api = useApi();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [complaint, setComplaint] = useState('');
  const [customComplaint, setCustomComplaint] = useState('');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [severity, setSeverity] = useState(5);
  const [result, setResult] = useState<TriageResult | null>(null);
  const [loading, setLoading] = useState(false);

  const finalComplaint = complaint === '__custom__' ? customComplaint : complaint;

  const toggleSymptom = (s: string) =>
    setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const assess = async () => {
    if (!finalComplaint) return;
    setLoading(true);
    try {
      const r = await api.post<TriageResult>('/api/triage/assess', {
        chiefComplaint: finalComplaint,
        symptoms,
        selfSeverity: severity,
        userId: user?.id,
      });
      setResult(r);
      setStep(4);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setStep(1); setComplaint(''); setCustomComplaint('');
    setSymptoms([]); setSeverity(5); setResult(null);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Activity className="text-blue-600" size={26} /> Symptom Triage
        </h1>
        <p className="text-gray-500 mt-1">
          Answer a few questions to get guidance on the right level of care.
        </p>
      </div>

      {/* Progress */}
      {step < 4 && (
        <div className="flex gap-2">
          {[1, 2, 3].map(s => (
            <div key={s} className={`flex-1 h-1.5 rounded-full transition-colors ${s <= step ? 'bg-blue-600' : 'bg-gray-200'}`} />
          ))}
        </div>
      )}

      {/* Step 1: Chief complaint */}
      {step === 1 && (
        <div className="card space-y-4">
          <h2 className="font-semibold text-lg text-gray-900">What is your main concern today?</h2>
          <div className="grid grid-cols-1 gap-2">
            {COMMON_COMPLAINTS.map(c => (
              <button key={c} onClick={() => setComplaint(c)}
                className={`text-left px-4 py-3 rounded-lg border text-sm transition-all ${
                  complaint === c
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}>
                {c}
              </button>
            ))}
            <button onClick={() => setComplaint('__custom__')}
              className={`text-left px-4 py-3 rounded-lg border text-sm transition-all ${
                complaint === '__custom__' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:border-gray-300'
              }`}>
              Other (describe below)
            </button>
            {complaint === '__custom__' && (
              <input className="input" placeholder="Describe your concern..."
                value={customComplaint} onChange={e => setCustomComplaint(e.target.value)} autoFocus />
            )}
          </div>
          <button className="btn-primary w-full" disabled={!complaint || (complaint === '__custom__' && !customComplaint)}
            onClick={() => setStep(2)}>
            Continue <ChevronRight size={16} className="inline" />
          </button>
        </div>
      )}

      {/* Step 2: Additional symptoms */}
      {step === 2 && (
        <div className="card space-y-4">
          <h2 className="font-semibold text-lg text-gray-900">Are you experiencing any of these?</h2>
          <p className="text-sm text-gray-500">Select all that apply</p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOM_TAGS.map(s => (
              <button key={s} onClick={() => toggleSymptom(s)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-all ${
                  symptoms.includes(s) ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 hover:border-gray-400'
                }`}>
                {s}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <button className="btn-secondary flex-1" onClick={() => setStep(1)}>Back</button>
            <button className="btn-primary flex-1" onClick={() => setStep(3)}>Continue</button>
          </div>
        </div>
      )}

      {/* Step 3: Severity */}
      {step === 3 && (
        <div className="card space-y-6">
          <h2 className="font-semibold text-lg text-gray-900">How severe are your symptoms right now?</h2>
          <div className="space-y-4">
            <div className="flex justify-between text-xs text-gray-400">
              <span>1 — Very mild</span>
              <span>10 — Worst imaginable</span>
            </div>
            <input type="range" min={1} max={10} value={severity}
              onChange={e => setSeverity(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer" />
            <div className="text-center">
              <span className={`text-4xl font-bold ${
                severity >= 8 ? 'text-red-600' : severity >= 5 ? 'text-orange-500' : 'text-green-600'
              }`}>{severity}</span>
              <span className="text-gray-400"> / 10</span>
            </div>

            {severity >= 8 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                <AlertTriangle size={16} className="inline mr-2" />
                If you are experiencing a medical emergency, call <strong>911</strong> immediately.
              </div>
            )}
          </div>

          <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600">
            <p className="font-medium mb-1">Summary:</p>
            <p><strong>Complaint:</strong> {finalComplaint}</p>
            {symptoms.length > 0 && <p><strong>Also experiencing:</strong> {symptoms.join(', ')}</p>}
          </div>

          <div className="flex gap-3">
            <button className="btn-secondary flex-1" onClick={() => setStep(2)}>Back</button>
            <button className="btn-primary flex-1" onClick={assess} disabled={loading}>
              {loading ? 'Assessing...' : 'Get Recommendation'}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Result */}
      {step === 4 && result && (
        <div className="space-y-4">
          <ResultCard result={result} navigate={navigate} />
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-3">Instructions</h3>
            <ul className="space-y-2">
              {result.instructions.map((inst, i) => (
                <li key={i} className="flex gap-3 text-sm text-gray-700">
                  <CheckCircle size={16} className="text-green-500 flex-shrink-0 mt-0.5" />
                  {inst}
                </li>
              ))}
            </ul>
          </div>
          {result.recommendation === 'telemedicine' && (
            <button className="btn-primary w-full py-3 text-base" onClick={() => navigate('/app/telemedicine')}>
              <Video size={18} className="inline mr-2" /> Start Telemedicine Visit Now
            </button>
          )}
          <button className="btn-secondary w-full" onClick={reset}>
            <RotateCcw size={16} className="inline mr-2" /> Start New Assessment
          </button>
        </div>
      )}
    </div>
  );
}

function ResultCard({ result, navigate }: { result: TriageResult; navigate: any }) {
  const configs = {
    '911': {
      bg: 'bg-red-600', text: 'text-white', icon: Phone,
      title: 'Call 911 Immediately', subtitle: 'Life-threatening emergency',
    },
    er_transport: {
      bg: 'bg-orange-500', text: 'text-white', icon: Car,
      title: 'Go to Emergency Room', subtitle: 'Urgent — within 1 hour',
    },
    urgent_care: {
      bg: 'bg-yellow-400', text: 'text-gray-900', icon: Clock,
      title: 'Visit Urgent Care', subtitle: 'Same-day care needed',
    },
    clinic: {
      bg: 'bg-blue-500', text: 'text-white', icon: Building,
      title: 'Schedule Clinic Visit', subtitle: 'Non-urgent — within 1-3 days',
    },
    telemedicine: {
      bg: 'bg-green-500', text: 'text-white', icon: Monitor,
      title: 'Telemedicine Visit', subtitle: 'From the comfort of home',
    },
  };

  const c = configs[result.recommendation];
  const Icon = c.icon;

  return (
    <div className={`${c.bg} ${c.text} rounded-2xl p-6 shadow-lg`}>
      {result.recommendation === '911' && (
        <div className="mb-4 flex items-center gap-3">
          <AlertTriangle size={24} className="animate-bounce" />
          <span className="font-bold text-lg">EMERGENCY</span>
        </div>
      )}
      <div className="flex items-start gap-4">
        <div className="p-3 bg-white bg-opacity-20 rounded-xl">
          <Icon size={28} />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold">{c.title}</h2>
          <p className="opacity-80 text-sm">{c.subtitle}</p>
        </div>
      </div>
      <p className="mt-4 text-sm opacity-90 leading-relaxed">{result.reason}</p>
      {result.estimatedWait && (
        <div className="mt-4 bg-white bg-opacity-10 rounded-lg px-4 py-2 text-sm font-medium">
          ⏱ {result.estimatedWait}
        </div>
      )}
      {result.recommendation === '911' && (
        <a href="tel:911" className="mt-4 flex items-center justify-center gap-2 bg-white text-red-600 font-bold py-3 rounded-xl text-lg hover:bg-red-50 transition-colors">
          <Phone size={22} /> TAP TO CALL 911
        </a>
      )}
    </div>
  );
}
