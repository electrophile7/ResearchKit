import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, SafeAreaView, Alert } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { mediaAPI } from '../../services/api';

export default function PhotosScreen({ navigation }) {
  const [media, setMedia] = useState(Array(5).fill(null));
  const [uploading, setUploading] = useState(false);

  const pickMedia = async (index) => {
    const result = await launchImageLibrary({
      mediaType: 'mixed',
      quality: 0.8,
      videoQuality: 'medium',
    });
    if (result.didCancel || !result.assets?.length) return;
    const asset = result.assets[0];

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', { uri: asset.uri, type: asset.type, name: asset.fileName });
      formData.append('order', index.toString());
      const { data } = await mediaAPI.uploadMedia(formData);
      const updated = [...media];
      updated[index] = { ...data, localUri: asset.uri };
      setMedia(updated);
    } catch (err) {
      Alert.alert('Upload failed', err.message);
    } finally {
      setUploading(false);
    }
  };

  const filled = media.filter(Boolean).length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.step}>Step 2 of 5</Text>
        <Text style={styles.title}>Add your photos & videos</Text>
        <Text style={styles.subtitle}>Add up to 5. At least 1 is required.</Text>

        <View style={styles.grid}>
          {media.map((item, i) => (
            <TouchableOpacity key={i} style={[styles.slot, i === 0 && styles.slotLarge]} onPress={() => pickMedia(i)}>
              {item ? (
                <Image source={{ uri: item.localUri || item.url }} style={styles.slotImage} />
              ) : (
                <Text style={styles.plus}>+</Text>
              )}
              {i === 0 && <View style={styles.mainBadge}><Text style={styles.mainBadgeText}>Main</Text></View>}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.btn, filled < 1 && styles.btnDisabled]}
          onPress={() => navigation.navigate('Prompts')}
          disabled={filled < 1 || uploading}
        >
          <Text style={styles.btnText}>{uploading ? 'Uploading...' : `Next → (${filled}/5)`}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const SLOT_SIZE = 100;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 16 },
  step: { color: '#8B5CF6', fontWeight: '600', marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#F9FAFB', marginBottom: 8 },
  subtitle: { color: '#9CA3AF', marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: {
    width: SLOT_SIZE, height: SLOT_SIZE,
    backgroundColor: '#1F2937', borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  slotLarge: { width: SLOT_SIZE * 2 + 8, height: SLOT_SIZE * 2 + 8 },
  slotImage: { width: '100%', height: '100%' },
  plus: { fontSize: 32, color: '#4B5563' },
  mainBadge: {
    position: 'absolute', bottom: 8, left: 8,
    backgroundColor: '#8B5CF6', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2,
  },
  mainBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  btn: {
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 32,
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
