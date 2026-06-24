import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/Ionicons';

import { restoreSession } from '../store/slices/authSlice';
import { loadMyProfile } from '../store/slices/profileSlice';

// Auth screens
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import PhoneAuthScreen from '../screens/auth/PhoneAuthScreen';
import EmailAuthScreen from '../screens/auth/EmailAuthScreen';

// Profile setup screens
import BasicInfoScreen from '../screens/profile/BasicInfoScreen';
import PhotosScreen from '../screens/profile/PhotosScreen';
import PromptsScreen from '../screens/profile/PromptsScreen';
import QuestionnaireScreen from '../screens/profile/QuestionnaireScreen';
import PreferencesScreen from '../screens/profile/PreferencesScreen';
import ProfileCompleteScreen from '../screens/profile/ProfileCompleteScreen';

// Main app screens
import DiscoveryScreen from '../screens/discovery/DiscoveryScreen';
import MatchesScreen from '../screens/chat/MatchesScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import CouncilScreen from '../screens/council/CouncilScreen';
import CouncilMeetingScreen from '../screens/council/CouncilMeetingScreen';
import CouncilBrowseScreen from '../screens/council/CouncilBrowseScreen';
import ProfileScreen from '../screens/settings/ProfileScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import ViewProfileScreen from '../screens/discovery/ViewProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#8B5CF6',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: { backgroundColor: '#111827', borderTopColor: '#1F2937' },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Discover: 'flame',
            Matches: 'chatbubble-ellipses',
            Council: 'people',
            Profile: 'person-circle',
          };
          return <Icon name={icons[route.name] || 'circle'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Discover" component={DiscoveryScreen} />
      <Tab.Screen name="Matches" component={MatchesScreen} />
      <Tab.Screen name="Council" component={CouncilScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const dispatch = useDispatch();
  const { isAuthenticated, isProfileComplete, sessionRestored } = useSelector(s => s.auth);

  useEffect(() => {
    dispatch(restoreSession());
  }, []);

  useEffect(() => {
    if (isAuthenticated) dispatch(loadMyProfile());
  }, [isAuthenticated]);

  if (!sessionRestored) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="PhoneAuth" component={PhoneAuthScreen} />
            <Stack.Screen name="EmailAuth" component={EmailAuthScreen} />
          </>
        ) : !isProfileComplete ? (
          <>
            <Stack.Screen name="BasicInfo" component={BasicInfoScreen} />
            <Stack.Screen name="Photos" component={PhotosScreen} />
            <Stack.Screen name="Prompts" component={PromptsScreen} />
            <Stack.Screen name="Questionnaire" component={QuestionnaireScreen} />
            <Stack.Screen name="Preferences" component={PreferencesScreen} />
            <Stack.Screen name="ProfileComplete" component={ProfileCompleteScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="Chat" component={ChatScreen} />
            <Stack.Screen name="ViewProfile" component={ViewProfileScreen} />
            <Stack.Screen name="CouncilMeeting" component={CouncilMeetingScreen} />
            <Stack.Screen name="CouncilBrowse" component={CouncilBrowseScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
