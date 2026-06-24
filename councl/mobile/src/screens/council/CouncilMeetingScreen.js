import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, Image, TouchableOpacity, Dimensions } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMeeting, decideMeeting } from '../../store/slices/councilSlice';
import Icon from 'react-native-vector-icons/Ionicons';

const { width: W } = Dimensions.get('window');

function NominatorAvatars({ nominators }) {
  return (
    <View style={styles.nominators}>
      <Text style={styles.nominatedBy}>Nominated by your council:</Text>
      <View style={styles.nominatorRow}>
        {nominators.map((n, i) => (
          <View key={n.userId} style={[styles.nominatorAvatar, { marginLeft: i > 0 ? -12 : 0, zIndex: nominators.length - i }]}>
            {n.photo ? (
              <Image source={{ uri: n.photo }} style={styles.nominatorPhoto} />
            ) : (
              <View style={[styles.nominatorPhoto, styles.nominatorFallback]}>
                <Text style={styles.nominatorInitial}>{n.name?.[0] || '?'}</Text>
              </View>
            )}
          </View>
        ))}
        <Text style={styles.nominatorNames}>
          {nominators.map(n => n.name || 'Member').join(', ')}
        </Text>
      </View>
    </View>
  );
}

function CandidateCard({ item, onApprove, onPass }) {
  const { candidate, nominators, compatibilityScore, councilLikeCount } = item;
  const photo = candidate.media?.[0]?.url;
  const age = candidate.dateOfBirth
    ? Math.floor((Date.now() - new Date(candidate.dateOfBirth)) / (1000 * 60 * 60 * 24 * 365.25))
    : null;

  return (
    <View style={styles.card}>
      {photo && <Image source={{ uri: photo }} style={styles.cardPhoto} />}

      <View style={styles.scoreHeader}>
        <View style={styles.scoreCircle}>
          <Text style={styles.scoreNumber}>{compatibilityScore}</Text>
          <Text style={styles.scoreLabel}>%</Text>
        </View>
        <View style={styles.scoreDetails}>
          <Text style={styles.scoreTitle}>Compatibility Score</Text>
          <Text style={styles.scoreSub}>{councilLikeCount} council member{councilLikeCount > 1 ? 's' : ''} nominated this person</Text>
          {councilLikeCount > 1 && (
            <View style={styles.boostBadge}>
              <Icon name="flash" size={12} color="#fff" />
              <Text style={styles.boostText}>Council boost applied</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.name}>{candidate.firstName}{age ? `, ${age}` : ''}</Text>
        <Text style={styles.sub}>{candidate.city}{candidate.heightInches ? ` · ${Math.floor(candidate.heightInches / 12)}'${candidate.heightInches % 12}"` : ''}</Text>

        {candidate.promptAnswers?.slice(0, 1).map(pa => (
          <View key={pa.id} style={styles.promptChip}>
            <Text style={styles.promptQ}>{pa.prompt?.text}</Text>
            <Text style={styles.promptA}>{pa.answer}</Text>
          </View>
        ))}

        <NominatorAvatars nominators={nominators} />
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.passBtn} onPress={onPass}>
          <Icon name="close" size={24} color="#EF4444" />
          <Text style={styles.passBtnText}>Pass</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.approveBtn} onPress={onApprove}>
          <Icon name="heart" size={24} color="#fff" />
          <Text style={styles.approveBtnText}>Send Like</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function CouncilMeetingScreen({ navigation }) {
  const dispatch = useDispatch();
  const { meeting, meetingLoading } = useSelector(s => s.council);

  useEffect(() => { dispatch(fetchMeeting()); }, []);

  const handleDecide = (candidateId, approve) => dispatch(decideMeeting({ candidateId, approve }));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Icon name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Council Meeting</Text>
      </View>
      <Text style={styles.subtitle}>Your council picked these candidates for you. Make the final call.</Text>

      {meeting.length === 0 && !meetingLoading ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🪑</Text>
          <Text style={styles.emptyText}>No nominations yet.</Text>
          <Text style={styles.emptySub}>Your council members haven't nominated anyone. Remind them to browse on your behalf.</Text>
        </View>
      ) : (
        <FlatList
          data={meeting}
          keyExtractor={m => m.candidate.userId}
          renderItem={({ item }) => (
            <CandidateCard
              item={item}
              onApprove={() => handleDecide(item.candidate.userId, true)}
              onPass={() => handleDecide(item.candidate.userId, false)}
            />
          )}
          contentContainerStyle={styles.list}
          refreshing={meetingLoading}
          onRefresh={() => dispatch(fetchMeeting())}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  back: { marginRight: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#F9FAFB' },
  subtitle: { color: '#6B7280', paddingHorizontal: 20, marginBottom: 16, fontSize: 14 },
  list: { paddingHorizontal: 16, gap: 20, paddingBottom: 40 },
  card: { backgroundColor: '#1F2937', borderRadius: 20, overflow: 'hidden' },
  cardPhoto: { width: '100%', height: W * 0.6 },
  scoreHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#111827', padding: 16,
  },
  scoreCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#8B5CF6', justifyContent: 'center', alignItems: 'center', flexDirection: 'row',
  },
  scoreNumber: { color: '#fff', fontWeight: '800', fontSize: 20 },
  scoreLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
  scoreDetails: { flex: 1 },
  scoreTitle: { color: '#F9FAFB', fontWeight: '700', fontSize: 14 },
  scoreSub: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  boostBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#7C3AED', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3,
    alignSelf: 'flex-start', marginTop: 6,
  },
  boostText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  info: { padding: 16 },
  name: { fontSize: 22, fontWeight: '700', color: '#F9FAFB' },
  sub: { color: '#9CA3AF', marginTop: 2, marginBottom: 12 },
  promptChip: { backgroundColor: '#111827', borderRadius: 12, padding: 12, marginBottom: 12 },
  promptQ: { color: '#8B5CF6', fontSize: 12, fontWeight: '600', marginBottom: 4 },
  promptA: { color: '#E5E7EB', fontSize: 14 },
  nominators: { marginTop: 4 },
  nominatedBy: { color: '#6B7280', fontSize: 12, marginBottom: 6 },
  nominatorRow: { flexDirection: 'row', alignItems: 'center' },
  nominatorAvatar: { width: 32, height: 32, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: '#1F2937' },
  nominatorPhoto: { width: '100%', height: '100%' },
  nominatorFallback: { backgroundColor: '#374151', justifyContent: 'center', alignItems: 'center' },
  nominatorInitial: { color: '#8B5CF6', fontWeight: '700' },
  nominatorNames: { color: '#9CA3AF', fontSize: 12, marginLeft: 8 },
  actions: { flexDirection: 'row', padding: 16, gap: 12 },
  passBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderWidth: 1, borderColor: '#EF4444', borderRadius: 14, paddingVertical: 14,
  },
  passBtnText: { color: '#EF4444', fontWeight: '700' },
  approveBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: '#8B5CF6', borderRadius: 14, paddingVertical: 14,
  },
  approveBtnText: { color: '#fff', fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', paddingTop: 80, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { color: '#F9FAFB', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptySub: { color: '#6B7280', textAlign: 'center', lineHeight: 22 },
});
