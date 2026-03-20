import React, { useEffect, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import StockScreen from './screens/StockScreen';
import SalesScreen from './screens/SalesScreen';
import MarketListScreen from './screens/MarketListScreen';
import ProfileScreen from './screens/ProfileScreen';
import SplashScreen from './screens/SplashScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setShowSplash(false);
    }, 2400);

    return () => clearTimeout(timerId);
  }, []);

  if (showSplash) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: '#00A8E8',
          tabBarInactiveTintColor: '#8AA2B6',
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '700',
            marginBottom: 6,
          },
          tabBarStyle: {
            position: 'absolute',
            bottom: 20,
            left: 20,
            right: 20,
            borderRadius: 25,
            height: 70,
            backgroundColor: '#FFFFFF',
            borderTopWidth: 0,
            elevation: 10,
            shadowColor: '#00A8E8',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
          },
          tabBarIcon: ({ color, size, focused }) => {
            const iconNameByRoute = {
              Stock: focused ? 'package-variant-closed' : 'package-variant',
              Sales: focused ? 'chart-line' : 'chart-line-variant',
              MarketList: focused ? 'clipboard-list' : 'clipboard-list-outline',
              Profile: focused ? 'account-circle' : 'account-circle-outline',
            };

            return (
              <MaterialCommunityIcons
                name={iconNameByRoute[route.name] || 'circle-outline'}
                size={size}
                color={color}
              />
            );
          },
        })}
      >
        <Tab.Screen
          name="Stock"
          component={StockScreen}
          options={{ title: 'Stock' }}
        />
        <Tab.Screen
          name="Sales"
          component={SalesScreen}
          options={{ title: 'Sales' }}
        />
        <Tab.Screen
          name="MarketList"
          component={MarketListScreen}
          options={{ title: 'Market List' }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: 'Profile' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
