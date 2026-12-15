import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/HomeScreen';
import { VehicleSelectionScreen } from '../screens/VehicleSelectionScreen';
import { VehicleDetailsScreen } from '../screens/VehicleDetailsScreen';
import { ChatAssistantScreen } from '../screens/ChatAssistantScreen';
import { ConversationHistoryScreen } from '../screens/ConversationHistoryScreen';
import { ManualLibraryScreen } from '../screens/ManualLibraryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { Colors } from '../theme/colors';
import { triggerSelectionHaptic } from '../utils/haptics';

const Tab = createBottomTabNavigator();
const VehiclesStack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();

const sharedHeaderOptions = {
  headerStyle: { backgroundColor: Colors.surface },
  headerTintColor: Colors.primary,
  headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal' as const,
  contentStyle: { backgroundColor: Colors.background },
};

const BrandHeaderTitle: React.FC = () => (
  <View style={styles.brandRow}>
    <View style={styles.brandMark}>
      <Ionicons name="car-sport" size={16} color="#FFFFFF" />
    </View>
    <View>
      <Text style={styles.brandTitle}>Car Manual Assistant</Text>
      <Text style={styles.brandSubtitle}>OFFICIAL OEM RAG</Text>
    </View>
  </View>
);

const VehiclesStackNavigator: React.FC = () => (
  <VehiclesStack.Navigator screenOptions={sharedHeaderOptions}>
    <VehiclesStack.Screen
      name="VehicleSelection"
      component={VehicleSelectionScreen}
      options={{ title: 'My Vehicle' }}
    />
    <VehiclesStack.Screen
      name="VehicleDetails"
      component={VehicleDetailsScreen}
      options={{ title: 'Vehicle Details' }}
    />
  </VehiclesStack.Navigator>
);

const ChatStackNavigator: React.FC = () => (
  <ChatStack.Navigator screenOptions={sharedHeaderOptions}>
    <ChatStack.Screen
      name="ChatHome"
      component={ChatAssistantScreen}
      options={{ title: 'Ask Assistant' }}
    />
    <ChatStack.Screen
      name="ConversationHistory"
      component={ConversationHistoryScreen}
      options={{ title: 'Conversation History' }}
    />
  </ChatStack.Navigator>
);

const TAB_ICONS: Record<
  string,
  { focused: keyof typeof Ionicons.glyphMap; unfocused: keyof typeof Ionicons.glyphMap }
> = {
  HomeTab: { focused: 'home', unfocused: 'home-outline' },
  VehiclesTab: { focused: 'car-sport', unfocused: 'car-sport-outline' },
  ChatTab: { focused: 'chatbubble-ellipses', unfocused: 'chatbubble-ellipses-outline' },
  ManualsTab: { focused: 'library', unfocused: 'library-outline' },
  AboutTab: { focused: 'settings', unfocused: 'settings-outline' },
};

export const AppNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 6);

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: {
            backgroundColor: Colors.surface,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: Colors.border,
          },
          headerTintColor: Colors.primary,
          headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          headerShadowVisible: false,
          tabBarHideOnKeyboard: Platform.OS === 'android',
          tabBarActiveTintColor: Colors.accent,
          tabBarInactiveTintColor: Colors.textMuted,
          tabBarStyle: {
            backgroundColor: Colors.surface,
            borderTopColor: Colors.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            height: 58 + bottomInset,
            paddingBottom: bottomInset,
            paddingTop: 6,
            elevation: 8,
            shadowColor: '#111827',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.06,
            shadowRadius: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            marginTop: 1,
          },
          tabBarIcon: ({ focused, color, size }) => {
            const pair = TAB_ICONS[route.name];
            const iconName = pair ? (focused ? pair.focused : pair.unfocused) : 'ellipse';
            return <Ionicons name={iconName} size={size - 1} color={color} />;
          },
        })}
        screenListeners={{
          tabPress: () => {
            triggerSelectionHaptic();
          },
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeScreen}
          options={{
            title: 'Home',
            headerTitle: () => <BrandHeaderTitle />,
            headerTitleAlign: 'left',
          }}
        />
        <Tab.Screen
          name="VehiclesTab"
          component={VehiclesStackNavigator}
          options={{ title: 'Vehicles', headerShown: false }}
        />
        <Tab.Screen
          name="ChatTab"
          component={ChatStackNavigator}
          options={{ title: 'Assistant', headerShown: false }}
        />
        <Tab.Screen
          name="ManualsTab"
          component={ManualLibraryScreen}
          options={{ title: 'Manuals', headerTitle: 'Manual Library' }}
        />
        <Tab.Screen
          name="AboutTab"
          component={SettingsScreen}
          options={{ title: 'Settings', headerTitle: 'Settings & About' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 0.9,
  },
});
