import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import Purchases from 'react-native-purchases';
import { REVENUECAT_IOS_KEY } from './config/branding';
import { useEffect } from 'react';


export default function App() {
  useEffect(() => {
    try {
      Purchases.configure({ apiKey: REVENUECAT_IOS_KEY });
    } catch (e) {
      console.log('RevenueCat not available in Expo Go yet', e);
    }
  }, []);

  return (
    <View style={styles.container}>
      <Text>Open up App.tsx to start working on your app!</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
