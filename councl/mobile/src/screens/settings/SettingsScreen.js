import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

const SETTINGS = [
  { section: 'Account', items: [
    { icon: 'person-outline', label: 'Edit Profile' },
    { icon: 'notifications-outline', label: 'Notifications' },
    { icon: 'lock-closed-outline', label: 'Privacy' },
  ]},
  { section: 'Discovery', items: [
    { icon: 'location-outline', label: 'Location' },
    { icon: 'options-outline', label: 'Match Preferences' },
  ]},
  { section: 'Support', items: [
    { icon: 'flag-outline', label: 'Report a problem' },
    { icon: 'document-text-outline', label: 'Terms of Service' },
    { icon: 'shield-outline', label: 'Privacy Policy' },
  ]},
];

export default function SettingsScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView>
        {SETTINGS.map(({ section, items }) => (
          <View key={section} style={styles.section}>
            <Text style={styles.sectionTitle}>{section}</Text>
            <View style={styles.card}>
              {items.map((item, i) => (
                <TouchableOpacity key={item.label} style={[styles.row, i < items.length - 1 && styles.rowBorder]}>
                  <Icon name={item.icon} size={20} color="#9CA3AF" />
                  <Text style={styles.rowLabel}>{item.label}</Text>
                  <Icon name="chevron-forward" size={16} color="#4B5563" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <Text style={styles.version}>Councl v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  title: { fontSize: 18, fontWeight: '700', color: '#F9FAFB' },
  section: { paddingHorizontal: 20, marginBottom: 20, marginTop: 8 },
  sectionTitle: { color: '#6B7280', fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
  card: { backgroundColor: '#1F2937', borderRadius: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#111827' },
  rowLabel: { flex: 1, color: '#E5E7EB', fontSize: 15 },
  version: { textAlign: 'center', color: '#374151', fontSize: 12, paddingBottom: 32 },
});
