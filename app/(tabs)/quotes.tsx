import React, { useState } from 'react';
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
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ScreenLoader } from '@/components/ui/ScreenLoader';
import { Colors, Shadows } from '@/constants/Colors';
import type { QuoteListItem } from '@/lib/types';

export default function QuotesScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['quotes', search],
    queryFn: async () => {
      const params = new URLSearchParams({ search });
      const res = await api.get(`/api/quotes?${params}`);
      return res.data as { quotes: QuoteListItem[] };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.post('/api/quotes/bulk-delete', { ids: selectedIds });
    },
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });

  const quotes = data?.quotes || [];

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      `Delete ${selectedIds.length} quote(s)?`,
      'This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate(),
        },
      ]
    );
  };

  if (isLoading) return <ScreenLoader />;

  const renderQuote = ({ item: q }: { item: QuoteListItem }) => {
    const isSelected = selectedIds.includes(q.id);
    return (
      <TouchableOpacity
        style={[styles.quoteCard, isSelected && styles.quoteCardSelected]}
        onPress={() => {
          if (selectedIds.length > 0) {
            toggleSelect(q.id);
          } else {
            router.push(`/quotes/${q.id}` as any);
          }
        }}
        onLongPress={() => toggleSelect(q.id)}
        activeOpacity={0.6}
      >
        <View style={styles.quoteIcon}>
          <Ionicons name="document-text" size={18} color={Colors.primary} />
        </View>
        <View style={styles.quoteInfo}>
          <View style={styles.quoteTop}>
            <Text style={styles.quoteName} numberOfLines={1}>
              {q.clientName || 'No Name'}
            </Text>
            <Badge text={q.status} status={q.status} />
          </View>
          <Text style={styles.quoteMeta}>
            {q.quoteNumber} · {q.quoteCars?.length || 0} car(s)
            {q.destination ? ` · ${q.destination}` : ''}
          </Text>
          <View style={styles.quoteBottom}>
            <Text style={styles.quoteDate}>
              {new Date(q.createdAt).toLocaleDateString()}
            </Text>
            {q.totalAmount && (
              <Text style={styles.quoteAmount}>
                € {Number(q.totalAmount).toLocaleString()}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Quotes</Text>
          <Text style={styles.subtitle}>{quotes.length} quote(s)</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/quotes/create' as any)}
        >
          <Ionicons name="add" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by client, quote number..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Bulk Actions */}
      {selectedIds.length > 0 && (
        <View style={styles.bulkBar}>
          <Text style={styles.bulkText}>{selectedIds.length} selected</Text>
          <Button title="Delete" size="sm" variant="danger" onPress={handleDelete} />
        </View>
      )}

      {/* List */}
      <FlatList
        data={quotes}
        renderItem={renderQuote}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} />
        }
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No quotes found</Text>
            <Text style={styles.emptySubtext}>Create your first quote</Text>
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
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.amber,
  },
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
  list: { paddingHorizontal: 20, paddingBottom: 20 },
  quoteCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    gap: 12,
    ...Shadows.sm,
  },
  quoteCardSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  quoteIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quoteInfo: { flex: 1 },
  quoteTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quoteName: { fontSize: 15, fontWeight: '600', color: Colors.text, flex: 1, marginRight: 8 },
  quoteMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  quoteBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  quoteDate: { fontSize: 12, color: Colors.textMuted },
  quoteAmount: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  emptyCard: { alignItems: 'center', paddingVertical: 40, gap: 6 },
  emptyText: { fontSize: 16, fontWeight: '600', color: Colors.text },
  emptySubtext: { fontSize: 13, color: Colors.textMuted },
});
