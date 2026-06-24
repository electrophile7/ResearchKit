import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { registerEmail } from '../../store/slices/authSlice';

export default function EmailAuthScreen({ navigation }) {
  const dispatch = useDispatch();
  const { loading, error, pendingEmail } = useSelector(s => s.auth);
  const [email, setEmail] = useState('');

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.inner}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        {!pendingEmail ? (
          <>
            <Text style={styles.title}>What's your email?</Text>
            <Text style={styles.subtitle}>We'll send you a magic link to sign in.</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#4B5563"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              autoFocus
            />
            <TouchableOpacity style={styles.btn} onPress={() => dispatch(registerEmail(email))} disabled={loading || !email}>
              <Text style={styles.btnText}>{loading ? 'Sending...' : 'Send Link'}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.sentContainer}>
            <Text style={styles.sentIcon}>📧</Text>
            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.subtitle}>We sent a link to {pendingEmail}.{'\n'}Tap it to continue.</Text>
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 16 },
  back: { marginBottom: 32 },
  backText: { color: '#8B5CF6', fontSize: 16 },
  title: { fontSize: 28, fontWeight: '700', color: '#F9FAFB', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#9CA3AF', marginBottom: 32, lineHeight: 24 },
  input: {
    backgroundColor: '#1F2937', borderRadius: 12, padding: 16,
    fontSize: 16, color: '#F9FAFB', marginBottom: 16,
  },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sentContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sentIcon: { fontSize: 64, marginBottom: 24 },
  error: { color: '#EF4444', textAlign: 'center', marginTop: 12 },
});
