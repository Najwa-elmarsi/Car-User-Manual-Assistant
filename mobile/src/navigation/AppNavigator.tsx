import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/HomeScreen';
import { VehicleSelectionScreen } from '../screens/VehicleSelectionScreen';
import { VehicleDetailsScreen } from '../screens/VehicleDetailsScreen';
import { ChatAssistantScreen } from '../screens/ChatAssistantScreen';
import { ConversationHistoryScreen } from '../screens/ConversationHistoryScreen';
import { ManualLibraryScreen } from '../screens/ManualLibraryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { TopNavBar } from '../components/TopNavBar';
import { Colors, Layout } from '../theme/colors';

const Tab = createBottomTabNavigator();
const VehiclesStack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();

const VehiclesStackNavigator: React.FC = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= Layout.desktopBreakpoint;

  return (
    <VehiclesStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: Colors.primary,
        headerTitleStyle: { fontWeight: '700', fontSize: 16 },
        headerShadowVisible: false,
      }}
    >
      <VehiclesStack.Screen
        name="VehicleSelection"
        component={VehicleSelectionScreen}
        options={{ title: 'My Vehicle', headerShown: !isDesktop }}
      />
      <VehiclesStack.Screen
        name="VehicleDetails"
        component={VehicleDetailsScreen}
        options={{ title: 'Vehicle Details' }}
      />
    </VehiclesStack.Navigator>
  );
};

const ChatStackNavigator: React.FC = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= Layout.desktopBreakpoint;

  return (
    <ChatStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: Colors.primary,
        headerTitleStyle: { fontWeight: '700', fontSize: 16 },
        headerShadowVisible: false,
      }}
    >
      <ChatStack.Screen
        name="ChatHome"
        component={ChatAssistantScreen}
        options={{ title: 'Ask Assistant', headerShown: !isDesktop }}
      />
      <ChatStack.Screen
        name="ConversationHistory"
        component={ConversationHistoryScreen}
        options={{ title: 'Conversation History' }}
      />
    </ChatStack.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= Layout.desktopBreakpoint;
  const navRef = useNavigationContainerRef<any>();
  const [activeTab, setActiveTab] = useState<string>('HomeTab');

  const syncActiveTab = () => {
    const rootState = navRef.getRootState();
    const current = rootState?.routes?.[rootState.index]?.name;
    if (current) {
      setActiveTab(current);
    }
  };

  return (
    <View style={styles.root}>
      {isDesktop && (
        <TopNavBar
          activeRoute={activeTab}
          onNavigate={(routeName) => {
            setActiveTab(routeName);
            if (navRef.isReady()) {
              navRef.navigate(routeName as never);
            }
          }}
        />
      )}

      <View style={styles.navContainer}>
        <NavigationContainer
          ref={navRef}
          onReady={syncActiveTab}
          onStateChange={syncActiveTab}
        >
          <Tab.Navigator
            screenOptions={({ route }) => ({
              headerShown: !isDesktop,
              tabBarStyle: isDesktop
                ? { display: 'none' }
                : {
                    backgroundColor: Colors.surface,
                    borderTopColor: Colors.border,
                    borderTopWidth: 1,
                    height: 62,
                    paddingBottom: 8,
                    paddingTop: 6,
                  },
              tabBarActiveTintColor: Colors.accent,
              tabBarInactiveTintColor: Colors.textMuted,
              tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
              headerStyle: { backgroundColor: Colors.surface },
              headerTintColor: Colors.primary,
              headerTitleStyle: { fontWeight: '800', fontSize: 16 },
              headerShadowVisible: false,
              tabBarIcon: ({ color, size }) => {
                const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
                  HomeTab: 'home-outline',
                  VehiclesTab: 'car-sport-outline',
                  ChatTab: 'chatbubble-ellipses-outline',
                  ManualsTab: 'library-outline',
                  AboutTab: 'information-circle-outline',
                };
                return (
                  <Ionicons
                    name={icons[route.name] || 'ellipse'}
                    size={size - 2}
                    color={color}
                  />
                );
              },
            })}
          >
            <Tab.Screen
              name="HomeTab"
              component={HomeScreen}
              options={{ title: 'Home', headerTitle: 'Car Manual Assistant' }}
            />
            <Tab.Screen
              name="VehiclesTab"
              component={VehiclesStackNavigator}
              options={{ title: 'My Vehicle', headerShown: false }}
            />
            <Tab.Screen
              name="ChatTab"
              component={ChatStackNavigator}
              options={{ title: 'Ask Assistant', headerShown: false }}
            />
            <Tab.Screen
              name="ManualsTab"
              component={ManualLibraryScreen}
              options={{ title: 'Library', headerTitle: 'Manual Library' }}
            />
            <Tab.Screen
              name="AboutTab"
              component={SettingsScreen}
              options={{ title: 'About', headerTitle: 'About & Settings' }}
            />
          </Tab.Navigator>
        </NavigationContainer>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  navContainer: {
    flex: 1,
  },
});
