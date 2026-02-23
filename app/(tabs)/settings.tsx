import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Colors, Shadows } from '@/constants/Colors';

export default function SettingsScreen() {
  const { user, logout } = useAuth();

  const systemInfo = [
    { label: 'Platform', value: 'Next.js API', icon: 'globe-outline' as const, color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Database', value: 'MySQL (Prisma)', icon: 'server-outline' as const, color: '#10b981', bg: '#ecfdf5' },
    { label: 'Auth', value: 'JWT Token', icon: 'shield-checkmark-outline' as const, color: '#8b5cf6', bg: '#f5f3ff' },
    { label: 'Email', value: 'info@amberdrive.fr', icon: 'mail-outline' as const, color: Colors.primary, bg: '#fef3c7' },
  ];

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>System overview & account</Text>

        {/* User Card */}
        <Card style={styles.userCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color={Colors.white} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'Admin'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'admin@amberdrive.fr'}</Text>
          </View>
        </Card>

        {/* System Info */}
        <Text style={styles.sectionTitle}>System</Text>
        <View style={styles.infoGrid}>
          {systemInfo.map((item) => (
            <Card key={item.label} style={styles.infoCard}>
              <View style={[styles.infoIcon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <Text style={styles.infoLabel}>{item.label}</Text>
              <Text style={styles.infoValue}>{item.value}</Text>
            </Card>
          ))}
        </View>

        {/* App Info */}
        <Text style={styles.sectionTitle}>App</Text>
        <Card>
          <View style={styles.appRow}>
            <Text style={styles.appLabel}>Version</Text>
            <Text style={styles.appValue}>1.0.0</Text>
          </View>
          <View style={[styles.appRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.appLabel}>Build</Text>
            <Text style={styles.appValue}>Expo SDK 54</Text>
          </View>
        </Card>

        {/* Logout */}
        <View style={{ marginTop: 28 }}>
          <Button
            title="Logout"
            variant="danger"
            onPress={handleLogout}
            fullWidth
            size="lg"
            icon={<Ionicons name="log-out-outline" size={18} color={Colors.white} />}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 20 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2, marginBottom: 20 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 24,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 17, fontWeight: '700', color: Colors.text },
  userEmail: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 12,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  infoCard: {
    width: '48%' as any,
    flexGrow: 1,
    flexBasis: '46%',
    padding: 14,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoLabel: { fontSize: 12, color: Colors.textSecondary },
  infoValue: { fontSize: 14, fontWeight: '600', color: Colors.text, marginTop: 2 },
  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  appLabel: { fontSize: 14, color: Colors.textSecondary },
  appValue: { fontSize: 14, fontWeight: '600', color: Colors.text },
});
