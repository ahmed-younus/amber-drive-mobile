import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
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
import { ScreenLoader } from '@/components/ui/ScreenLoader';
import { Colors, Shadows } from '@/constants/Colors';
import type { Car } from '@/lib/types';

export default function CarsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['cars', tab],
    queryFn: async () => {
      const res = await api.get(`/api/cars?status=${tab}`);
      return res.data as { cars: Car[]; brands: string[] };
    },
  });

  const bulkMutation = useMutation({
    mutationFn: async ({ action }: { action: string }) => {
      await api.post('/api/cars/bulk', { ids: selectedIds, action });
    },
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['cars'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });

  const cars = data?.cars || [];

  const filteredCars = useMemo(() => {
    if (!search) return cars;
    const q = search.toLowerCase();
    return cars.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.brand.toLowerCase().includes(q)
    );
  }, [cars, search]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBulkAction = (action: string) => {
    const label = action === 'delete' ? 'delete' : action === 'archive' ? 'archive' : 'restore';
    Alert.alert(
      `${label.charAt(0).toUpperCase() + label.slice(1)} ${selectedIds.length} car(s)?`,
      'This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: label.charAt(0).toUpperCase() + label.slice(1),
          style: action === 'delete' ? 'destructive' : 'default',
          onPress: () => bulkMutation.mutate({ action }),
        },
      ]
    );
  };

  if (isLoading) return <ScreenLoader />;

  const renderCar = ({ item: car }: { item: Car }) => {
    const isSelected = selectedIds.includes(car.id);
    return (
      <TouchableOpacity
        style={[styles.carCard, isSelected && styles.carCardSelected]}
        onPress={() => {
          if (selectedIds.length > 0) {
            toggleSelect(car.id);
          } else {
            router.push(`/cars/${car.id}` as any);
          }
        }}
        onLongPress={() => toggleSelect(car.id)}
        activeOpacity={0.7}
      >
        <View style={styles.carImageWrap}>
          {car.image ? (
            <Image
              source={{ uri: `${BASE_URL}/uploads/cars/${car.image}` }}
              style={styles.carImage}
              contentFit="cover"
            />
          ) : (
            <View style={styles.carImagePlaceholder}>
              <Ionicons name="car" size={28} color={Colors.textMuted} />
            </View>
          )}
          <Badge
            text={car.category}
            bgColor="rgba(255,255,255,0.9)"
            color={Colors.text}
            style={styles.categoryBadge}
          />
          {isSelected && (
            <View style={styles.checkmark}>
              <Ionicons name="checkmark" size={16} color={Colors.white} />
            </View>
          )}
        </View>
        <View style={styles.carInfo}>
          <Text style={styles.carName} numberOfLines={1}>{car.name}</Text>
          <Text style={styles.carBrand}>{car.brand}</Text>
          <Text style={styles.carPrice}>€ {car.default_price.toLocaleString()}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Cars</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/cars/add' as any)}
        >
          <Ionicons name="add" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['active', 'archived'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => { setTab(t); setSelectedIds([]); }}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search cars..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Bulk Actions */}
      {selectedIds.length > 0 && (
        <View style={styles.bulkBar}>
          <Text style={styles.bulkText}>{selectedIds.length} selected</Text>
          <View style={styles.bulkActions}>
            {tab === 'active' ? (
              <Button title="Archive" size="sm" variant="secondary" onPress={() => handleBulkAction('archive')} />
            ) : (
              <Button title="Restore" size="sm" variant="secondary" onPress={() => handleBulkAction('restore')} />
            )}
            <Button title="Delete" size="sm" variant="danger" onPress={() => handleBulkAction('delete')} />
          </View>
        </View>
      )}

      {/* Car Grid */}
      <FlatList
        data={filteredCars}
        renderItem={renderCar}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} />
        }
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <Ionicons name="car-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No cars found</Text>
          </Card>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.amber,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 20,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: Colors.white,
    ...Shadows.sm,
  },
  tabText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.text },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    ...Shadows.sm,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: 44, fontSize: 15, color: Colors.text },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    backgroundColor: '#1a1a2e',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  bulkText: { color: Colors.white, fontWeight: '600', fontSize: 14 },
  bulkActions: { flexDirection: 'row', gap: 8 },
  grid: { paddingHorizontal: 14, paddingBottom: 20 },
  gridRow: { gap: 10, paddingHorizontal: 6 },
  carCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 10,
    ...Shadows.sm,
  },
  carCardSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  carImageWrap: { width: '100%', aspectRatio: 16 / 10, backgroundColor: '#f5f5f5' },
  carImage: { width: '100%', height: '100%' },
  carImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryBadge: { position: 'absolute', top: 8, left: 8 },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  carInfo: { padding: 12 },
  carName: { fontSize: 14, fontWeight: '600', color: Colors.text },
  carBrand: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  carPrice: { fontSize: 14, fontWeight: '700', color: Colors.primary, marginTop: 4 },
  emptyCard: { alignItems: 'center', paddingVertical: 40, gap: 8, marginHorizontal: 6 },
  emptyText: { fontSize: 14, color: Colors.textMuted },
});
