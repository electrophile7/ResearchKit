export interface User {
  id: string;
  email: string;
  role: 'patient' | 'provider' | 'dispatcher' | 'admin';
  firstName: string;
  lastName: string;
  phone?: string;
  patientProfileId?: string | null;
}

export interface PatientProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  user_phone: string;
  date_of_birth: string;
  gender: string;
  blood_type: string;
  height_cm: number;
  weight_kg: number;
  address: string;
  city: string;
  state: string;
  zip: string;
  insurance_provider: string;
  insurance_id: string;
}

export interface Condition {
  id: string;
  patient_id: string;
  condition: string;
  icd10_code: string;
  diagnosed_date: string;
  status: 'active' | 'resolved' | 'chronic';
  notes?: string;
}

export interface Medication {
  id: string;
  patient_id: string;
  name: string;
  dose: string;
  frequency: string;
  route: string;
  prescriber: string;
  start_date: string;
  is_active: number;
  notes?: string;
}

export interface Allergy {
  id: string;
  patient_id: string;
  allergen: string;
  type: 'drug' | 'food' | 'environmental' | 'other';
  reaction: string;
  severity: 'mild' | 'moderate' | 'severe' | 'life-threatening';
  notes?: string;
}

export interface POLST {
  id: string;
  cpr_preference: 'attempt' | 'do_not_attempt';
  ventilator_preference: 'full_support' | 'time_limited' | 'comfort_only';
  hospitalization_preference: 'full_treatment' | 'selective' | 'comfort_only';
  feeding_tube_preference: 'long_term' | 'time_limited' | 'no_feeding_tube';
  antibiotics_preference: 'full_treatment' | 'time_limited' | 'comfort_only';
  organ_donation: number;
  healthcare_proxy_name: string;
  healthcare_proxy_phone: string;
  healthcare_proxy_relationship: string;
  physician_name: string;
  physician_npi: string;
  signed_date: string;
  notes?: string;
}

export interface Device {
  id: string;
  device_type: 'iphone' | 'life_alert' | 'apple_watch' | 'fitbit' | 'garmin' | 'other';
  device_identifier: string;
  device_name: string;
  is_active: number;
  last_ping: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  is_primary: number;
}

export interface PatientRecord {
  profile: PatientProfile;
  conditions: Condition[];
  medications: Medication[];
  allergies: Allergy[];
  polst: POLST | null;
  contacts: EmergencyContact[];
  devices: Device[];
}

export interface EmergencyAlert {
  id: string;
  patient_id: string;
  device_id: string;
  device_identifier: string;
  alert_type: string;
  status: 'active' | 'dispatched' | 'resolved' | 'false_alarm';
  latitude?: number;
  longitude?: number;
  address?: string;
  vitals_snapshot?: string;
  dispatched_to?: string;
  dispatch_notes?: string;
  pcr_generated: number;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  // Joined fields
  first_name?: string;
  last_name?: string;
  device_type?: string;
  device_name?: string;
}

export type TriageRecommendation = '911' | 'er_transport' | 'urgent_care' | 'clinic' | 'telemedicine';

export interface TriageResult {
  sessionId: string;
  recommendation: TriageRecommendation;
  urgencyLevel: string;
  reason: string;
  instructions: string[];
  callToAction: string;
  callToActionColor: string;
  estimatedWait?: string;
}

export interface TelemedicineSession {
  id: string;
  patient_id: string;
  provider_id: string;
  room_id: string;
  status: 'scheduled' | 'waiting' | 'active' | 'completed' | 'cancelled';
  chief_complaint?: string;
  notes?: string;
  scheduled_at?: string;
  started_at?: string;
  ended_at?: string;
  created_at: string;
  provider_first?: string;
  provider_last?: string;
  patient_first?: string;
  patient_last?: string;
}
