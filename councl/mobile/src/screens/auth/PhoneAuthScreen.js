import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { sendPhoneCode, verifyPhoneCode } from '../../store/slices/authSlice';

export default function PhoneAuthScreen({ navigation }) {
  const dispatch = useDispatch();
  const { loading, error, pendingPhone } = useSelector(s => s.auth);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');

  const handleSend = () => dispatch(sendPhoneCode(phone));
  const handleVerify = () => dispatch(verifyPhoneCode({ phone: pendingPhone, code }));

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.inner}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        {!pendingPhone ? (
          <>
            <Text style={styles.title}>What's your number?</Text>
            <Text style={styles.subtitle}>We'll send you a verification code.</Text>
            <TextInput
              style={styles.input}
              placeholder="+1 (555) 000-0000"
              placeholderTextColor="#4B5563"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              autoFocus
            />
            <TouchableOpacity style={styles.btn} onPress={handleSend} disabled={loading || !phone}>
              <Text style={styles.btnText}>{loading ? 'Sending...' : 'Send Code'}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.title}>Enter your code</Text>
            <Text style={styles.subtitle}>Sent to {pendingPhone}</Text>
            <TextInput
              style={[styles.input, styles.codeInput]}
              placeholder="000000"
              placeholderTextColor="#4B5563"
              keyboardType="number-pad"
              maxLength={6}
              value={code}
              onChangeText={setCode}
              autoFocus
            />
            <TouchableOpacity style={styles.btn} onPress={handleVerify} disabled={loading || code.length < 6}>
              <Text style={styles.btnText}>{loading ? 'Verifying...' : 'Verify'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => dispatch(sendPhoneCode(pendingPhone))}>
              <Text style={styles.resend}>Resend code</Text>
            </TouchableOpacity>
          </>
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
  subtitle: { fontSize: 16, color: '#9CA3AF', marginBottom: 32 },
  input: {
    backgroundColor: '#1F2937', borderRadius: 12, padding: 16,
    fontSize: 18, color: '#F9FAFB', marginBottom: 16,
  },
  codeInput: { letterSpacing: 12, textAlign: 'center', fontSize: 28 },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  resend: { color: '#8B5CF6', textAlign: 'center', marginTop: 16, fontSize: 15 },
  error: { color: '#EF4444', textAlign: 'center', marginTop: 12 },
});
