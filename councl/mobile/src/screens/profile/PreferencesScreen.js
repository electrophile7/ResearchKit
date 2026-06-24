import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, TextInput, Switch } from 'react-native';
import { profileAPI } from '../../services/api';

const GENDERS = ['Man', 'Woman', 'Non-binary', 'Trans man', 'Trans woman'];
const RELIGIONS = ['Christian', 'Catholic', 'Muslim', 'Jewish', 'Hindu', 'Buddhist', 'Spiritual', 'Agnostic', 'Atheist', 'Other'];
const ETHNICITIES = ['Black/African', 'White/Caucasian', 'Hispanic/Latino', 'Asian', 'South Asian', 'East Asian', 'Middle Eastern', 'Pacific Islander', 'Mixed', 'Other'];

function MultiChip({ options, value, onChange }) {
  return (
    <View style={styles.chipRow}>
      {options.map(o => {
        const active = (value || []).includes(o);
        return (
          <TouchableOpacity
            key={o}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(active ? (value || []).filter(x => x !== o) : [...(value || []), o])}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{o}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function PreferencesScreen({ navigation }) {
  const [form, setForm] = useState({
    minAge: '21', maxAge: '45',
    maxDistanceMiles: '50',
    genderPreference: [],
    ethnicityPreference: [],
    religionPreference: [],
    minHeightInches: '',
    maxHeightInches: '',
    allowDrugUse: true,
    allowSmoking: true,
    allowMarijuana: true,
  });
  const [saving, setSaving] = useState(false);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleNext = async () => {
    setSaving(true);
    await profileAPI.savePreferences({
      ...form,
      minAge: parseInt(form.minAge),
      maxAge: parseInt(form.maxAge),
      maxDistanceMiles: parseInt(form.maxDistanceMiles),
      minHeightInches: form.minHeightInches ? parseInt(form.minHeightInches) : null,
      maxHeightInches: form.maxHeightInches ? parseInt(form.maxHeightInches) : null,
    });
    await profileAPI.completeProfile();
    setSaving(false);
    navigation.navigate('ProfileComplete');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.step}>Step 5 of 5</Text>
        <Text style={styles.title}>Your preferences</Text>
        <Text style={styles.subtitle}>Tell us what you're looking for. Empty = no preference.</Text>

        <Text style={styles.label}>Age range</Text>
        <View style={styles.row}>
          <TextInput style={[styles.input, styles.half]} placeholder="Min" placeholderTextColor="#4B5563" keyboardType="number-pad" value={form.minAge} onChangeText={v => set('minAge', v)} />
          <Text style={styles.dash}>–</Text>
          <TextInput style={[styles.input, styles.half]} placeholder="Max" placeholderTextColor="#4B5563" keyboardType="number-pad" value={form.maxAge} onChangeText={v => set('maxAge', v)} />
        </View>

        <Text style={styles.label}>Max distance (miles)</Text>
        <TextInput style={styles.input} placeholder="50" placeholderTextColor="#4B5563" keyboardType="number-pad" value={form.maxDistanceMiles} onChangeText={v => set('maxDistanceMiles', v)} />

        <Text style={styles.label}>I'm interested in</Text>
        <MultiChip options={GENDERS} value={form.genderPreference} onChange={v => set('genderPreference', v)} />

        <Text style={styles.label}>Ethnicity preference (leave empty for no preference)</Text>
        <MultiChip options={ETHNICITIES} value={form.ethnicityPreference} onChange={v => set('ethnicityPreference', v)} />

        <Text style={styles.label}>Religion preference</Text>
        <MultiChip options={RELIGIONS} value={form.religionPreference} onChange={v => set('religionPreference', v)} />

        <Text style={styles.label}>Height range (inches, optional)</Text>
        <View style={styles.row}>
          <TextInput style={[styles.input, styles.half]} placeholder="Min" placeholderTextColor="#4B5563" keyboardType="number-pad" value={form.minHeightInches} onChangeText={v => set('minHeightInches', v)} />
          <Text style={styles.dash}>–</Text>
          <TextInput style={[styles.input, styles.half]} placeholder="Max" placeholderTextColor="#4B5563" keyboardType="number-pad" value={form.maxHeightInches} onChangeText={v => set('maxHeightInches', v)} />
        </View>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>OK with tobacco smoking</Text>
          <Switch value={form.allowSmoking} onValueChange={v => set('allowSmoking', v)} trackColor={{ true: '#8B5CF6' }} />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>OK with marijuana use</Text>
          <Switch value={form.allowMarijuana} onValueChange={v => set('allowMarijuana', v)} trackColor={{ true: '#8B5CF6' }} />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>OK with other drug use</Text>
          <Switch value={form.allowDrugUse} onValueChange={v => set('allowDrugUse', v)} trackColor={{ true: '#8B5CF6' }} />
        </View>

        <TouchableOpacity style={styles.btn} onPress={handleNext} disabled={saving}>
          <Text style={styles.btnText}>{saving ? 'Finishing...' : 'Complete Profile →'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  scroll: { paddingHorizontal: 24, paddingBottom: 48, paddingTop: 16 },
  step: { color: '#8B5CF6', fontWeight: '600', marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#F9FAFB', marginBottom: 8 },
  subtitle: { color: '#9CA3AF', marginBottom: 24 },
  label: { color: '#E5E7EB', fontWeight: '600', fontSize: 15, marginTop: 20, marginBottom: 10 },
  input: {
    backgroundColor: '#1F2937', borderRadius: 12, padding: 14,
    fontSize: 16, color: '#F9FAFB',
  },
  half: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dash: { color: '#4B5563', fontSize: 18 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: '#374151', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  chipActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  chipText: { color: '#9CA3AF', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  toggleRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1F2937',
  },
  toggleLabel: { color: '#E5E7EB', fontSize: 15 },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 32,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
