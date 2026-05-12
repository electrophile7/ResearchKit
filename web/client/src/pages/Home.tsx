import { useNavigate, Link } from 'react-router-dom';
import {
  AlertTriangle, Activity, FileText, Video, Radio,
  Shield, Smartphone, Watch, ArrowRight, CheckCircle,
  Phone, Heart, Pill, Users, Clock, Wifi, ChevronRight,
  Star, Lock, Zap, Globe
} from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center shadow-sm">
              <AlertTriangle className="w-4.5 h-4.5 text-white" size={18} />
            </div>
            <span className="font-bold text-gray-900 text-lg">MediAlert</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-500">
            <a href="#how-it-works" className="hover:text-gray-900 transition-colors">How it works</a>
            <a href="#features" className="hover:text-gray-900 transition-colors">Features</a>
            <a href="#for-providers" className="hover:text-gray-900 transition-colors">For Providers</a>
            <a href="#devices" className="hover:text-gray-900 transition-colors">Devices</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Sign in
            </Link>
            <button onClick={() => navigate('/login')}
              className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
              Get started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden bg-gradient-to-b from-gray-950 via-blue-950 to-gray-900">
        {/* Background grid */}
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.15) 1px, transparent 0)', backgroundSize: '32px 32px' }} />

        {/* Glows */}
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-blue-600 rounded-full filter blur-3xl opacity-20 pointer-events-none" />
        <div className="absolute top-40 right-1/4 w-64 h-64 bg-red-600 rounded-full filter blur-3xl opacity-15 pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 text-blue-200 text-sm font-medium px-4 py-2 rounded-full mb-8">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Now live — wearable emergency alert integration
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-none tracking-tight mb-6">
            Every second matters.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
              Every detail too.
            </span>
          </h1>

          <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed mb-10">
            MediAlert bridges the gap between patients, EMS, and emergency physicians — transmitting
            complete medical records, allergies, medications, and POLST directives the moment 9-1-1 is called.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => navigate('/login')}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-semibold px-8 py-4 rounded-xl text-lg transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 group">
              Create free account
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <a href="#how-it-works"
              className="w-full sm:w-auto border border-white/20 hover:border-white/40 text-white font-medium px-8 py-4 rounded-xl text-lg transition-colors flex items-center justify-center gap-2">
              See how it works
            </a>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto">
            {[
              { value: '<30s', label: 'Data to dispatch' },
              { value: '100%', label: 'Auto PCR fill' },
              { value: '24/7', label: 'Always on-call' },
            ].map(s => (
              <div key={s.label} className="text-center">
                <p className="text-3xl font-bold text-white">{s.value}</p>
                <p className="text-sm text-gray-400 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Dashboard preview mockup */}
        <div className="relative max-w-4xl mx-auto mt-16">
          <div className="bg-gray-800 rounded-2xl border border-gray-700 shadow-2xl overflow-hidden">
            {/* Browser chrome */}
            <div className="bg-gray-900 px-4 py-3 flex items-center gap-2 border-b border-gray-700">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 bg-red-500 rounded-full" />
                <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                <div className="w-3 h-3 bg-green-500 rounded-full" />
              </div>
              <div className="flex-1 mx-4 bg-gray-800 rounded-md px-3 py-1 text-xs text-gray-400 text-center">
                medialert.health/emergency
              </div>
            </div>
            {/* Fake dashboard */}
            <div className="p-6 bg-gray-850" style={{ background: '#1a1f2e' }}>
              {/* Alert banner */}
              <div className="bg-red-600 rounded-xl p-4 mb-4 flex items-start gap-4">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <AlertTriangle size={20} className="text-white animate-pulse" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-white font-bold">🤸 Fall Detected — Life Alert Pendant</span>
                    <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">ACTIVE</span>
                  </div>
                  <p className="text-red-100 text-sm">Jane Doe · 123 Maple St, Springfield IL · 03:27 AM</p>
                </div>
                <button className="bg-white text-red-600 text-sm font-bold px-4 py-1.5 rounded-lg">Dispatch</button>
              </div>
              {/* Patient data cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-2 flex items-center gap-1"><Heart size={12} className="text-red-400" /> Patient</p>
                  <p className="text-white font-bold text-sm">Jane Doe</p>
                  <p className="text-gray-300 text-xs">DOB: 06/14/1952</p>
                  <p className="text-red-400 text-xs font-bold mt-1">Blood Type: O+</p>
                </div>
                <div className="bg-orange-950/50 rounded-lg p-3 border border-orange-800/50">
                  <p className="text-xs text-orange-300 mb-2 flex items-center gap-1"><Shield size={12} /> POLST</p>
                  <p className="text-red-400 font-bold text-sm">⛔ DNR / DNAR</p>
                  <p className="text-gray-300 text-xs">Comfort care only</p>
                  <p className="text-gray-400 text-xs mt-1">Proxy: Robert Doe</p>
                </div>
                <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-2 flex items-center gap-1"><AlertTriangle size={12} className="text-orange-400" /> Allergies</p>
                  <p className="text-red-400 text-xs font-semibold">⚠ Penicillin — Anaphylaxis</p>
                  <p className="text-yellow-400 text-xs">⚠ Sulfa drugs — Severe</p>
                  <p className="text-gray-400 text-xs">+ 2 more</p>
                </div>
              </div>
              {/* PCR bar */}
              <div className="mt-3 bg-green-900/30 border border-green-700/50 rounded-lg px-4 py-2 flex items-center gap-3">
                <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
                <span className="text-green-300 text-sm">PCR auto-generated with 6 medications · 4 allergies · full medical history</span>
              </div>
            </div>
          </div>
          {/* Glow under mockup */}
          <div className="absolute -bottom-8 inset-x-0 h-16 bg-gradient-to-t from-gray-900 to-transparent" />
        </div>
      </section>

      {/* Problem statement */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10">
            <div className="flex items-start gap-6">
              <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={24} className="text-red-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">The problem EMS faces every day</h2>
                <p className="text-gray-600 leading-relaxed text-lg mb-6">
                  When a Life Alert pendant or iPhone SOS triggers a 9-1-1 call, paramedics arrive to find a patient
                  with no medical history on file. No medication list. No allergy record. No advance directive.
                  Critical care decisions are made blind.
                </p>
                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    { icon: Pill, color: 'bg-orange-50 text-orange-600', text: 'Unknown medications cause dangerous drug interactions' },
                    { icon: AlertTriangle, color: 'bg-red-50 text-red-600', text: 'Hidden allergies lead to contraindicated treatments' },
                    { icon: Shield, color: 'bg-purple-50 text-purple-600', text: 'POLST ignored — unwanted interventions performed' },
                  ].map(({ icon: Icon, color, text }) => (
                    <div key={text} className="flex gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
                        <Icon size={16} />
                      </div>
                      <p className="text-sm text-gray-600 leading-snug">{text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-blue-600 font-semibold text-sm uppercase tracking-widest">How it works</span>
            <h2 className="text-4xl font-bold text-gray-900 mt-3">From alert to ER — seamlessly</h2>
            <p className="text-gray-500 mt-4 max-w-2xl mx-auto text-lg">
              The moment a wearable triggers an alert, your complete medical profile is already in the hands of dispatch.
            </p>
          </div>

          <div className="relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-12 left-1/2 -translate-x-1/2 w-px h-full bg-gradient-to-b from-blue-200 to-transparent" />

            <div className="space-y-12 relative">
              {[
                {
                  step: '01', icon: Smartphone, color: 'bg-blue-600',
                  title: 'Patient registers their devices',
                  desc: 'Link your Life Alert pendant, Apple Watch, or iPhone to your MediAlert account. Complete your medical profile once — POLST, medications, allergies, emergency contacts.',
                  detail: 'Supports: Life Alert, Apple Watch, iPhone SOS, Garmin, Fitbit, and more',
                },
                {
                  step: '02', icon: Zap, color: 'bg-red-600',
                  title: 'Emergency is detected',
                  desc: 'Device triggers a fall, cardiac, or manual SOS alert. MediAlert instantly identifies the patient by device ID and assembles their complete medical packet.',
                  detail: 'Response time under 30 seconds from alert to dispatch notification',
                },
                {
                  step: '03', icon: Radio, color: 'bg-orange-500',
                  title: 'Dispatch receives everything',
                  desc: 'Real-time alert with patient name, address, vitals snapshot, POLST/DNR status, critical allergies, and all active medications. A pre-filled PCR is ready for EMS.',
                  detail: 'PCR auto-populated with demographics, Hx, meds, allergies, POLST',
                },
                {
                  step: '04', icon: Heart, color: 'bg-green-600',
                  title: 'Continuity of care at the hospital',
                  desc: 'EMS hands off the PCR to the ER. Physicians see the same complete record — no information gap, no re-taking history, no guessing.',
                  detail: 'Full record available to authorized providers at any time',
                },
              ].map(({ step, icon: Icon, color, title, desc, detail }, i) => (
                <div key={step} className={`flex gap-8 items-start ${i % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
                  <div className={`hidden md:flex w-24 h-24 ${color} rounded-2xl items-center justify-center flex-shrink-0 shadow-lg`}>
                    <Icon size={36} className="text-white" />
                  </div>
                  <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm p-8 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-bold text-gray-300 tracking-widest uppercase">Step {step}</span>
                      <div className={`md:hidden w-8 h-8 ${color} rounded-lg flex items-center justify-center`}>
                        <Icon size={16} className="text-white" />
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">{title}</h3>
                    <p className="text-gray-600 leading-relaxed mb-4">{desc}</p>
                    <div className="flex items-center gap-2 text-sm text-blue-600 font-medium">
                      <CheckCircle size={14} />
                      {detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6 bg-gray-950">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-blue-400 font-semibold text-sm uppercase tracking-widest">Platform features</span>
            <h2 className="text-4xl font-bold text-white mt-3">Everything in one platform</h2>
            <p className="text-gray-400 mt-4 text-lg">Built for patients, EMS, dispatchers, and physicians.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                icon: Activity, gradient: 'from-blue-600 to-cyan-500',
                title: 'Symptom Triage',
                desc: 'AI-guided assessment tells patients whether to call 911, go to the ER, visit urgent care, or start a telemedicine visit right now. Reduces unnecessary 911 calls and dangerous delays.',
                bullets: ['20+ chief complaint categories', 'Severity scoring 1–10', 'Tap-to-call 911 on critical results', 'History saved for providers'],
              },
              {
                icon: Radio, gradient: 'from-red-600 to-orange-500',
                title: 'Emergency Alert System',
                desc: 'The moment a wearable triggers SOS, dispatch sees the full patient record in real-time. Auto-generated PCR ready before the ambulance arrives.',
                bullets: ['Real-time Socket.io alerts', 'Auto-populated PCR', 'POLST/DNR prominently flagged', 'Life-threatening allergy warnings'],
              },
              {
                icon: FileText, gradient: 'from-green-600 to-emerald-500',
                title: 'Health Records Portal',
                desc: 'Complete HIPAA-compliant record management. Patients control their data; providers access it when authorized. Every detail that matters in an emergency.',
                bullets: ['Medications with dosing + route', 'Allergies with severity ratings', 'ICD-10 coded diagnoses', 'POLST & advance directives'],
              },
              {
                icon: Video, gradient: 'from-purple-600 to-violet-500',
                title: 'Telemedicine',
                desc: 'Browser-based WebRTC video calls — no app download needed. Patients connect to providers from home. Integrated with triage for seamless referral flow.',
                bullets: ['No app needed — browser native', 'Encrypted peer-to-peer video', 'In-call chat', 'Provider waiting room queue'],
              },
            ].map(({ icon: Icon, gradient, title, desc, bullets }) => (
              <div key={title} className="bg-gray-900 rounded-2xl border border-gray-800 p-8 hover:border-gray-700 transition-colors group">
                <div className={`w-12 h-12 bg-gradient-to-br ${gradient} rounded-xl flex items-center justify-center mb-5 shadow-lg group-hover:scale-105 transition-transform`}>
                  <Icon size={22} className="text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
                <p className="text-gray-400 leading-relaxed mb-5">{desc}</p>
                <ul className="space-y-2">
                  {bullets.map(b => (
                    <li key={b} className="flex items-center gap-2 text-sm text-gray-300">
                      <CheckCircle size={14} className="text-green-400 flex-shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Devices */}
      <section id="devices" className="py-24 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-blue-600 font-semibold text-sm uppercase tracking-widest">Compatible devices</span>
            <h2 className="text-4xl font-bold text-gray-900 mt-3">Works with the devices your patients already own</h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            {[
              { icon: '🚨', name: 'Life Alert', desc: 'Fall & emergency pendants', badge: 'Most popular' },
              { icon: '📱', name: 'iPhone SOS', desc: 'Emergency SOS via cellular', badge: null },
              { icon: '⌚', name: 'Apple Watch', desc: 'Fall detection + crash detection', badge: null },
              { icon: '⌚', name: 'Garmin', desc: 'Incident detection + LiveTrack', badge: null },
              { icon: '⌚', name: 'Fitbit', desc: 'Emergency SOS', badge: null },
              { icon: '📡', name: 'Other wearables', desc: 'Any device with webhook support', badge: null },
            ].map(({ icon, name, desc, badge }) => (
              <div key={name} className="relative flex flex-col items-center text-center p-6 bg-gray-50 rounded-2xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all group">
                {badge && (
                  <span className="absolute top-3 right-3 bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                    {badge}
                  </span>
                )}
                <span className="text-4xl mb-3">{icon}</span>
                <p className="font-semibold text-gray-900">{name}</p>
                <p className="text-sm text-gray-400 mt-1">{desc}</p>
              </div>
            ))}
          </div>

          <p className="text-center text-gray-400 text-sm mt-8">
            Don't see your device? Any wearable with webhook or API support can be integrated.
            <a href="#" className="text-blue-600 hover:underline ml-1">Contact us →</a>
          </p>
        </div>
      </section>

      {/* For providers */}
      <section id="for-providers" className="py-24 px-6 bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <span className="text-blue-600 font-semibold text-sm uppercase tracking-widest">For providers</span>
              <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-6">
                Your patients, protected —
                <br />even when you're not there.
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-8">
                When your patient with atrial fibrillation on Eliquis calls 9-1-1 at 3am,
                MediAlert ensures the paramedics know before they walk through the door.
              </p>
              <div className="space-y-4">
                {[
                  { icon: Shield, text: 'POLST and DNR orders honored in the field' },
                  { icon: AlertTriangle, text: 'Critical drug allergies flagged prominently' },
                  { icon: Pill, text: 'Full medication reconciliation pre-populated' },
                  { icon: Users, text: 'Healthcare proxy contacted automatically' },
                  { icon: Video, text: 'Telemedicine for low-acuity follow-up visits' },
                  { icon: Clock, text: 'Reduce ED boarding with pre-arrival data' },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-center gap-3">
                    <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon size={14} className="text-white" />
                    </div>
                    <span className="text-gray-700">{text}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => navigate('/login')}
                className="mt-10 bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-lg shadow-blue-200">
                Set up provider account <ArrowRight size={18} />
              </button>
            </div>

            {/* PCR preview card */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="bg-gray-900 px-5 py-4 flex items-center justify-between">
                <span className="text-white font-semibold text-sm">Auto-Generated PCR</span>
                <span className="bg-green-500/20 text-green-400 text-xs font-medium px-2 py-0.5 rounded-full">Pre-filled</span>
              </div>
              <div className="p-5 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-xs text-gray-400">Patient</p><p className="font-semibold">Jane Doe</p></div>
                  <div><p className="text-xs text-gray-400">DOB</p><p className="font-semibold">06/14/1952 (73 y/o)</p></div>
                  <div><p className="text-xs text-gray-400">Blood Type</p><p className="font-semibold text-red-600">O+</p></div>
                  <div><p className="text-xs text-gray-400">Address</p><p className="font-semibold">123 Maple St, IL</p></div>
                </div>
                <hr />
                <div>
                  <p className="text-xs text-gray-400 mb-2 font-medium uppercase tracking-wide">⛔ POLST / Advance Directive</p>
                  <div className="bg-red-50 border border-red-100 rounded-lg p-3 space-y-1">
                    <p className="font-bold text-red-700">DNR / Do Not Attempt Resuscitation</p>
                    <p className="text-red-600 text-xs">Comfort care only · No ventilator</p>
                    <p className="text-gray-500 text-xs">Proxy: Robert Doe — 555-100-9999</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-2 font-medium uppercase tracking-wide">⚠ Allergies</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2"><span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-xs rounded font-medium">CRITICAL</span><span>Penicillin — Anaphylaxis</span></div>
                    <div className="flex items-center gap-2"><span className="px-1.5 py-0.5 bg-orange-100 text-orange-700 text-xs rounded font-medium">SEVERE</span><span>Sulfa drugs, Shellfish</span></div>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-2 font-medium uppercase tracking-wide">💊 Current Medications (6)</p>
                  <div className="space-y-1 text-xs text-gray-700">
                    <p>Metoprolol Succinate 50mg · once daily</p>
                    <p>Apixaban (Eliquis) 5mg · twice daily</p>
                    <p>Metformin 1000mg · twice daily</p>
                    <p className="text-gray-400">+ 3 more</p>
                  </div>
                </div>
                <div className="bg-green-50 rounded-lg p-3 text-xs text-green-700 flex items-center gap-2">
                  <CheckCircle size={14} className="flex-shrink-0" />
                  PCR ready — transmitted to Engine 7, Medic 12
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="py-16 px-6 border-y border-gray-100">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-sm text-gray-400 uppercase tracking-widest font-medium mb-8">
            Built with security and compliance in mind
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: Lock, title: 'HIPAA Compliant', desc: 'End-to-end encryption & access controls' },
              { icon: Shield, title: 'SOC 2 Ready', desc: 'Audit-ready security controls' },
              { icon: Globe, title: 'Always Available', desc: '99.9% uptime SLA' },
              { icon: Zap, title: 'Real-time', desc: 'Socket.io push in under 1 second' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center">
                <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Icon size={18} className="text-gray-600" />
                </div>
                <p className="font-semibold text-gray-900 text-sm">{title}</p>
                <p className="text-gray-400 text-xs mt-1">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-gradient-to-br from-blue-600 to-blue-800 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-6 leading-tight">
            Set up your health profile in 5 minutes.
            <br />Be ready for anything.
          </h2>
          <p className="text-blue-100 text-lg mb-10 leading-relaxed">
            Your information is waiting when it matters most. Free for patients.
            Built for the reality of emergency care.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/login')}
              className="bg-white text-blue-700 font-bold px-8 py-4 rounded-xl text-lg hover:bg-blue-50 transition-colors shadow-xl flex items-center justify-center gap-2 group">
              Create your free account
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => navigate('/login')}
              className="border-2 border-white/40 text-white font-semibold px-8 py-4 rounded-xl text-lg hover:border-white transition-colors flex items-center justify-center gap-2">
              Sign in as provider
            </button>
          </div>
          <p className="mt-6 text-blue-200 text-sm">
            Demo accounts available — no signup required to explore.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 text-gray-400 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-start justify-between gap-8 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 bg-red-600 rounded-lg flex items-center justify-center">
                  <AlertTriangle size={15} className="text-white" />
                </div>
                <span className="text-white font-bold">MediAlert</span>
              </div>
              <p className="text-sm max-w-xs leading-relaxed">
                Emergency health intelligence for patients, EMS, and providers.
                Bridging the information gap when seconds count.
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-sm">
              <div>
                <p className="text-white font-medium mb-3">Platform</p>
                <ul className="space-y-2">
                  <li><a href="#features" className="hover:text-white transition-colors">Triage</a></li>
                  <li><a href="#features" className="hover:text-white transition-colors">Emergency Alerts</a></li>
                  <li><a href="#features" className="hover:text-white transition-colors">Health Records</a></li>
                  <li><a href="#features" className="hover:text-white transition-colors">Telemedicine</a></li>
                </ul>
              </div>
              <div>
                <p className="text-white font-medium mb-3">For</p>
                <ul className="space-y-2">
                  <li><span>Patients</span></li>
                  <li><span>Providers</span></li>
                  <li><span>EMS / Dispatch</span></li>
                  <li><span>Hospitals</span></li>
                </ul>
              </div>
              <div>
                <p className="text-white font-medium mb-3">Accounts</p>
                <ul className="space-y-2">
                  <li><Link to="/login" className="hover:text-white transition-colors">Sign in</Link></li>
                  <li><Link to="/login" className="hover:text-white transition-colors">Register</Link></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <p>© 2026 MediAlert. All rights reserved.</p>
            <p className="text-gray-600">
              For life-threatening emergencies, always call <strong className="text-white">911</strong> first.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
