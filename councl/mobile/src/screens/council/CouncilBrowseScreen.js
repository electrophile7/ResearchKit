import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Image, Dimensions, Animated, PanResponder, useRef } from 'react-native';
import { useDispatch } from 'react-redux';
import { fetchFeed } from '../../store/slices/discoverySlice';
import { nominateCandidate } from '../../store/slices/councilSlice';
import { councilAPI } from '../../services/api';
import Icon from 'react-native-vector-icons/Ionicons';

const { width: SCREEN_W } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_W * 0.3;

export default function CouncilBrowseScreen({ route, navigation }) {
  const { councilId, ownerName } = route.params;
  const dispatch = useDispatch();
  const [profiles, setProfiles] = React.useState([]);
  const [index, setIndex] = React.useState(0);
  const [nominated, setNominated] = React.useState(0);
  const pan = React.useRef(new Animated.ValueXY()).current;

  useEffect(() => {
    councilAPI.getCouncilFeed(councilId).then(r => setProfiles(r.data));
  }, [councilId]);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx > SWIPE_THRESHOLD) {
        Animated.spring(pan, { toValue: { x: SCREEN_W * 1.5, y: gesture.dy }, useNativeDriver: false }).start(handleNominate);
      } else if (gesture.dx < -SWIPE_THRESHOLD) {
        Animated.spring(pan, { toValue: { x: -SCREEN_W * 1.5, y: gesture.dy }, useNativeDriver: false }).start(handlePass);
      } else {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      }
    },
  });

  const current = profiles[index];
  const rotate = pan.x.interpolate({ inputRange: [-SCREEN_W, SCREEN_W], outputRange: ['-20deg', '20deg'] });
  const likeOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const passOpacity = pan.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  const advance = () => {
    pan.setValue({ x: 0, y: 0 });
    setIndex(i => i + 1);
  };

  const handleNominate = () => {
    if (!current) return;
    dispatch(nominateCandidate({ councilId, candidateId: current.userId }));
    setNominated(n => n + 1);
    advance();
  };

  const handlePass = () => advance();

  const age = current?.dateOfBirth
    ? Math.floor((Date.now() - new Date(current.dateOfBirth)) / (1000 * 60 * 60 * 24 * 365.25))
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Browsing for {ownerName}</Text>
          <Text style={styles.subtitle}>{nominated} nominated</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.hint}>Swipe right to nominate, left to skip</Text>

      <View style={styles.stack}>
        {!current ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyText}>All done!</Text>
            <Text style={styles.emptySub}>You've nominated {nominated} candidate{nominated !== 1 ? 's' : ''} for {ownerName}.</Text>
            <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.doneBtnText}>Back to councils</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Animated.View
            style={[styles.card, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}
            {...panResponder.panHandlers}
          >
            {current.media?.[0]?.url && (
              <Image source={{ uri: current.media[0].url }} style={styles.photo} />
            )}

            <Animated.View style={[styles.nominateStamp, { opacity: likeOpacity }]}>
              <Text style={styles.nominateText}>NOMINATE</Text>
            </Animated.View>
            <Animated.View style={[styles.passStamp, { opacity: passOpacity }]}>
              <Text style={styles.passText}>SKIP</Text>
            </Animated.View>

            <View style={styles.info}>
              <Text style={styles.name}>{current.firstName}{age ? `, ${age}` : ''}</Text>
              <View style={styles.scoreRow}>
                <View style={styles.scoreBar}>
                  <View style={[styles.scoreFill, { width: `${current.compatibilityScore || 0}%` }]} />
                </View>
                <Text style={styles.scoreText}>{current.compatibilityScore || 0}% for {ownerName}</Text>
              </View>
              {current.promptAnswers?.[0] && (
                <View style={styles.prompt}>
                  <Text style={styles.promptQ}>{current.promptAnswers[0].prompt?.text}</Text>
                  <Text style={styles.promptA}>{current.promptAnswers[0].answer}</Text>
                </View>
              )}
            </View>
          </Animated.View>
        )}
      </View>

      {current && (
        <View style={styles.btns}>
          <TouchableOpacity style={styles.passBtn} onPress={handlePass}>
            <Icon name="close" size={28} color="#EF4444" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.nominateBtn} onPress={handleNominate}>
            <Icon name="heart" size={28} color="#8B5CF6" />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  title: { fontSize: 16, fontWeight: '700', color: '#F9FAFB', textAlign: 'center' },
  subtitle: { color: '#8B5CF6', fontSize: 12, textAlign: 'center', marginTop: 2 },
  hint: { textAlign: 'center', color: '#4B5563', fontSize: 13, marginBottom: 8 },
  stack: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    width: SCREEN_W - 24, borderRadius: 20, overflow: 'hidden',
    backgroundColor: '#1F2937', elevation: 4,
  },
  photo: { width: '100%', height: 420 },
  nominateStamp: {
    position: 'absolute', top: 48, left: 24,
    borderWidth: 3, borderColor: '#8B5CF6', borderRadius: 8, padding: 8, transform: [{ rotate: '-20deg' }],
  },
  nominateText: { color: '#8B5CF6', fontWeight: '800', fontSize: 18 },
  passStamp: {
    position: 'absolute', top: 48, right: 24,
    borderWidth: 3, borderColor: '#EF4444', borderRadius: 8, padding: 8, transform: [{ rotate: '20deg' }],
  },
  passText: { color: '#EF4444', fontWeight: '800', fontSize: 18 },
  info: { padding: 16 },
  name: { fontSize: 20, fontWeight: '700', color: '#F9FAFB', marginBottom: 8 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  scoreBar: { flex: 1, height: 4, backgroundColor: '#374151', borderRadius: 2 },
  scoreFill: { height: '100%', backgroundColor: '#8B5CF6', borderRadius: 2 },
  scoreText: { color: '#8B5CF6', fontWeight: '700', fontSize: 12 },
  prompt: { backgroundColor: '#111827', borderRadius: 12, padding: 12 },
  promptQ: { color: '#8B5CF6', fontSize: 12, fontWeight: '600', marginBottom: 4 },
  promptA: { color: '#E5E7EB', fontSize: 14 },
  btns: { flexDirection: 'row', justifyContent: 'center', gap: 48, padding: 20 },
  passBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center' },
  nominateBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingHorizontal: 32 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyText: { color: '#F9FAFB', fontSize: 22, fontWeight: '700', marginBottom: 8 },
  emptySub: { color: '#6B7280', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  doneBtn: { backgroundColor: '#8B5CF6', borderRadius: 14, paddingHorizontal: 32, paddingVertical: 14 },
  doneBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
