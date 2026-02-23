import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import api, { BASE_URL } from '@/lib/api';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenLoader } from '@/components/ui/ScreenLoader';
import { Colors, Shadows } from '@/constants/Colors';
import type { Car } from '@/lib/types';

const CATEGORIES = ['Cabrio', 'Coupe', 'SUV', 'Sedan', 'Van'];

export default function EditCarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
  const [existingImage, setExistingImage] = useState<string | null>(null);

  const { data: car, isLoading } = useQuery({
    queryKey: ['car', id],
    queryFn: async () => {
      const res = await api.get(`/api/cars/${id}`);
      return res.data as Car;
    },
  });

  useEffect(() => {
    if (car) {
      setName(car.name);
      setBrand(car.brand);
      setCategory(car.category);
      setPrice(String(car.default_price));
      setKm(String(car.default_km));
      setExtraKm(String(car.default_extra_km));
      setDeposit(String(car.default_deposit));
      setDescription(car.description || '');
      setExistingImage(car.image);
    }
  }, [car]);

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

      const res = await api.put(`/api/cars/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cars'] });
      queryClient.invalidateQueries({ queryKey: ['car', id] });
      Alert.alert('Success', 'Car updated', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: () => Alert.alert('Error', 'Failed to update car'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/api/cars/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cars'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      router.back();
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

  const handleDelete = () => {
    Alert.alert('Delete Car', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
    ]);
  };

  if (isLoading) return <ScreenLoader />;

  const displayImage = imageUri || (existingImage ? `${BASE_URL}/uploads/cars/${existingImage}` : null);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Edit Car</Text>
          <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={20} color={Colors.danger} />
          </TouchableOpacity>
        </View>

        <Card style={styles.imageCard}>
          <TouchableOpacity style={styles.imageUpload} onPress={pickImage}>
            {displayImage ? (
              <Image source={{ uri: displayImage }} style={styles.imagePreview} contentFit="cover" />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="camera-outline" size={32} color={Colors.textMuted} />
                <Text style={styles.imageText}>Tap to change image</Text>
              </View>
            )}
          </TouchableOpacity>
        </Card>

        <Card>
          <Input label="Car Name" value={name} onChangeText={setName} containerStyle={styles.field} />
          <Input label="Brand" value={brand} onChangeText={setBrand} containerStyle={styles.field} />

          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryRow}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.categoryChip, category === c && styles.categoryChipActive]}
                onPress={() => setCategory(c)}
              >
                <Text style={[styles.categoryText, category === c && styles.categoryTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.row}>
            <Input label="Price (€)" value={price} onChangeText={setPrice} keyboardType="numeric" containerStyle={styles.halfField} />
            <Input label="Included KM" value={km} onChangeText={setKm} keyboardType="numeric" containerStyle={styles.halfField} />
          </View>
          <View style={styles.row}>
            <Input label="Extra KM (€)" value={extraKm} onChangeText={setExtraKm} keyboardType="numeric" containerStyle={styles.halfField} />
            <Input label="Deposit (€)" value={deposit} onChangeText={setDeposit} keyboardType="numeric" containerStyle={styles.halfField} />
          </View>
          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            style={{ height: 80, textAlignVertical: 'top', paddingTop: 12 }}
            containerStyle={styles.field}
          />
        </Card>

        <View style={{ marginTop: 20 }}>
          <Button title="Save Changes" onPress={() => mutation.mutate()} loading={mutation.isPending} fullWidth size="lg" />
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
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.white, justifyContent: 'center', alignItems: 'center',
    ...Shadows.sm,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  deleteBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.dangerBg, justifyContent: 'center', alignItems: 'center',
  },
  imageCard: { marginBottom: 16, padding: 0, overflow: 'hidden' },
  imageUpload: { width: '100%', aspectRatio: 16 / 10 },
  imagePreview: { width: '100%', height: '100%' },
  imagePlaceholder: {
    width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#f9fafb', gap: 8,
  },
  imageText: { fontSize: 13, color: Colors.textMuted },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary, marginBottom: 8 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  categoryChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f3f4f6' },
  categoryChipActive: { backgroundColor: Colors.primary },
  categoryText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  categoryTextActive: { color: Colors.white },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1, marginBottom: 16 },
});
