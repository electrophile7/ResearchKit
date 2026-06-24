import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, FlatList, Image, Alert, TextInput, Modal, useState } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMyCouncil, fetchMemberships, inviteToCouncil } from '../../store/slices/councilSlice';
import Icon from 'react-native-vector-icons/Ionicons';

const STATUS_COLOR = { PENDING: '#F59E0B', ACTIVE: '#10B981', DECLINED: '#EF4444', REMOVED: '#6B7280' };

function MemberSlot({ member, index }) {
  if (!member) {
    return (
      <View style={styles.slot}>
        <View style={styles.slotEmpty}>
          <Icon name="person-add" size={24} color="#4B5563" />
        </View>
        <Text style={styles.slotLabel}>Open seat</Text>
      </View>
    );
  }
  const photo = member.user?.profile?.media?.[0]?.url;
  return (
    <View style={styles.slot}>
      <View style={styles.slotFilled}>
        {photo ? <Image source={{ uri: photo }} style={styles.slotPhoto} /> : <Icon name="person" size={28} color="#8B5CF6" />}
        <View style={[styles.statusDot, { backgroundColor: STATUS_COLOR[member.status] }]} />
      </View>
      <Text style={styles.slotLabel} numberOfLines={1}>{member.user?.profile?.firstName || 'Pending'}</Text>
      <Text style={styles.slotStatus}>{member.status.toLowerCase()}</Text>
    </View>
  );
}

