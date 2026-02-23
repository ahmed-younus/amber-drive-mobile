import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import api from '@/lib/api';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Colors, Shadows } from '@/constants/Colors';

const CATEGORIES = ['Cabrio', 'Coupe', 'SUV', 'Sedan', 'Van'];

export default function AddCarScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('SUV');
  const [price, setPrice] = useState('');
  const [km, setKm] = useState('');
  const [extraKm, setExtraKm] = useState('');
  const [deposit, setDeposit] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('brand', brand);
      formData.append('category', category);
      formData.append('default_price', price);
      formData.append('default_km', km);
      formData.append('default_extra_km', extraKm);
      formData.append('default_deposit', deposit);
      formData.append('description', description);

      if (imageUri) {
        const filename = imageUri.split('/').pop() || 'photo.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const ext = match ? match[1] : 'jpg';
        formData.append('image', {
          uri: imageUri,
          name: filename,
          type: `image/${ext}`,
        } as any);
      }

      const res = await api.post('/api/cars', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cars'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      Alert.alert('Success', 'Car added successfully', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: () => {
      Alert.alert('Error', 'Failed to add car');
    },
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
      aspect: [16, 10],
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleSubmit = () => {
    if (!name || !brand || !price) {
      Alert.alert('Error', 'Name, brand, and price are required');
      return;
    }
    mutation.mutate();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Add Car</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Image Upload */}
        <Card style={styles.imageCard}>
          <TouchableOpacity style={styles.imageUpload} onPress={pickImage}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.imagePreview} contentFit="cover" />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="camera-outline" size={32} color={Colors.textMuted} />
                <Text style={styles.imageText}>Tap to select image</Text>
              </View>
            )}
          </TouchableOpacity>
        </Card>

        {/* Form */}
        <Card>
          <Input label="Car Name" value={name} onChangeText={setName} placeholder="e.g. Rolls-Royce Ghost" containerStyle={styles.field} />
          <Input label="Brand" value={brand} onChangeText={setBrand} placeholder="e.g. Rolls-Royce" containerStyle={styles.field} />

          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryRow}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.categoryChip, category === c && styles.categoryChipActive]}
                onPress={() => setCategory(c)}
              >
                <Text style={[styles.categoryText, category === c && styles.categoryTextActive]}>
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.row}>
            <Input label="Price (€)" value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="1500" containerStyle={styles.halfField} />
            <Input label="Included KM" value={km} onChangeText={setKm} keyboardType="numeric" placeholder="300" containerStyle={styles.halfField} />
          </View>

          <View style={styles.row}>
            <Input label="Extra KM (€)" value={extraKm} onChangeText={setExtraKm} keyboardType="numeric" placeholder="3.50" containerStyle={styles.halfField} />
            <Input label="Deposit (€)" value={deposit} onChangeText={setDeposit} keyboardType="numeric" placeholder="5000" containerStyle={styles.halfField} />
          </View>

          <Input
            label="Description (Optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="Additional details..."
            multiline
            numberOfLines={3}
            style={{ height: 80, textAlignVertical: 'top', paddingTop: 12 }}
            containerStyle={styles.field}
          />
        </Card>

        <View style={{ marginTop: 20 }}>
          <Button
            title="Add Car"
            onPress={handleSubmit}
            loading={mutation.isPending}
            fullWidth
            size="lg"
            icon={<Ionicons name="checkmark" size={18} color={Colors.white} />}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.sm,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  imageCard: { marginBottom: 16, padding: 0, overflow: 'hidden' },
  imageUpload: { width: '100%', aspectRatio: 16 / 10 },
  imagePreview: { width: '100%', height: '100%' },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    gap: 8,
  },
  imageText: { fontSize: 13, color: Colors.textMuted },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary, marginBottom: 8 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  categoryChipActive: { backgroundColor: Colors.primary },
  categoryText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  categoryTextActive: { color: Colors.white },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1, marginBottom: 16 },
});
