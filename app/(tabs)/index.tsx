import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ScreenLoader } from '@/components/ui/ScreenLoader';
import { Colors, Shadows } from '@/constants/Colors';
import type { DashboardStats } from '@/lib/types';

export default function DashboardScreen() {
  const router = useRouter();

  const { data: stats, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await api.get('/api/stats');
      return res.data as DashboardStats;
    },
  });

  if (isLoading) return <ScreenLoader />;
  if (!stats) return null;

  const statCards = [
    {
      label: 'Active Cars',
      value: stats.active_cars,
      sub: `of ${stats.total_cars} total`,
      icon: 'car' as const,
      color: '#8b5cf6',
      bg: '#f5f3ff',
    },
    {
      label: 'Total Quotes',
      value: stats.total_quotes,
      icon: 'document-text' as const,
      color: '#ef4444',
      bg: '#fef2f2',
    },
    {
      label: 'Sent',
      value: stats.sent_quotes,
      icon: 'send' as const,
      color: '#3b82f6',
      bg: '#eff6ff',
    },
    {
      label: 'Confirmed',
      value: stats.confirmed_quotes,
      icon: 'checkmark-circle' as const,
      color: '#10b981',
      bg: '#ecfdf5',
    },
  ];

  const quickActions = [
    { label: 'New Quote', icon: 'add-circle' as const, color: Colors.primary, route: '/quotes/create' },
    { label: 'Add Car', icon: 'car' as const, color: '#8b5cf6', route: '/cars/add' },
    { label: 'Cars', icon: 'speedometer' as const, color: '#3b82f6', route: '/cars' },
    { label: 'Quotes', icon: 'document-text' as const, color: '#10b981', route: '/quotes' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Dashboard</Text>
            <Text style={styles.subtitle}>Welcome to Amber Drive</Text>
          </View>
          <TouchableOpacity
            style={styles.newQuoteBtn}
            onPress={() => router.push('/quotes/create' as any)}
          >
            <Ionicons name="add" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>

        {/* Stat Cards */}
        <View style={styles.statsGrid}>
          {statCards.map((card) => (
            <Card key={card.label} style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: card.bg }]}>
                <Ionicons name={card.icon} size={20} color={card.color} />
              </View>
              <Text style={styles.statLabel}>{card.label}</Text>
              <Text style={styles.statValue}>{card.value}</Text>
              {card.sub && (
                <Text style={styles.statSub}>{card.sub}</Text>
              )}
            </Card>
          ))}
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.label}
              style={styles.actionCard}
              onPress={() => router.push(action.route as any)}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: `${action.color}15` }]}>
                <Ionicons name={action.icon} size={22} color={action.color} />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Quotes */}
        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>Recent Quotes</Text>
          <TouchableOpacity onPress={() => router.push('/quotes' as any)}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>

        {stats.recent_quotes.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No quotes yet</Text>
          </Card>
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {stats.recent_quotes.map((quote, i) => (
              <TouchableOpacity
                key={quote.id}
                style={[
                  styles.quoteRow,
                  i < stats.recent_quotes.length - 1 && styles.quoteRowBorder,
                ]}
                onPress={() => router.push(`/quotes/${quote.id}` as any)}
                activeOpacity={0.6}
              >
                <View style={styles.quoteIcon}>
                  <Ionicons name="document-text" size={18} color={Colors.primary} />
                </View>
                <View style={styles.quoteInfo}>
                  <Text style={styles.quoteName}>
                    {quote.clientName || 'No Name'}
                  </Text>
                  <Text style={styles.quoteMeta}>
                    {quote.quoteNumber} · {quote.quoteCars?.length || 0} car(s)
                  </Text>
                </View>
                <View style={styles.quoteRight}>
                  {quote.totalAmount && (
                    <Text style={styles.quoteAmount}>
                      € {Number(quote.totalAmount).toLocaleString()}
                    </Text>
                  )}
                  <Badge text={quote.status} status={quote.status} />
                </View>
              </TouchableOpacity>
            ))}
          </Card>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  newQuoteBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.amber,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    width: '48%' as any,
    flexGrow: 1,
    flexBasis: '46%',
    padding: 16,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  statSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 28,
  },
  actionCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    ...Shadows.sm,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  viewAll: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  quoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  quoteRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  quoteIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quoteInfo: {
    flex: 1,
  },
  quoteName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  quoteMeta: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  quoteRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  quoteAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
});
