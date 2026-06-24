import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  Animated, PanResponder, Dimensions, Image, ScrollView
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFeed, likeProfile, passProfile, clearLastMatch } from '../../store/slices/discoverySlice';
import Icon from 'react-native-vector-icons/Ionicons';

const { width: SCREEN_W } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_W * 0.3;

function ProfileCard({ profile, onLike, onPass }) {
  const pan = useRef(new Animated.ValueXY()).current;
  const rotate = pan.x.interpolate({ inputRange: [-SCREEN_W, SCREEN_W], outputRange: ['-20deg', '20deg'] });
  const likeOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const passOpacity = pan.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx > SWIPE_THRESHOLD) {
        Animated.spring(pan, { toValue: { x: SCREEN_W * 1.5, y: gesture.dy }, useNativeDriver: false }).start(onLike);
      } else if (gesture.dx < -SWIPE_THRESHOLD) {
        Animated.spring(pan, { toValue: { x: -SCREEN_W * 1.5, y: gesture.dy }, useNativeDriver: false }).start(onPass);
      } else {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      }
    },
  });

  const photo = profile.media?.[0]?.url;
  const age = profile.dateOfBirth
    ? Math.floor((Date.now() - new Date(profile.dateOfBirth)) / (1000 * 60 * 60 * 24 * 365.25))
    : null;

  return (
    <Animated.View
      style={[styles.card, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}
      {...panResponder.panHandlers}
    >
      {photo ? (
        <Image source={{ uri: photo }} style={styles.cardPhoto} />
      ) : (
        <View style={[styles.cardPhoto, styles.noPhoto]} />
      )}

      <Animated.View style={[styles.likeStamp, { opacity: likeOpacity }]}>
        <Text style={styles.stampLike}>LIKE</Text>
      </Animated.View>
      <Animated.View style={[styles.passStamp, { opacity: passOpacity }]}>
        <Text style={styles.stampPass}>PASS</Text>
      </Animated.View>

      <View style={styles.cardInfo}>
        <View style={styles.cardNameRow}>
          <Text style={styles.cardName}>{profile.firstName}{age ? `, ${age}` : ''}</Text>
          {profile.strataLabel && (
            <View style={styles.strataBadge}>
              <Text style={styles.strataBadgeText}>Outside strata</Text>
            </View>
          )}
        </View>
        <Text style={styles.cardSub}>{profile.city}{profile.heightInches ? ` · ${Math.floor(profile.heightInches / 12)}'${profile.heightInches % 12}"` : ''}</Text>

        <View style={styles.scoreRow}>
          <View style={styles.scoreBar}>
            <View style={[styles.scoreFill, { width: `${profile.compatibilityScore || 0}%` }]} />
          </View>
          <Text style={styles.scoreText}>{profile.compatibilityScore || 0}% match</Text>
        </View>

        {profile.promptAnswers?.slice(0, 1).map(pa => (
          <View key={pa.id} style={styles.promptChip}>
            <Text style={styles.promptQ}>{pa.prompt?.text}</Text>
            <Text style={styles.promptA}>{pa.answer}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

export default function DiscoveryScreen({ navigation }) {
  const dispatch = useDispatch();
  const { profiles, currentIndex, loading, lastMatch } = useSelector(s => s.discovery);

  useEffect(() => { dispatch(fetchFeed(0)); }, []);

  useEffect(() => {
    if (profiles.length - currentIndex < 5) {
      const nextPage = Math.floor(currentIndex / 20) + 1;
      dispatch(fetchFeed(nextPage));
    }
  }, [currentIndex]);

  useEffect(() => {
    if (lastMatch) {
      // Show match animation/modal
      setTimeout(() => dispatch(clearLastMatch()), 3000);
    }
  }, [lastMatch]);

  const current = profiles[currentIndex];

  const handleLike = () => current && dispatch(likeProfile(current.userId));
  const handlePass = () => current && dispatch(passProfile(current.userId));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>Councl</Text>
      </View>

      <View style={styles.cardStack}>
        {!current && !loading && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👀</Text>
            <Text style={styles.emptyText}>You've seen everyone nearby.</Text>
            <Text style={styles.emptySubtext}>Check back soon for new profiles.</Text>
          </View>
        )}

        {profiles.slice(currentIndex, currentIndex + 2).reverse().map((p, i) => (
          i === 1 ? (
            <ProfileCard
              key={p.userId}
              profile={p}
              onLike={handleLike}
              onPass={handlePass}
            />
          ) : (
            <View key={p.userId} style={[styles.card, styles.cardBehind]}>
              <Image source={{ uri: p.media?.[0]?.url }} style={styles.cardPhoto} />
            </View>
          )
        ))}
      </View>

      {lastMatch && (
        <View style={styles.matchBanner}>
          <Text style={styles.matchText}>It's a Match! 🎉</Text>
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.passBtn} onPress={handlePass}>
          <Icon name="close" size={32} color="#EF4444" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.likeBtn} onPress={handleLike}>
          <Icon name="heart" size={32} color="#8B5CF6" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  logo: { fontSize: 28, fontWeight: '800', color: '#8B5CF6' },
  cardStack: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    position: 'absolute', width: SCREEN_W - 24, borderRadius: 20, overflow: 'hidden',
    backgroundColor: '#1F2937', elevation: 4, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8,
  },
  cardBehind: { transform: [{ scale: 0.95 }], top: 8 },
  cardPhoto: { width: '100%', height: 480 },
  noPhoto: { backgroundColor: '#374151' },
  cardInfo: { padding: 16 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardName: { fontSize: 22, fontWeight: '700', color: '#F9FAFB' },
  strataBadge: { backgroundColor: '#374151', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  strataBadgeText: { color: '#9CA3AF', fontSize: 11 },
  cardSub: { color: '#9CA3AF', marginTop: 2, marginBottom: 12 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  scoreBar: { flex: 1, height: 4, backgroundColor: '#374151', borderRadius: 2 },
  scoreFill: { height: '100%', backgroundColor: '#8B5CF6', borderRadius: 2 },
  scoreText: { color: '#8B5CF6', fontWeight: '700', fontSize: 13 },
  promptChip: { backgroundColor: '#111827', borderRadius: 12, padding: 12 },
  promptQ: { color: '#8B5CF6', fontSize: 12, fontWeight: '600', marginBottom: 4 },
  promptA: { color: '#E5E7EB', fontSize: 14 },
  likeStamp: {
    position: 'absolute', top: 48, left: 24,
    borderWidth: 3, borderColor: '#8B5CF6', borderRadius: 8, padding: 8, transform: [{ rotate: '-20deg' }],
  },
  passStamp: {
    position: 'absolute', top: 48, right: 24,
    borderWidth: 3, borderColor: '#EF4444', borderRadius: 8, padding: 8, transform: [{ rotate: '20deg' }],
  },
  stampLike: { color: '#8B5CF6', fontWeight: '800', fontSize: 20 },
  stampPass: { color: '#EF4444', fontWeight: '800', fontSize: 20 },
  matchBanner: {
    position: 'absolute', bottom: 120, alignSelf: 'center',
    backgroundColor: '#8B5CF6', borderRadius: 20, paddingHorizontal: 24, paddingVertical: 12,
  },
  matchText: { color: '#fff', fontWeight: '800', fontSize: 18 },
  actions: {
    flexDirection: 'row', justifyContent: 'center', gap: 48,
    paddingBottom: 24, paddingTop: 12,
  },
  passBtn: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#1F2937',
    justifyContent: 'center', alignItems: 'center', elevation: 4,
  },
  likeBtn: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#1F2937',
    justifyContent: 'center', alignItems: 'center', elevation: 4,
  },
  empty: { alignItems: 'center' },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { color: '#F9FAFB', fontSize: 20, fontWeight: '600', marginBottom: 8 },
  emptySubtext: { color: '#9CA3AF' },
});
