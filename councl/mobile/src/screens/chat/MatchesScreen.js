import React, { useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, SafeAreaView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMatches } from '../../store/slices/matchSlice';
import { formatDistanceToNow } from 'date-fns';

export default function MatchesScreen({ navigation }) {
  const dispatch = useDispatch();
  const { list, loading } = useSelector(s => s.matches);

  useEffect(() => { dispatch(fetchMatches()); }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Matches</Text>
      <FlatList
        data={list}
        keyExtractor={m => m.matchId}
        refreshing={loading}
        onRefresh={() => dispatch(fetchMatches())}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.row}
            onPress={() => navigation.navigate('Chat', { matchId: item.matchId, name: item.otherUser.firstName })}
          >
            <View style={styles.avatar}>
              {item.otherUser.photo ? (
                <Image source={{ uri: item.otherUser.photo }} style={styles.avatarImg} />
              ) : (
                <View style={[styles.avatarImg, styles.avatarFallback]}>
                  <Text style={styles.avatarInitial}>{item.otherUser.firstName?.[0]}</Text>
                </View>
              )}
            </View>
            <View style={styles.content}>
              <Text style={styles.name}>{item.otherUser.firstName}</Text>
              <Text style={styles.lastMsg} numberOfLines={1}>
                {item.lastMessage?.content || 'Say hello!'}
              </Text>
            </View>
            <Text style={styles.time}>
              {item.lastMessage ? formatDistanceToNow(new Date(item.lastMessage.createdAt), { addSuffix: false }) : 'new'}
            </Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💜</Text>
            <Text style={styles.emptyText}>No matches yet.</Text>
            <Text style={styles.emptySub}>Keep swiping or let your council help!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  title: { fontSize: 28, fontWeight: '700', color: '#F9FAFB', padding: 20 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1F2937' },
  avatar: { marginRight: 14 },
  avatarImg: { width: 56, height: 56, borderRadius: 28 },
  avatarFallback: { backgroundColor: '#374151', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { color: '#8B5CF6', fontSize: 22, fontWeight: '700' },
  content: { flex: 1 },
  name: { color: '#F9FAFB', fontWeight: '600', fontSize: 16, marginBottom: 4 },
  lastMsg: { color: '#6B7280', fontSize: 14 },
  time: { color: '#4B5563', fontSize: 12 },
  empty: { flex: 1, alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { color: '#F9FAFB', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptySub: { color: '#6B7280' },
});
