import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, Image, TouchableOpacity, ScrollView, Switch } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { signOut } from '../../store/slices/authSlice';
import { profileAPI } from '../../services/api';
import Icon from 'react-native-vector-icons/Ionicons';

const STRATA_LABELS = { 1: 'Elite', 2: 'Professional', 3: 'Established', 4: 'Growing', 5: 'Emerging' };

export default function ProfileScreen({ navigation }) {
  const dispatch = useDispatch();
  const { data } = useSelector(s => s.profile);
  const profile = data?.profile;
  const user = data?.user;
  const [allowOutside, setAllowOutside] = React.useState(user?.allowOutsideStrata || false);

  const photo = profile?.media?.[0]?.url;
  const age = profile?.dateOfBirth
    ? Math.floor((Date.now() - new Date(profile.dateOfBirth)) / (1000 * 60 * 60 * 24 * 365.25))
    : null;

  const toggleStrata = async (val) => {
    setAllowOutside(val);
    await profileAPI.updateStrataOptIn(val);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.hero}>
          <View style={styles.photoContainer}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.photoFallback]}>
                <Icon name="person" size={40} color="#8B5CF6" />
              </View>
            )}
          </View>
          <Text style={styles.name}>{profile?.firstName}{age ? `, ${age}` : ''}</Text>
          <View style={styles.strataBadge}>
            <Text style={styles.strataText}>Strata {user?.strataTier}: {STRATA_LABELS[user?.strataTier] || ''}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingLabel}>Show profiles outside my strata</Text>
              <Text style={styles.settingSubtitle}>See adjacent strata (+/- 1 tier)</Text>
            </View>
            <Switch value={allowOutside} onValueChange={toggleStrata} trackColor={{ true: '#8B5CF6' }} />
          </View>
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={styles.menuRow} onPress={() => navigation.navigate('Settings')}>
            <Icon name="settings-outline" size={20} color="#9CA3AF" />
            <Text style={styles.menuLabel}>Settings</Text>
            <Icon name="chevron-forward" size={16} color="#4B5563" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuRow}>
            <Icon name="shield-checkmark-outline" size={20} color="#9CA3AF" />
            <Text style={styles.menuLabel}>Verify Income</Text>
            <Icon name="chevron-forward" size={16} color="#4B5563" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuRow}>
            <Icon name="help-circle-outline" size={20} color="#9CA3AF" />
            <Text style={styles.menuLabel}>Help & Safety</Text>
            <Icon name="chevron-forward" size={16} color="#4B5563" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.signOutBtn} onPress={() => dispatch(signOut())}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  hero: { alignItems: 'center', paddingVertical: 32 },
  photoContainer: { marginBottom: 16 },
  photo: { width: 100, height: 100, borderRadius: 50 },
  photoFallback: { backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center' },
  name: { fontSize: 24, fontWeight: '700', color: '#F9FAFB', marginBottom: 8 },
  strataBadge: { backgroundColor: '#8B5CF620', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
  strataText: { color: '#8B5CF6', fontWeight: '700', fontSize: 13 },
  section: { marginHorizontal: 20, marginBottom: 16, backgroundColor: '#1F2937', borderRadius: 16, overflow: 'hidden' },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 16,
  },
  settingLabel: { color: '#F9FAFB', fontSize: 15, fontWeight: '600' },
  settingSubtitle: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, borderBottomWidth: 1, borderBottomColor: '#111827',
  },
  menuLabel: { flex: 1, color: '#E5E7EB', fontSize: 15 },
  signOutBtn: {
    margin: 20, borderWidth: 1, borderColor: '#374151',
    borderRadius: 14, padding: 16, alignItems: 'center',
  },
  signOutText: { color: '#EF4444', fontWeight: '600', fontSize: 15 },
});
