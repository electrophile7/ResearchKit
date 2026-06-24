import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, Image, TouchableOpacity, Dimensions } from 'react-native';
import { profileAPI, likeAPI } from '../../services/api';
import Icon from 'react-native-vector-icons/Ionicons';

const { width: W } = Dimensions.get('window');

export default function ViewProfileScreen({ route, navigation }) {
  const { userId } = route.params;
  const [profile, setProfile] = useState(null);
  const [currentPhoto, setCurrentPhoto] = useState(0);

  useEffect(() => {
    profileAPI.getProfile(userId).then(r => setProfile(r.data));
  }, [userId]);

  if (!profile) return <View style={styles.loading}><Text style={styles.loadingText}>Loading...</Text></View>;

  const age = profile.dateOfBirth
    ? Math.floor((Date.now() - new Date(profile.dateOfBirth)) / (1000 * 60 * 60 * 24 * 365.25))
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <Icon name="chevron-back" size={28} color="#fff" />
      </TouchableOpacity>

      <ScrollView>
        {/* Photo carousel */}
        <ScrollView
          horizontal pagingEnabled showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e => setCurrentPhoto(Math.round(e.nativeEvent.contentOffset.x / W))}
          style={styles.photoCarousel}
        >
          {profile.media?.map((m, i) => (
            <Image key={m.id} source={{ uri: m.url }} style={styles.photo} />
          ))}
        </ScrollView>

        <View style={styles.dotRow}>
          {profile.media?.map((_, i) => (
            <View key={i} style={[styles.dot, currentPhoto === i && styles.dotActive]} />
          ))}
        </View>

        <View style={styles.info}>
          <Text style={styles.name}>{profile.firstName}{profile.lastName ? ` ${profile.lastName[0]}.` : ''}{age ? `, ${age}` : ''}</Text>
          <Text style={styles.sub}>{profile.city}{profile.heightInches ? ` · ${Math.floor(profile.heightInches / 12)}'${profile.heightInches % 12}"` : ''}</Text>

          {profile.promptAnswers?.map(pa => (
            <View key={pa.id} style={styles.promptCard}>
              <Text style={styles.promptQ}>{pa.prompt?.text}</Text>
              <Text style={styles.promptA}>{pa.answer}</Text>
            </View>
          ))}

          <View style={styles.tags}>
            {profile.religion && <View style={styles.tag}><Text style={styles.tagText}>{profile.religion}</Text></View>}
            {profile.datingIntention && <View style={styles.tag}><Text style={styles.tagText}>{profile.datingIntention.replace('_', ' ')}</Text></View>}
            {profile.educationLevel && <View style={styles.tag}><Text style={styles.tagText}>{profile.educationLevel.replace('_', ' ')}</Text></View>}
            {profile.politicalView && <View style={styles.tag}><Text style={styles.tagText}>{profile.politicalView.replace('_', ' ')}</Text></View>}
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.passBtn} onPress={() => { likeAPI.pass(userId); navigation.goBack(); }}>
            <Icon name="close" size={28} color="#EF4444" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.likeBtn} onPress={() => { likeAPI.like(userId); navigation.goBack(); }}>
            <Icon name="heart" size={28} color="#8B5CF6" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  loading: { flex: 1, backgroundColor: '#0F0F13', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#9CA3AF' },
  back: { position: 'absolute', top: 52, left: 16, zIndex: 10, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 20, padding: 6 },
  photoCarousel: { width: W, height: W * 1.2 },
  photo: { width: W, height: W * 1.2 },
  dotRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#374151' },
  dotActive: { backgroundColor: '#8B5CF6' },
  info: { paddingHorizontal: 20 },
  name: { fontSize: 28, fontWeight: '700', color: '#F9FAFB' },
  sub: { color: '#9CA3AF', marginTop: 4, marginBottom: 20 },
  promptCard: { backgroundColor: '#1F2937', borderRadius: 16, padding: 16, marginBottom: 12 },
  promptQ: { color: '#8B5CF6', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  promptA: { color: '#E5E7EB', fontSize: 16, lineHeight: 24 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  tag: { backgroundColor: '#1F2937', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  tagText: { color: '#9CA3AF', fontSize: 13 },
  actionRow: { flexDirection: 'row', justifyContent: 'center', gap: 48, padding: 24 },
  passBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center' },
  likeBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center' },
});
