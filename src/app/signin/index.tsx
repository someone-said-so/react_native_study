import { StyleSheet, Text, View } from 'react-native';

export default function Index() {

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Sign in screen</Text>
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
