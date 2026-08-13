import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image, Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { unzip } from 'react-native-zip-archive';
import RNWhatsAppStickers from 'react-native-wa-stickers-animated';

export default function App() {
  const [loading, setLoading] = useState(false);
  const [packs, setPacks] = useState<any[]>([]);

  const importZipFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/zip',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;
      setLoading(true);

      const file = result.assets[0];
      // @ts-ignore
      const targetPath = `${FileSystem.documentDirectory}stickers_${Date.now()}`;
      
      await FileSystem.makeDirectoryAsync(targetPath, { intermediates: true });
      const unzippedPath = await unzip(file.uri, targetPath);

      // Read unzipped directory
      const readDir = async (path: string) => {
        const files = await FileSystem.readDirectoryAsync(path);
        let contentsJsonPath = null;
        
        for (const f of files) {
          const info = await FileSystem.getInfoAsync(`${path}/${f}`);
          if (info.isDirectory) {
             const subPath = await checkSubDirs(`${path}/${f}`);
             if (subPath) return subPath;
          } else if (f === 'contents.json') {
             return `${path}/${f}`;
          }
        }
        return null;
      };

      const checkSubDirs = async (path: string): Promise<string | null> => {
          return await readDir(path);
      };

      const contentsFile = await readDir(unzippedPath);

      if (contentsFile) {
        const contentStr = await FileSystem.readAsStringAsync(contentsFile);
        const contentJson = JSON.parse(contentStr);
        
        const folderPath = contentsFile.replace('/contents.json', '');
        
        // Prepare pack for UI
        if (contentJson.sticker_packs) {
          const newPacks = contentJson.sticker_packs.map((pack: any) => ({
            ...pack,
            folderPath,
          }));
          setPacks([...packs, ...newPacks]);
          Alert.alert('Success', `Imported ${newPacks.length} pack(s)`);
        } else {
          // If the json is directly a pack config
          const pack = { ...contentJson, folderPath };
          setPacks([...packs, pack]);
          Alert.alert('Success', 'Imported sticker pack');
        }
      } else {
        Alert.alert('Error', 'contents.json not found in the zip file.');
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', error.message || 'Failed to import zip');
    } finally {
      setLoading(false);
    }
  };

  const addPackToWhatsApp = async (pack: any) => {
    try {
      if (Platform.OS === 'web') {
        Alert.alert('Web Preview', 'WhatsApp integration is only available on Android. This is just a UI preview!');
        return;
      }

      const isAvailable = await RNWhatsAppStickers.isWhatsAppAvailable();
      if (!isAvailable) {
        Alert.alert('WhatsApp not installed', 'Please install WhatsApp first.');
        return;
      }

      // We need to inject the full path to the images if they are in cache,
      // but react-native-wa-stickers-animated expects the JS object to hold the image_file names,
      // and it reads them either via URI or locally.
      // Usually, passing the pack object directly works if it's formatted correctly.
      await RNWhatsAppStickers.addStickerPack(pack);
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', error.message || 'Failed to add pack');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sticker Maker</Text>
        <Text style={styles.subtitle}>Import .zip sticker packs</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {packs.length === 0 && !loading && (
          <Text style={styles.emptyText}>No sticker packs imported yet.</Text>
        )}
        
        {packs.map((pack, index) => (
          <View key={index} style={styles.card}>
            <View style={styles.cardInfo}>
              <Text style={styles.packName}>{pack.name}</Text>
              <Text style={styles.packPublisher}>by {pack.publisher}</Text>
              <Text style={styles.packCount}>
                {pack.stickers?.length || 0} stickers
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => addPackToWhatsApp(pack)}
            >
              <Text style={styles.addButtonText}>Add to WA</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.importButton, loading && styles.importButtonDisabled]}
          onPress={importZipFile}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.importButtonText}>Import ZIP File</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    marginTop: 5,
  },
  list: {
    padding: 20,
    flexGrow: 1,
  },
  emptyText: {
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
  },
  card: {
    backgroundColor: '#222',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#333',
  },
  cardInfo: {
    flex: 1,
  },
  packName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  packPublisher: {
    color: '#aaa',
    fontSize: 14,
    marginTop: 2,
  },
  packCount: {
    color: '#888',
    fontSize: 12,
    marginTop: 6,
  },
  addButton: {
    backgroundColor: '#25D366',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  footer: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: '#1a1a1a',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  importButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importButtonDisabled: {
    backgroundColor: '#005bb5',
  },
  importButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
