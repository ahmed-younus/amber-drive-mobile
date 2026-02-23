import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import api, { BASE_URL } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScreenLoader } from '@/components/ui/ScreenLoader';
import { Colors, Shadows } from '@/constants/Colors';
import type { Car } from '@/lib/types';

export default function CreateQuoteScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [destination, setDestination] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['cars', 'active'],
    queryFn: async () => {
      const res = await api.get('/api/cars?status=active');
      return res.data as { cars: Car[]; brands: string[] };
    },
  });

  const cars = data?.cars || [];

  const filteredCars = useMemo(() => {
    if (!search) return cars;
    const q = search.toLowerCase();
    return cars.filter(
      (c) => c.name.toLowerCase().includes(q) || c.brand.toLowerCase().includes(q)
    );
  }, [cars, search]);

  const toggleCar = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const selectedCars = cars.filter((c) => selectedIds.includes(c.id));
  const totalPrice = selectedCars.reduce((sum, c) => sum + c.default_price, 0);

  const handleAISearch = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const res = await api.post('/api/ai-search', { prompt: aiPrompt });
      if (res.data.car_ids?.length) {
        setSelectedIds(res.data.car_ids);
        Alert.alert('AI Search', `Selected ${res.data.car_ids.length} car(s)`);
      } else {
        Alert.alert('AI Search', 'No matching cars found');
      }
    } catch {
      Alert.alert('Error', 'AI search failed');
    }
    setAiLoading(false);
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/api/quotes', {
        client_name: clientName,
        client_email: clientEmail,
        destination,
        quote_date: new Date().toISOString().slice(0, 10),
        selected_cars: selectedIds,
      });
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      Alert.alert('Success', 'Quote created!', [
        { text: 'OK', onPress: () => router.replace(`/quotes/${data.quote.id}` as any) },
      ]);
    },
    onError: () => Alert.alert('Error', 'Failed to create quote'),
  });

  const handleCreate = () => {
    if (selectedIds.length === 0) {
      Alert.alert('Error', 'Select at least one car');
      return;
    }
    createMutation.mutate();
  };

  if (isLoading) return <ScreenLoader />;

  const renderCar = ({ item: car }: { item: Car }) => {
    const isSelected = selectedIds.includes(car.id);
    return (
      <TouchableOpacity
        style={[styles.carCard, isSelected && styles.carCardSelected]}
        onPress={() => toggleCar(car.id)}
        activeOpacity={0.7}
      >
        <View style={styles.carImageWrap}>
          {car.image ? (
            <Image source={{ uri: `${BASE_URL}/uploads/cars/${car.image}` }} style={styles.carImage} contentFit="cover" />
          ) : (
            <View style={styles.carPlaceholder}>
              <Ionicons name="car" size={24} color={Colors.textMuted} />
            </View>
          )}
          {isSelected && (
            <View style={styles.checkmark}>
              <Ionicons name="checkmark" size={14} color={Colors.white} />
            </View>
          )}
          <Badge text={car.category} bgColor="rgba(255,255,255,0.9)" color={Colors.text} style={styles.catBadge} />
        </View>
        <View style={styles.carInfo}>
          <Text style={styles.carName} numberOfLines={1}>{car.name}</Text>
          <Text style={styles.carPrice}>€ {car.default_price.toLocaleString()}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Create Quote</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={filteredCars}
        renderItem={renderCar}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* AI Search */}
            <Card variant="dark" style={styles.aiCard}>
              <View style={styles.aiHeader}>
                <Ionicons name="sparkles" size={18} color={Colors.primary} />
                <Text style={styles.aiTitle}>AI Car Search</Text>
              </View>
              <View style={styles.aiRow}>
                <TextInput
                  style={styles.aiInput}
                  placeholder="e.g. 2 luxury SUVs for Monaco"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={aiPrompt}
                  onChangeText={setAiPrompt}
                />
                <Button
                  title=""
                  onPress={handleAISearch}
                  loading={aiLoading}
                  size="sm"
                  icon={<Ionicons name="sparkles" size={16} color={Colors.white} />}
                />
              </View>
            </Card>

            {/* Client Info */}
            <Card style={styles.clientCard}>
              <Text style={styles.sectionTitle}>Client Info (Optional)</Text>
              <Input label="Name" value={clientName} onChangeText={setClientName} placeholder="John Doe" containerStyle={styles.field} />
              <Input label="Email" value={clientEmail} onChangeText={setClientEmail} placeholder="john@email.com" keyboardType="email-address" containerStyle={styles.field} />
              <Input label="Destination" value={destination} onChangeText={setDestination} placeholder="Monaco, France" />
            </Card>

            {/* Search */}
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search cars..."
                placeholderTextColor={Colors.textMuted}
                value={search}
                onChangeText={setSearch}
              />
            </View>
          </>
        }
      />

      {/* Bottom Bar */}
      {selectedIds.length > 0 && (
        <View style={styles.bottomBar}>
          <View style={styles.bottomLeft}>
            <Badge text={`${selectedIds.length} car(s)`} bgColor={Colors.primary} color={Colors.white} size="md" />
            <Text style={styles.totalPrice}>€ {totalPrice.toLocaleString()}</Text>
          </View>
          <Button
            title="Create Quote"
            onPress={handleCreate}
            loading={createMutation.isPending}
            size="md"
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.white, justifyContent: 'center', alignItems: 'center',
    ...Shadows.sm,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  listContent: { paddingHorizontal: 14, paddingBottom: 100 },
  gridRow: { gap: 10, paddingHorizontal: 6 },
  aiCard: { marginHorizontal: 6, marginBottom: 12, padding: 16 },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  aiTitle: { fontSize: 15, fontWeight: '600', color: Colors.white },
  aiRow: { flexDirection: 'row', gap: 8 },
  aiInput: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 10,
    paddingHorizontal: 14, height: 42, color: Colors.white, fontSize: 14,
  },
  clientCard: { marginHorizontal: 6, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, marginBottom: 12 },
  field: { marginBottom: 12 },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 6,
    backgroundColor: Colors.white, borderRadius: 12, paddingHorizontal: 14, marginBottom: 12,
    ...Shadows.sm,
  },
  searchInput: { flex: 1, height: 44, fontSize: 15, color: Colors.text },
  carCard: {
    flex: 1, backgroundColor: Colors.white, borderRadius: 14, overflow: 'hidden',
    marginBottom: 10, ...Shadows.sm,
  },
  carCardSelected: { borderWidth: 2, borderColor: Colors.primary },
  carImageWrap: { width: '100%', aspectRatio: 16 / 10, backgroundColor: '#f5f5f5' },
  carImage: { width: '100%', height: '100%' },
  carPlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  checkmark: {
    position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  catBadge: { position: 'absolute', top: 6, left: 6 },
  carInfo: { padding: 10 },
  carName: { fontSize: 13, fontWeight: '600', color: Colors.text },
  carPrice: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginTop: 2 },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#1a1a2e', paddingHorizontal: 20, paddingVertical: 16,
    paddingBottom: 32, borderTopLeftRadius: 20, borderTopRightRadius: 20,
  },
  bottomLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  totalPrice: { fontSize: 18, fontWeight: '800', color: Colors.primary },
});
