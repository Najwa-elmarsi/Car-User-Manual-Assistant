import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/HomeScreen';
import { VehicleSelectionScreen } from '../screens/VehicleSelectionScreen';
import { VehicleDetailsScreen } from '../screens/VehicleDetailsScreen';
import { ChatAssistantScreen } from '../screens/ChatAssistantScreen';
import { ConversationHistoryScreen } from '../screens/ConversationHistoryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { Colors } from '../theme/colors';

const Tab = createBottomTabNavigator();
const VehiclesStack = createNativeStackNavigator();

const VehiclesStackNavigator: React.FC = () => (
  <VehiclesStack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: Colors.surface },
      headerTintColor: Colors.primary,
      headerTitleStyle: { fontWeight: '700' },
    }}
  >
    <VehiclesStack.Screen
      name="VehicleSelection"
      component={VehicleSelectionScreen}
      options={{ title: 'Official Vehicle Catalog' }}
    />
    <VehiclesStack.Screen
      name="VehicleDetails"
      component={VehicleDetailsScreen}
      options={{ title: 'Vehicle & Official Manuals' }}
    />
  </VehiclesStack.Navigator>
);

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.textMuted,
          headerStyle: { backgroundColor: Colors.surface },
          headerTintColor: Colors.primary,
          headerTitleStyle: { fontWeight: '700' },
          tabBarIcon: ({ color, size }) => {
            const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
              HomeTab: 'home-outline',
              VehiclesTab: 'car-sport-outline',
              ChatTab: 'chatbubble-ellipses-outline',
              HistoryTab: 'time-outline',
              SettingsTab: 'settings-outline',
            };
            return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'Home' }} />
        <Tab.Screen
          name="VehiclesTab"
          component={VehiclesStackNavigator}
          options={{ title: 'Vehicles', headerShown: false }}
        />
        <Tab.Screen
          name="ChatTab"
          component={ChatAssistantScreen}
          options={{ title: 'Assistant' }}
        />
        <Tab.Screen
          name="HistoryTab"
          component={ConversationHistoryScreen}
          options={{ title: 'History' }}
        />
        <Tab.Screen
          name="SettingsTab"
          component={SettingsScreen}
          options={{ title: 'Settings' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};
