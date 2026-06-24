import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useDispatch } from 'react-redux';
import { setProfileComplete } from '../../store/slices/authSlice';

export default function ProfileCompleteScreen() {
  const dispatch = useDispatch();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.icon}>🎉</Text>
        <Text style={styles.title}>You're all set!</Text>
        <Text style={styles.subtitle}>
          Your profile is complete. Start discovering potential matches — or invite friends to your council to help you find the one.
        </Text>
        <TouchableOpacity style={styles.btn} onPress={() => dispatch(setProfileComplete(true))}>
          <Text style={styles.btnText}>Let's go →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  inner: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  icon: { fontSize: 72, marginBottom: 24 },
  title: { fontSize: 32, fontWeight: '800', color: '#F9FAFB', marginBottom: 16, textAlign: 'center' },
  subtitle: { color: '#9CA3AF', fontSize: 16, textAlign: 'center', lineHeight: 26, marginBottom: 40 },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, paddingHorizontal: 40,
    paddingVertical: 18, width: '100%', alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
