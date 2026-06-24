import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, TextInput } from 'react-native';
import { useDispatch } from 'react-redux';
import { saveQuestionnaire } from '../../store/slices/profileSlice';

const OPTIONS = {
  religion: ['Christian', 'Catholic', 'Muslim', 'Jewish', 'Hindu', 'Buddhist', 'Spiritual', 'Agnostic', 'Atheist', 'Other', 'Prefer not to say'],
  ethnicity: ['Black/African', 'White/Caucasian', 'Hispanic/Latino', 'Asian', 'South Asian', 'East Asian', 'Middle Eastern', 'Pacific Islander', 'Indigenous', 'Mixed', 'Other'],
  educationLevel: ['HIGH_SCHOOL', 'SOME_COLLEGE', 'ASSOCIATES', 'BACHELORS', 'MASTERS', 'DOCTORATE', 'TRADE_SCHOOL'],
  educationLabels: ['High School', 'Some College', 'Associate\'s', 'Bachelor\'s', 'Master\'s', 'Doctorate', 'Trade School'],
  incomeRange: ['under-25k', '25k-50k', '50k-75k', '75k-100k', '100k-150k', '150k-200k', '200k-300k', '300k+'],
  relationshipType: ['CASUAL', 'SERIOUS', 'MARRIAGE', 'OPEN', 'UNSURE'],
  relationshipLabels: ['Casual', 'Serious', 'Marriage', 'Open', 'Not sure'],
  datingIntention: ['SHORT_TERM', 'LONG_TERM', 'MARRIAGE', 'EXPLORING'],
  datingLabels: ['Short term', 'Long term', 'Marriage', 'Still exploring'],
  childrenStatus: ['HAVE_AND_WANT_MORE', 'HAVE_NO_MORE', 'DONT_HAVE_WANT', 'DONT_HAVE_DONT_WANT', 'DONT_HAVE_OPEN'],
  childrenLabels: ['Have & want more', 'Have, no more', 'Don\'t have, want', 'Don\'t have, don\'t want', 'Open to it'],
  familyPlan: ['WANT_CHILDREN', 'OPEN_TO_CHILDREN', 'DO_NOT_WANT', 'NOT_SURE'],
  familyLabels: ['Want children', 'Open to children', 'Don\'t want', 'Not sure'],
  alcoholUse: ['NEVER', 'SOCIAL', 'REGULARLY', 'PREFER_NOT_TO_SAY'],
  alcoholLabels: ['Never', 'Socially', 'Regularly', 'Prefer not to say'],
  smokingUse: ['NEVER', 'SOCIALLY', 'REGULARLY', 'TRYING_TO_QUIT'],
  smokingLabels: ['Never', 'Socially', 'Regularly', 'Trying to quit'],
  marijuanaUse: ['NEVER', 'SOCIALLY', 'REGULARLY', 'PREFER_NOT_TO_SAY'],
  marijuanaLabels: ['Never', 'Socially', 'Regularly', 'Prefer not to say'],
  drugUse: ['NEVER', 'RARELY', 'SOMETIMES', 'OFTEN', 'PREFER_NOT_TO_SAY'],
  drugLabels: ['Never', 'Rarely', 'Sometimes', 'Often', 'Prefer not to say'],
  politicalView: ['VERY_LIBERAL', 'LIBERAL', 'MODERATE', 'CONSERVATIVE', 'VERY_CONSERVATIVE', 'APOLITICAL'],
  politicalLabels: ['Very liberal', 'Liberal', 'Moderate', 'Conservative', 'Very conservative', 'Apolitical'],
  parentalMaritalStatus: ['MARRIED', 'DIVORCED', 'SEPARATED', 'WIDOWED', 'NEVER_MARRIED', 'REMARRIED'],
  parentalLabels: ['Married', 'Divorced', 'Separated', 'Widowed', 'Never married', 'Remarried'],
};

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function ChipSelect({ values, labels, value, onChange, multi }) {
  return (
    <View style={styles.chipRow}>
      {values.map((v, i) => {
        const active = multi ? (value || []).includes(v) : value === v;
        return (
          <TouchableOpacity
            key={v}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => {
              if (multi) {
                const cur = value || [];
                onChange(cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]);
              } else {
                onChange(value === v ? null : v);
              }
            }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{labels?.[i] || v}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function QuestionnaireScreen({ navigation }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    religion: null, ethnicity: [], educationLevel: null, incomeRange: null,
    occupation: null, heightInches: '', numberOfSiblings: '',
    relationshipType: null, datingIntention: null, childrenStatus: null, familyPlan: null,
    alcoholUse: null, smokingUse: null, marijuanaUse: null, drugUse: null,
    politicalView: null, parentalMaritalStatus: null,
  });
  const [saving, setSaving] = useState(false);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleNext = async () => {
    setSaving(true);
    await dispatch(saveQuestionnaire(form));
    setSaving(false);
    navigation.navigate('Preferences');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.step}>Step 4 of 5</Text>
        <Text style={styles.title}>About you</Text>

        <Section title="Religion">
          <ChipSelect values={OPTIONS.religion} value={form.religion} onChange={v => set('religion', v)} />
        </Section>

        <Section title="Ethnicity (select all that apply)">
          <ChipSelect values={OPTIONS.ethnicity} value={form.ethnicity} onChange={v => set('ethnicity', v)} multi />
        </Section>

        <Section title="Education">
          <ChipSelect values={OPTIONS.educationLevel} labels={OPTIONS.educationLabels} value={form.educationLevel} onChange={v => set('educationLevel', v)} />
        </Section>

        <Section title="Income Range">
          <ChipSelect values={OPTIONS.incomeRange} value={form.incomeRange} onChange={v => set('incomeRange', v)} />
        </Section>

        <Section title="Height (inches)">
          <TextInput
            style={styles.textInput}
            placeholder="e.g. 68"
            placeholderTextColor="#4B5563"
            keyboardType="number-pad"
            value={form.heightInches}
            onChangeText={v => set('heightInches', v ? parseInt(v) : '')}
          />
        </Section>

        <Section title="Relationship type">
          <ChipSelect values={OPTIONS.relationshipType} labels={OPTIONS.relationshipLabels} value={form.relationshipType} onChange={v => set('relationshipType', v)} />
        </Section>

        <Section title="Dating intention">
          <ChipSelect values={OPTIONS.datingIntention} labels={OPTIONS.datingLabels} value={form.datingIntention} onChange={v => set('datingIntention', v)} />
        </Section>

        <Section title="Children">
          <ChipSelect values={OPTIONS.childrenStatus} labels={OPTIONS.childrenLabels} value={form.childrenStatus} onChange={v => set('childrenStatus', v)} />
        </Section>

        <Section title="Family plans">
          <ChipSelect values={OPTIONS.familyPlan} labels={OPTIONS.familyLabels} value={form.familyPlan} onChange={v => set('familyPlan', v)} />
        </Section>

        <Section title="Alcohol use">
          <ChipSelect values={OPTIONS.alcoholUse} labels={OPTIONS.alcoholLabels} value={form.alcoholUse} onChange={v => set('alcoholUse', v)} />
        </Section>

        <Section title="Tobacco smoking">
          <ChipSelect values={OPTIONS.smokingUse} labels={OPTIONS.smokingLabels} value={form.smokingUse} onChange={v => set('smokingUse', v)} />
        </Section>

        <Section title="Marijuana use">
          <ChipSelect values={OPTIONS.marijuanaUse} labels={OPTIONS.marijuanaLabels} value={form.marijuanaUse} onChange={v => set('marijuanaUse', v)} />
        </Section>

        <Section title="Other drug use">
          <ChipSelect values={OPTIONS.drugUse} labels={OPTIONS.drugLabels} value={form.drugUse} onChange={v => set('drugUse', v)} />
        </Section>

        <Section title="Political views">
          <ChipSelect values={OPTIONS.politicalView} labels={OPTIONS.politicalLabels} value={form.politicalView} onChange={v => set('politicalView', v)} />
        </Section>

        <Section title="Number of siblings">
          <TextInput
            style={styles.textInput}
            placeholder="e.g. 2"
            placeholderTextColor="#4B5563"
            keyboardType="number-pad"
            value={form.numberOfSiblings?.toString()}
            onChangeText={v => set('numberOfSiblings', v ? parseInt(v) : '')}
          />
        </Section>

        <Section title="Parents' relationship status">
          <ChipSelect values={OPTIONS.parentalMaritalStatus} labels={OPTIONS.parentalLabels} value={form.parentalMaritalStatus} onChange={v => set('parentalMaritalStatus', v)} />
        </Section>

        <TouchableOpacity style={styles.btn} onPress={handleNext} disabled={saving}>
          <Text style={styles.btnText}>{saving ? 'Saving...' : 'Next →'}</Text>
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
  section: { marginTop: 28 },
  sectionTitle: { color: '#E5E7EB', fontWeight: '600', fontSize: 15, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1, borderColor: '#374151', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  chipActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  chipText: { color: '#9CA3AF', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  textInput: {
    backgroundColor: '#1F2937', borderRadius: 12, padding: 14,
    fontSize: 16, color: '#F9FAFB',
  },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 40,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
