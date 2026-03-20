import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import LogoImage from '../assets/images/unnamed.jpg';

export default function SplashScreen() {
  return (
    <LinearGradient
      colors={['#00A8E8', '#0077CC']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <Animatable.Image
        source={LogoImage}
        animation="bounceIn"
        duration={1500}
        useNativeDriver
        style={styles.logo}
        resizeMode="contain"
      />

      <Animatable.Text
        animation="fadeInUp"
        delay={300}
        duration={900}
        style={styles.brand}
      >
        BikriBox
      </Animatable.Text>

      <Animatable.Text
        animation="fadeIn"
        delay={900}
        duration={900}
        style={styles.tagline}
      >
        Smart Inventory. Fast Sales.
      </Animatable.Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    width: 130,
    height: 130,
    marginBottom: 16,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  tagline: {
    marginTop: 8,
    color: '#EAF7FF',
    fontSize: 14,
    fontWeight: '600',
  },
});
