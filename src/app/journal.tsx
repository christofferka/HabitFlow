import { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../auth';
import {
  fetchAllJournal,
  fetchTodayJournal,
  saveJournal,
  todayKey,
  type JournalEntry,
} from '../firestore';

export default function JournalScreen() {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | undefined>(undefined);
  const [past, setPast] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let active = true;
      (async () => {
        const [today, all] = await Promise.all([
          fetchTodayJournal(user.uid),
          fetchAllJournal(user.uid),
        ]);
        if (!active) return;
        setText(today.text);
        setImage(today.image);
        setPast(
          all
            .filter((e) => e.date !== todayKey())
            .sort((a, b) => b.date.localeCompare(a.date)),
        );
        setLoading(false);
      })();
      return () => {
        active = false;
      };
    }, [user]),
  );

  // Converts a MediaLibrary result into a "data:image/jpeg;base64,..." URL
  // so the image can be stored inside the Firestore document itself.
  function toDataUrl(base64: string | null | undefined): string | undefined {
    if (!base64) return undefined;
    return `data:image/jpeg;base64,${base64}`;
  }

  async function pickFromGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImage(toDataUrl(result.assets[0].base64));
    }
  }

  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      const msg = 'Camera permission is required to take a photo.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert(msg);
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImage(toDataUrl(result.assets[0].base64));
    }
  }

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    try {
      await saveJournal(user.uid, text, image);
      setSavedMsg('Saved!');
      setTimeout(() => setSavedMsg(null), 1500);
    } catch {
      const msg = 'Could not save. The image may be too large.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert(msg);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.info}>Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Today&apos;s note</Text>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="How did your day go?"
          multiline
          textAlignVertical="top"
        />

        {image && (
          <View style={styles.imageWrapper}>
            <Image source={{ uri: image }} style={styles.thumbnail} />
            <TouchableOpacity
              style={styles.removeImage}
              onPress={() => setImage(undefined)}
            >
              <Text style={styles.removeImageText}>Remove photo</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.photoRow}>
          <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
            <Text style={styles.photoButtonText}>📷 Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.photoButton} onPress={pickFromGallery}>
            <Text style={styles.photoButtonText}>🖼️ Gallery</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveText}>{saving ? 'Saving…' : 'Save'}</Text>
        </TouchableOpacity>
        {savedMsg && <Text style={styles.savedMsg}>{savedMsg}</Text>}

        {past.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Previous notes</Text>
            {past.map((entry) => (
              <View key={entry.date} style={styles.pastCard}>
                <Text style={styles.pastDate}>{entry.date}</Text>
                {entry.image && (
                  <Image
                    source={{ uri: entry.image }}
                    style={styles.pastThumbnail}
                  />
                )}
                <Text style={styles.pastText}>{entry.text || '(empty)'}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 24, gap: 12 },
  info: { textAlign: 'center', color: '#777777', marginTop: 32 },
  label: { fontSize: 14, color: '#555555' },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
    minHeight: 140,
  },
  imageWrapper: { alignItems: 'center', gap: 6 },
  thumbnail: {
    width: 160,
    height: 160,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  removeImage: { paddingVertical: 4 },
  removeImageText: { color: '#c62828', fontSize: 14, fontWeight: '600' },
  photoRow: { flexDirection: 'row', gap: 12 },
  photoButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  photoButtonText: { color: '#333333', fontSize: 14, fontWeight: '600' },
  saveButton: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  saveText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  savedMsg: { color: '#2e7d32', textAlign: 'center' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginTop: 20,
  },
  pastCard: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 14,
    gap: 8,
  },
  pastDate: { fontSize: 14, fontWeight: 'bold', color: '#2e7d32' },
  pastThumbnail: {
    width: 120,
    height: 120,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  pastText: { fontSize: 15, color: '#333333' },
});