export default function CouncilScreen({ navigation }) {
  const dispatch = useDispatch();
  const { myCouncil, memberships } = useSelector(s => s.council);
  const [showInvite, setShowInvite] = React.useState(false);
  const [inviteValue, setInviteValue] = React.useState('');
  const [inviting, setInviting] = React.useState(false);

  useEffect(() => {
    dispatch(fetchMyCouncil());
    dispatch(fetchMemberships());
  }, []);

  const pendingNominations = 3; // TODO: pull from state

  const handleInvite = async () => {
    if (!inviteValue.trim()) return;
    setInviting(true);
    const isEmail = inviteValue.includes('@');
    const result = await dispatch(inviteToCouncil(isEmail ? { email: inviteValue } : { phone: inviteValue }));
    setInviting(false);
    if (result.error) {
      Alert.alert('Could not invite', result.error.message);
    } else {
      setShowInvite(false);
      setInviteValue('');
      dispatch(fetchMyCouncil());
    }
  };

  const members = myCouncil?.members || [];
  const slots = [members[0], members[1], members[2]];

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Your Council</Text>
      <Text style={styles.subtitle}>Invite up to 3 trusted people to help find your match.</Text>

      {/* Council seats */}
      <View style={styles.seatRow}>
        {slots.map((m, i) => <MemberSlot key={i} member={m} index={i} />)}
      </View>

      {members.length < 3 && (
        <TouchableOpacity style={styles.inviteBtn} onPress={() => setShowInvite(true)}>
          <Icon name="person-add" size={18} color="#fff" />
          <Text style={styles.inviteBtnText}>Invite a council member</Text>
        </TouchableOpacity>
      )}

      {/* Council meeting CTA */}
      <TouchableOpacity style={styles.meetingCard} onPress={() => navigation.navigate('CouncilMeeting')}>
        <View>
          <Text style={styles.meetingTitle}>Council Meeting</Text>
          <Text style={styles.meetingSubtitle}>Your council has nominated candidates for you</Text>
        </View>
        <View style={styles.meetingBadge}>
          <Text style={styles.meetingBadgeText}>{pendingNominations}</Text>
        </View>
      </TouchableOpacity>

      {/* Councils I'm a member of */}
      {memberships.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Councils I'm part of</Text>
          <FlatList
            data={memberships}
            keyExtractor={m => m.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.membershipRow}
                onPress={() => navigation.navigate('CouncilBrowse', { councilId: item.councilId, ownerName: item.council.owner.profile?.firstName })}
              >
                <View style={styles.membershipAvatar}>
                  {item.council.owner.profile?.media?.[0]?.url ? (
                    <Image source={{ uri: item.council.owner.profile.media[0].url }} style={styles.membershipPhoto} />
                  ) : (
                    <Icon name="person" size={24} color="#8B5CF6" />
                  )}
                </View>
                <View style={styles.membershipContent}>
                  <Text style={styles.membershipName}>{item.council.owner.profile?.firstName}'s council</Text>
                  <Text style={styles.membershipSub}>Browse candidates on their behalf →</Text>
                </View>
                <Icon name="chevron-forward" size={20} color="#4B5563" />
              </TouchableOpacity>
            )}
          />
        </>
      )}

      {/* Invite modal */}
      <Modal visible={showInvite} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Invite someone</Text>
            <TouchableOpacity onPress={() => setShowInvite(false)}>
              <Text style={styles.modalClose}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.modalSub}>Enter their email or phone number. They'll need a Councl account.</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Email or phone"
            placeholderTextColor="#4B5563"
            value={inviteValue}
            onChangeText={setInviteValue}
            autoFocus
            keyboardType="email-address"
          />
          <TouchableOpacity style={styles.modalBtn} onPress={handleInvite} disabled={inviting}>
            <Text style={styles.modalBtnText}>{inviting ? 'Sending...' : 'Send Invitation'}</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F13' },
  title: { fontSize: 28, fontWeight: '700', color: '#F9FAFB', paddingHorizontal: 20, paddingTop: 8 },
  subtitle: { color: '#6B7280', paddingHorizontal: 20, marginTop: 4, marginBottom: 24 },
  seatRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, paddingHorizontal: 20 },
  slot: { alignItems: 'center', width: 90 },
  slotEmpty: {
    width: 72, height: 72, borderRadius: 36, borderWidth: 2,
    borderColor: '#374151', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center',
  },
  slotFilled: { width: 72, height: 72, borderRadius: 36, overflow: 'hidden', backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center', position: 'relative' },
  slotPhoto: { width: '100%', height: '100%' },
  statusDot: { position: 'absolute', bottom: 4, right: 4, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#0F0F13' },
  slotLabel: { color: '#E5E7EB', fontSize: 13, fontWeight: '600', marginTop: 8 },
  slotStatus: { color: '#6B7280', fontSize: 11, marginTop: 2 },
  inviteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#8B5CF6', borderRadius: 14, padding: 14,
    marginHorizontal: 20, marginTop: 20, justifyContent: 'center',
  },
  inviteBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  meetingCard: {
    margin: 20, backgroundColor: '#1F2937', borderRadius: 16, padding: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  meetingTitle: { color: '#F9FAFB', fontSize: 17, fontWeight: '700', marginBottom: 4 },
  meetingSubtitle: { color: '#6B7280', fontSize: 13 },
  meetingBadge: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#8B5CF6',
    justifyContent: 'center', alignItems: 'center',
  },
  meetingBadgeText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sectionTitle: { color: '#9CA3AF', fontSize: 13, fontWeight: '700', paddingHorizontal: 20, marginBottom: 8, letterSpacing: 1 },
  membershipRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1F2937' },
  membershipAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center', marginRight: 14, overflow: 'hidden' },
  membershipPhoto: { width: '100%', height: '100%' },
  membershipContent: { flex: 1 },
  membershipName: { color: '#F9FAFB', fontWeight: '600', fontSize: 15 },
  membershipSub: { color: '#6B7280', fontSize: 13, marginTop: 2 },
  modal: { flex: 1, backgroundColor: '#111827', padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#F9FAFB' },
  modalClose: { color: '#8B5CF6', fontWeight: '600', fontSize: 16 },
  modalSub: { color: '#6B7280', marginBottom: 20 },
  modalInput: { backgroundColor: '#1F2937', borderRadius: 12, padding: 14, fontSize: 16, color: '#F9FAFB', marginBottom: 16 },
  modalBtn: { backgroundColor: '#8B5CF6', borderRadius: 14, padding: 18, alignItems: 'center' },
  modalBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
