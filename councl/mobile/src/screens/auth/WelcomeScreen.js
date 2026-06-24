import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Image } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { signInWithGoogle } from '../../store/slices/authSlice';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({ webClientId: 'YOUR_GOOGLE_WEB_CLIENT_ID' });

export default function WelcomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const { loading, error } = useSelector(s => s.auth);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.logo}>Councl</Text>
        <Text style={styles.tagline}>Find your person.{'\n'}With a little help from your people.</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.googleBtn}
          onPress={() => dispatch(signInWithGoogle())}
          disabled={loading}
        >
          <Text style={styles.googleBtnText}>Continue with Google</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.phoneBtn}
          onPress={() => navigation.navigate('PhoneAuth')}
        >
          <Text style={styles.phoneBtnText}>Continue with Phone</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.emailBtn}
          onPress={() => navigation.navigate('EmailAuth')}
        >
          <Text style={styles.emailBtnText}>Continue with Email</Text>
        </TouchableOpacity>

        {error && <Text style={styles.error}>{error}</Text>}

        <Text style={styles.legal}>
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  logo: { fontSize: 52, fontWeight: '800', color: '#8B5CF6', letterSpacing: -1 },
  tagline: { fontSize: 22, color: '#E5E7EB', textAlign: 'center', marginTop: 16, lineHeight: 30 },
  actions: { paddingHorizontal: 24, paddingBottom: 48, gap: 12 },
  googleBtn: {
    backgroundColor: '#fff', borderRadius: 14, paddingVertical: 16,
    alignItems: 'center',
  },
  googleBtnText: { color: '#111', fontWeight: '600', fontSize: 16 },
  phoneBtn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, paddingVertical: 16,
    alignItems: 'center',
  },
  phoneBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  emailBtn: {
    borderWidth: 1, borderColor: '#374151', borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
  },
  emailBtnText: { color: '#9CA3AF', fontWeight: '600', fontSize: 16 },
  error: { color: '#EF4444', textAlign: 'center', marginTop: 8 },
  legal: { color: '#4B5563', textAlign: 'center', fontSize: 12, marginTop: 16 },
});
