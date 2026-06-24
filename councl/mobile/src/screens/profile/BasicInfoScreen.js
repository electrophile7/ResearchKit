import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { useDispatch } from 'react-redux';
import { saveBasicInfo } from '../../store/slices/profileSlice';

const GENDERS = ['Man', 'Woman', 'Non-binary', 'Trans man', 'Trans woman', 'Other'];

export default function BasicInfoScreen({ navigation }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({ firstName: '', lastName: '', dateOfBirth: '', gender: '', bio: '' });
  const [loading, setLoading] = useState(false);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleNext = async () => {
    if (!form.firstName || !form.dateOfBirth || !form.gender) return;
    setLoading(true);
    const result = await dispatch(saveBasicInfo(form));
    setLoading(false);
    if (!result.error) navigation.navigate('Photos');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.step}>Step 1 of 5</Text>
        <Text style={styles.title}>Tell us about yourself</Text>

        <Text style={styles.label}>First name *</Text>
        <TextInput style={styles.input} value={form.firstName} onChangeText={v => set('firstName', v)} placeholder="First name" placeholderTextColor="#4B5563" />

        <Text style={styles.label}>Last name</Text>
        <TextInput style={styles.input} value={form.lastName} onChangeText={v => set('lastName', v)} placeholder="Last name" placeholderTextColor="#4B5563" />

        <Text style={styles.label}>Date of birth *</Text>
        <TextInput
          style={styles.input}
          value={form.dateOfBirth}
          onChangeText={v => set('dateOfBirth', v)}
          placeholder="MM/DD/YYYY"
          placeholderTextColor="#4B5563"
          keyboardType="numbers-and-punctuation"
        />

        <Text style={styles.label}>I am... *</Text>
        <View style={styles.chipRow}>
          {GENDERS.map(g => (
            <TouchableOpacity
              key={g}
              style={[styles.chip, form.gender === g && styles.chipActive]}
              onPress={() => set('gender', g)}
            >
              <Text style={[styles.chipText, form.gender === g && styles.chipTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Bio (optional)</Text>
        <TextInput
          style={[styles.input, styles.bio]}
          value={form.bio}
          onChangeText={v => set('bio', v)}
          placeholder="Tell potential matches a little about you..."
          placeholderTextColor="#4B5563"
          multiline
          maxLength={300}
        />
        <Text style={styles.charCount}>{form.bio.length}/300</Text>

        <TouchableOpacity
          style={[styles.btn, (!form.firstName || !form.dateOfBirth || !form.gender) && styles.btnDisabled]}
          onPress={handleNext}
          disabled={loading || !form.firstName || !form.dateOfBirth || !form.gender}
        >
          <Text style={styles.btnText}>{loading ? 'Saving...' : 'Next →'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  scroll: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 16 },
  step: { color: '#8B5CF6', fontWeight: '600', marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#F9FAFB', marginBottom: 24 },
  label: { color: '#9CA3AF', fontSize: 14, marginBottom: 6, marginTop: 16 },
  input: {
    backgroundColor: '#1F2937', borderRadius: 12, padding: 14,
    fontSize: 16, color: '#F9FAFB',
  },
  bio: { minHeight: 100, textAlignVertical: 'top' },
  charCount: { color: '#4B5563', textAlign: 'right', fontSize: 12, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: {
    borderWidth: 1, borderColor: '#374151', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  chipActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  chipText: { color: '#9CA3AF', fontSize: 14 },
  chipTextActive: { color: '#fff' },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 32,
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
