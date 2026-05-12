import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';

const router = Router();

// Triage decision engine
interface TriageInput {
  symptoms: string[];
  duration?: string;
  severity: number; // 1-10 self-reported
  age?: number;
  hasChestPain?: boolean;
  hasBreathingDifficulty?: boolean;
  hasStrokeSymptoms?: boolean;
  hasSevereAbdominalPain?: boolean;
  hasUncontrolledBleeding?: boolean;
  hasAlteredConsciousness?: boolean;
  hasSuicidalThoughts?: boolean;
  hasAllergicReaction?: boolean;
  hasFever?: boolean;
  feverTemp?: number;
  chiefComplaint: string;
}

type Recommendation = '911' | 'er_transport' | 'urgent_care' | 'clinic' | 'telemedicine';

interface TriageResult {
  recommendation: Recommendation;
  urgencyLevel: 'critical' | 'emergent' | 'urgent' | 'non-urgent' | 'routine';
  reason: string;
  instructions: string[];
  callToAction: string;
  callToActionColor: string;
  estimatedWait?: string;
}

// Red flag symptoms always = 911
const CRITICAL_911_SYMPTOMS = [
  'chest pain', 'chest pressure', 'heart attack', 'cardiac',
  'not breathing', 'stopped breathing', 'no pulse',
  'stroke', 'face drooping', 'arm weakness', 'sudden confusion', 'sudden numbness',
  'seizure', 'unresponsive', 'unconscious', 'passed out', 'fainting',
  'severe allergic reaction', 'anaphylaxis', 'throat closing', 'throat swelling',
  'severe bleeding', 'uncontrolled bleeding', 'arterial bleeding',
  'overdose', 'poisoning',
  'choking', 'not breathing',
  'severe head injury', 'major trauma', 'car accident',
  'cannot breathe', 'difficulty breathing', 'shortness of breath',
  'suicidal', 'suicide attempt', 'self harm severe',
];

const URGENT_ER_SYMPTOMS = [
  'broken bone', 'fracture', 'dislocation',
  'high fever', 'fever over 103', 'fever 104', 'fever 105',
  'severe abdominal pain', 'appendicitis',
  'severe headache', 'worst headache of my life', 'thunderclap headache',
  'coughing blood', 'vomiting blood', 'blood in urine', 'rectal bleeding',
  'severe vomiting', 'dehydration', 'cannot keep fluids down',
  'deep cut', 'laceration', 'wound needing stitches',
  'eye injury', 'chemical exposure',
  'diabetic emergency', 'very high blood sugar', 'very low blood sugar',
];

const URGENT_CARE_SYMPTOMS = [
  'sprain', 'minor fracture', 'twisted ankle',
  'moderate fever', 'fever 101', 'fever 102',
  'ear pain', 'ear infection', 'sinus infection',
  'uti', 'urinary tract infection', 'burning urination',
  'pink eye', 'conjunctivitis',
  'rash', 'skin infection', 'cellulitis',
  'sore throat', 'strep', 'difficulty swallowing',
  'vomiting', 'diarrhea', 'dehydration mild',
  'minor laceration', 'cut', 'wound',
  'animal bite', 'insect bite',
  'covid', 'flu', 'influenza',
  'back pain', 'muscle strain',
  'headache', 'migraine',
];

