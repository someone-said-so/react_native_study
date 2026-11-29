import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function Index() {
  const [count, setCount] = useState(0);

  const handlePress = () => {
    const nextCount = count + 1; // ここにブレークポイントを置く
    console.log('pressed', nextCount);
    setCount(nextCount);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Home screen</Text>
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
        <Text style={styles.text}>押した回数: {count}</Text>
      </Pressable>
      <Link href="/second" style={styles.button} push asChild>
        <Text style={styles.text}>Go to Second screen</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#25292e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#fff',
  },
  button: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#208AEF',
  },
  buttonPressed: {
    opacity: 0.7,
  },
});
