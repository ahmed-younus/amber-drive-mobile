import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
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

interface QuoteDetail {
  id: number;
  quoteNumber: string;
  clientName: string;
  clientEmail: string | null;
  destination: string | null;
  totalAmount: string | null;
  status: string;
  quoteCars: Array<{
    id: number;
    carId: number;
    customPrice: number;
    customKm: number;
    customExtraKm: number;
    customDeposit: number;
    car: {
      id: number;
      name: string;
      brand: string;
      category: string;
      image: string;
    };
  }>;
}

const STATUSES = ['draft', 'sent', 'confirmed', 'cancelled'];

export default function QuoteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'pricing' | 'share'>('pricing');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [destination, setDestination] = useState('');
  const [carPrices, setCarPrices] = useState<Record<number, string>>({});

  const { data: quote, isLoading } = useQuery({
    queryKey: ['quote', id],
    queryFn: async () => {
      const res = await api.get(`/api/quotes/${id}`);
      return res.data as QuoteDetail;
    },
  });

  useEffect(() => {
    if (quote) {
      setClientName(quote.clientName || '');
      setClientEmail(quote.clientEmail || '');
      setDestination(quote.destination || '');
      const prices: Record<number, string> = {};
      quote.quoteCars.forEach((qc) => {
        prices[qc.id] = String(qc.customPrice);
      });
      setCarPrices(prices);
    }
  }, [quote]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const carPricing: Record<number, { price: number }> = {};
      Object.entries(carPrices).forEach(([qcId, price]) => {
        carPricing[Number(qcId)] = { price: Number(price) || 0 };
      });
      await api.put(`/api/quotes/${id}`, {
        client_name: clientName,
        client_email: clientEmail,
        destination,
        car_pricing: carPricing,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quote', id] });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      Alert.alert('Saved', 'Quote updated successfully');
    },
    onError: () => Alert.alert('Error', 'Failed to save'),
  });

  const statusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      await api.patch(`/api/quotes/${id}/status`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quote', id] });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/api/quotes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      router.back();
    },
  });

  const handleShare = useCallback(async () => {
    if (!quote) return;
    const carLines = quote.quoteCars
      .map((qc) => `• ${qc.car.name} — € ${qc.customPrice.toLocaleString()}`)
      .join('\n');
    const total = quote.quoteCars.reduce((sum, qc) => sum + qc.customPrice, 0);

    const message = `*AMBER DRIVE - Quote ${quote.quoteNumber}*\n\n${
      quote.clientName ? `Client: ${quote.clientName}\n` : ''
    }${quote.destination ? `Destination: ${quote.destination}\n` : ''}\n*Cars:*\n${carLines}\n\n*Total: € ${total.toLocaleString()}*\n\nBooking: info@amberdrive.fr`;

    try {
      await Share.share({ message });
    } catch {
      // cancelled
    }
  }, [quote]);

  if (isLoading) return <ScreenLoader />;
  if (!quote) return null;

  const total = Object.values(carPrices).reduce((sum, p) => sum + (Number(p) || 0), 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.quoteNum}>{quote.quoteNumber}</Text>
          <Badge text={quote.status} status={quote.status} />
        </View>
        <TouchableOpacity
          onPress={() => {
            Alert.alert('Delete Quote', 'Are you sure?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
            ]);
          }}
          style={styles.deleteBtn}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['pricing', 'share'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'pricing' ? 'Edit Pricing' : 'Share'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'pricing' ? (
          <>
            {/* Status */}
            <Text style={styles.label}>Status</Text>
            <View style={styles.statusRow}>
              {STATUSES.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.statusChip, quote.status === s && styles.statusChipActive]}
                  onPress={() => statusMutation.mutate(s)}
                >
                  <Badge text={s} status={s} />
                </TouchableOpacity>
              ))}
            </View>

            {/* Client Info */}
            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Client Info</Text>
              <Input label="Name" value={clientName} onChangeText={setClientName} containerStyle={styles.field} />
              <Input label="Email" value={clientEmail} onChangeText={setClientEmail} keyboardType="email-address" containerStyle={styles.field} />
              <Input label="Destination" value={destination} onChangeText={setDestination} />
            </Card>

            {/* Car Pricing */}
            <Text style={styles.sectionTitle}>Car Pricing</Text>
            {quote.quoteCars.map((qc) => (
              <Card key={qc.id} style={styles.carPricingCard}>
                <View style={styles.carRow}>
                  {qc.car.image ? (
                    <Image
                      source={{ uri: `${BASE_URL}/uploads/cars/${qc.car.image}` }}
                      style={styles.carThumb}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={[styles.carThumb, styles.carThumbPlaceholder]}>
                      <Ionicons name="car" size={16} color={Colors.textMuted} />
                    </View>
                  )}
                  <View style={styles.carDetails}>
                    <Text style={styles.carName}>{qc.car.name}</Text>
                    <Text style={styles.carBrand}>{qc.car.brand}</Text>
                  </View>
                </View>
                <Input
                  label="Price (€)"
                  value={carPrices[qc.id] || ''}
                  onChangeText={(v) => setCarPrices((prev) => ({ ...prev, [qc.id]: v }))}
                  keyboardType="numeric"
                  containerStyle={{ marginTop: 10 }}
                />
              </Card>
            ))}

            {/* Total */}
            <Card variant="dark" style={styles.totalCard}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalAmount}>€ {total.toLocaleString()}</Text>
            </Card>

            <Button title="Save Changes" onPress={() => saveMutation.mutate()} loading={saveMutation.isPending} fullWidth size="lg" style={{ marginTop: 16 }} />
          </>
        ) : (
          <>
            {/* Share Tab */}
            <Card style={styles.shareCard}>
              <Text style={styles.sectionTitle}>Quote Summary</Text>
              {quote.clientName && <Text style={styles.shareInfo}>Client: {quote.clientName}</Text>}
              {quote.destination && <Text style={styles.shareInfo}>Destination: {quote.destination}</Text>}
              <View style={styles.shareDivider} />
              {quote.quoteCars.map((qc) => (
                <View key={qc.id} style={styles.shareCarRow}>
                  <Text style={styles.shareCarName}>{qc.car.name}</Text>
                  <Text style={styles.shareCarPrice}>€ {qc.customPrice.toLocaleString()}</Text>
                </View>
              ))}
              <View style={styles.shareDivider} />
              <View style={styles.shareTotalRow}>
                <Text style={styles.shareTotalLabel}>Total</Text>
                <Text style={styles.shareTotalAmount}>
                  € {quote.quoteCars.reduce((sum, qc) => sum + qc.customPrice, 0).toLocaleString()}
                </Text>
              </View>
            </Card>

            <Button
              title="Share via WhatsApp / Email"
              onPress={handleShare}
              fullWidth
              size="lg"
              icon={<Ionicons name="share-outline" size={18} color={Colors.white} />}
            />

            <Button
              title="Share as Email"
              variant="outline"
              onPress={handleShare}
              fullWidth
              size="lg"
              style={{ marginTop: 12 }}
              icon={<Ionicons name="mail-outline" size={18} color={Colors.text} />}
            />
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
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
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quoteNum: { fontSize: 16, fontWeight: '700', color: Colors.text },
  deleteBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.dangerBg, justifyContent: 'center', alignItems: 'center',
  },
  tabs: {
    flexDirection: 'row', marginHorizontal: 20,
    backgroundColor: '#f3f4f6', borderRadius: 12, padding: 4, marginBottom: 12,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: Colors.white, ...Shadows.sm },
  tabText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.text },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  label: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary, marginBottom: 8 },
  statusRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statusChip: {
    borderRadius: 20, borderWidth: 2, borderColor: 'transparent',
  },
  statusChipActive: { borderColor: Colors.primary },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  field: { marginBottom: 12 },
  carPricingCard: { marginBottom: 10 },
  carRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  carThumb: { width: 56, height: 40, borderRadius: 8 },
  carThumbPlaceholder: { backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center' },
  carDetails: { flex: 1 },
  carName: { fontSize: 14, fontWeight: '600', color: Colors.text },
  carBrand: { fontSize: 12, color: Colors.textSecondary },
  totalCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 8,
  },
  totalLabel: { fontSize: 16, fontWeight: '600', color: Colors.white },
  totalAmount: { fontSize: 22, fontWeight: '800', color: Colors.primary },
  shareCard: { marginBottom: 20 },
  shareInfo: { fontSize: 14, color: Colors.textSecondary, marginBottom: 4 },
  shareDivider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 14 },
  shareCarRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6,
  },
  shareCarName: { fontSize: 14, fontWeight: '500', color: Colors.text },
  shareCarPrice: { fontSize: 14, fontWeight: '600', color: Colors.text },
  shareTotalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  shareTotalLabel: { fontSize: 16, fontWeight: '700', color: Colors.text },
  shareTotalAmount: { fontSize: 18, fontWeight: '800', color: Colors.primary },
});
