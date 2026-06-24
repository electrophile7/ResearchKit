import React, { useEffect, useState, useRef } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import { useSelector } from 'react-redux';
import { messageAPI } from '../../services/api';
import { getSocket } from '../../services/socket';
import Icon from 'react-native-vector-icons/Ionicons';
import { formatDistanceToNow } from 'date-fns';

export default function ChatScreen({ route, navigation }) {
  const { matchId, name } = route.params;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const flatRef = useRef(null);
  const myId = useSelector(s => s.profile.data?.user?.id);

  useEffect(() => {
    messageAPI.getMessages(matchId).then(r => setMessages(r.data));

    const socket = getSocket();
    socket?.emit('join_match', { matchId });
    socket?.on('new_message', ({ matchId: mid, message }) => {
      if (mid === matchId) setMessages(prev => [...prev, message]);
    });
    return () => {
      socket?.emit('leave_match', { matchId });
      socket?.off('new_message');
    };
  }, [matchId]);

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const { data } = await messageAPI.sendMessage(matchId, text.trim());
      setMessages(prev => [...prev, data]);
      setText('');
      setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Icon name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerName}>{name}</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex} keyboardVerticalOffset={90}>
        <FlatList
          ref={flatRef}
          data={messages}
          keyExtractor={m => m.id}
          onContentSizeChange={() => flatRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.senderId === myId;
            return (
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>{item.content}</Text>
                <Text style={styles.bubbleTime}>{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</Text>
              </View>
            );
          }}
          contentContainerStyle={styles.messages}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Message..."
            placeholderTextColor="#4B5563"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]} onPress={send} disabled={!text.trim() || sending}>
            <Icon name="send" size={20} color={text.trim() ? '#8B5CF6' : '#374151'} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#1F2937' },
  back: { marginRight: 12 },
  headerName: { fontSize: 18, fontWeight: '700', color: '#F9FAFB' },
  messages: { padding: 16, gap: 12 },
  bubble: {
    maxWidth: '80%', borderRadius: 16, padding: 12,
    backgroundColor: '#1F2937',
  },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: '#8B5CF6' },
  bubbleTheirs: { alignSelf: 'flex-start' },
  bubbleText: { color: '#E5E7EB', fontSize: 15 },
  bubbleTextMine: { color: '#fff' },
  bubbleTime: { color: 'rgba(255,255,255,0.4)', fontSize: 10, marginTop: 4, textAlign: 'right' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: '#1F2937' },
  input: {
    flex: 1, backgroundColor: '#1F2937', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10, color: '#F9FAFB',
    fontSize: 15, maxHeight: 120,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center' },
  sendBtnDisabled: {},
});
