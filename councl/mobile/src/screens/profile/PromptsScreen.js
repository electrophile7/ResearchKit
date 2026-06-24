import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, SafeAreaView, ScrollView, Modal, FlatList } from 'react-native';
import { profileAPI } from '../../services/api';

export default function PromptsScreen({ navigation }) {
  const [allPrompts, setAllPrompts] = useState([]);
  const [selected, setSelected] = useState([null, null, null]); // up to 3 slots
  const [answers, setAnswers] = useState(['', '', '']);
  const [pickerSlot, setPickerSlot] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    profileAPI.getPromptsList().then(r => setAllPrompts(r.data));
  }, []);

  const selectPrompt = (prompt) => {
    const updated = [...selected];
    updated[pickerSlot] = prompt;
    setSelected(updated);
    setPickerSlot(null);
  };

  const setAnswer = (index, text) => {
    const updated = [...answers];
    updated[index] = text;
    setAnswers(updated);
  };

  const readyToSave = selected.filter(Boolean).length >= 2 && answers.filter((a, i) => selected[i] && a.trim()).length >= 2;

  const handleNext = async () => {
    setSaving(true);
    const payload = selected
      .map((p, i) => p ? { promptId: p.id, answer: answers[i], order: i } : null)
      .filter(Boolean);
    await profileAPI.savePrompts(payload);
    setSaving(false);
    navigation.navigate('Questionnaire');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.step}>Step 3 of 5</Text>
        <Text style={styles.title}>Complete 2–3 prompts</Text>
        <Text style={styles.subtitle}>Let your personality shine through.</Text>

        {[0, 1, 2].map(i => (
          <View key={i} style={styles.promptCard}>
            <TouchableOpacity style={styles.promptPicker} onPress={() => setPickerSlot(i)}>
              <Text style={selected[i] ? styles.promptText : styles.promptPlaceholder}>
                {selected[i]?.text || `Pick a prompt ${i < 2 ? '(required)' : '(optional)'}`}
              </Text>
            </TouchableOpacity>
            {selected[i] && (
              <TextInput
                style={styles.answerInput}
                placeholder="Your answer..."
                placeholderTextColor="#4B5563"
                value={answers[i]}
                onChangeText={v => setAnswer(i, v)}
                multiline
                maxLength={300}
              />
            )}
          </View>
        ))}

        <TouchableOpacity
          style={[styles.btn, !readyToSave && styles.btnDisabled]}
          onPress={handleNext}
          disabled={!readyToSave || saving}
        >
          <Text style={styles.btnText}>{saving ? 'Saving...' : 'Next →'}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={pickerSlot !== null} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Choose a prompt</Text>
            <TouchableOpacity onPress={() => setPickerSlot(null)}>
              <Text style={styles.modalClose}>Done</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={allPrompts}
            keyExtractor={p => p.id}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.promptOption} onPress={() => selectPrompt(item)}>
                <Text style={styles.promptOptionText}>{item.text}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  scroll: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 16 },
  step: { color: '#8B5CF6', fontWeight: '600', marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#F9FAFB', marginBottom: 8 },
  subtitle: { color: '#9CA3AF', marginBottom: 24 },
  promptCard: { backgroundColor: '#1F2937', borderRadius: 16, padding: 16, marginBottom: 16 },
  promptPicker: { marginBottom: 12 },
  promptText: { color: '#8B5CF6', fontWeight: '600', fontSize: 15 },
  promptPlaceholder: { color: '#4B5563', fontSize: 15 },
  answerInput: { color: '#F9FAFB', fontSize: 16, lineHeight: 24, minHeight: 80 },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 16,
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  modal: { flex: 1, backgroundColor: '#111827' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 20, borderBottomWidth: 1, borderBottomColor: '#1F2937',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#F9FAFB' },
  modalClose: { color: '#8B5CF6', fontWeight: '600' },
  promptOption: { padding: 20, borderBottomWidth: 1, borderBottomColor: '#1F2937' },
  promptOptionText: { color: '#E5E7EB', fontSize: 16 },
});