export function computeTriage(complaint: string, symptoms: string[], selfSeverity: number): TriageResult {
  const text = [complaint, ...symptoms].join(' ').toLowerCase();

  const is911 = CRITICAL_911_SYMPTOMS.some(s => text.includes(s)) || selfSeverity >= 9;
  if (is911) {
    return {
      recommendation: '911',
      urgencyLevel: 'critical',
      reason: 'Your symptoms may indicate a life-threatening emergency requiring immediate advanced medical intervention.',
      instructions: [
        'Call 911 immediately if you have not already done so',
        'Do not drive yourself to the hospital',
        'Stay on the line with the dispatcher',
        'Unlock your front door so EMS can enter',
        'If possible, have someone meet EMS outside',
        'Do not eat or drink anything',
      ],
      callToAction: 'CALL 911 NOW',
      callToActionColor: 'red',
    };
  }

  const isER = URGENT_ER_SYMPTOMS.some(s => text.includes(s)) || selfSeverity >= 7;
  if (isER) {
    return {
      recommendation: 'er_transport',
      urgencyLevel: 'emergent',
      reason: 'Your symptoms require emergency evaluation but do not necessarily require an ambulance. Go to the nearest emergency room immediately.',
      instructions: [
        'Proceed to the nearest emergency room',
        'Do not drive if symptoms are worsening',
        'Have someone drive you or take a rideshare',
        'Bring your medication list and ID',
        'Call ahead if your condition changes',
      ],
      callToAction: 'GO TO EMERGENCY ROOM',
      callToActionColor: 'orange',
      estimatedWait: 'Immediate — within 1 hour',
    };
  }

  const isUC = URGENT_CARE_SYMPTOMS.some(s => text.includes(s)) || selfSeverity >= 4;
  if (isUC) {
    return {
      recommendation: 'urgent_care',
      urgencyLevel: 'urgent',
      reason: 'Your symptoms should be evaluated today but are not an emergency. An urgent care center is appropriate.',
      instructions: [
        'Visit an urgent care clinic today',
        'Most urgent cares are open 8am–8pm',
        'Bring your insurance card and ID',
        'List of current medications recommended',
        'Monitor symptoms — if they worsen significantly, call 911',
      ],
      callToAction: 'FIND URGENT CARE',
      callToActionColor: 'yellow',
      estimatedWait: 'Today — within 4 hours',
    };
  }

  // Telemedicine vs clinic
  if (selfSeverity <= 2) {
    return {
      recommendation: 'telemedicine',
      urgencyLevel: 'routine',
      reason: 'Your symptoms appear mild and may be suitable for a virtual visit with a provider.',
      instructions: [
        'A telemedicine visit can address your concern from home',
        'Have your insurance card handy',
        'Find a well-lit quiet area for your video visit',
        'Note when symptoms started and any relevant history',
      ],
      callToAction: 'START TELEMEDICINE VISIT',
      callToActionColor: 'green',
      estimatedWait: 'Within 1-2 hours',
    };
  }

  return {
    recommendation: 'clinic',
    urgencyLevel: 'non-urgent',
    reason: 'Your symptoms are non-urgent. Schedule an appointment with your primary care provider.',
    instructions: [
      'Call your primary care provider to schedule an appointment',
      'Many offices offer same-day or next-day appointments',
      'If symptoms worsen before your appointment, reassess',
      'Over-the-counter remedies may provide temporary relief',
    ],
    callToAction: 'SCHEDULE CLINIC VISIT',
    callToActionColor: 'blue',
    estimatedWait: 'Within 1-3 days',
  };
}

router.post('/assess', (req: Request, res: Response) => {
  const { chiefComplaint, symptoms, selfSeverity, sessionToken, userId } = req.body;
  if (!chiefComplaint) {
    res.status(400).json({ error: 'Chief complaint required' });
    return;
  }

  const severity = Math.max(1, Math.min(10, Number(selfSeverity) || 5));
  const result = computeTriage(chiefComplaint, symptoms || [], severity);

  const db = getDb();
  const id = uuidv4();
  const token = sessionToken || uuidv4();
  db.prepare(`INSERT INTO triage_sessions (id,user_id,session_token,chief_complaint,symptoms,severity_score,recommendation,recommendation_reason,completed_at)
    VALUES (?,?,?,?,?,?,?,?,datetime('now'))`).run(
    id, userId ?? null, token,
    chiefComplaint, JSON.stringify(symptoms || []),
    severity, result.recommendation, result.reason
  );

  res.json({ sessionId: id, sessionToken: token, ...result });
});

router.get('/history/:userId', (req: Request, res: Response) => {
  const rows = getDb().prepare(
    'SELECT * FROM triage_sessions WHERE user_id=? ORDER BY created_at DESC LIMIT 20'
  ).all(req.params.userId);
  res.json(rows);
});

export default router;
