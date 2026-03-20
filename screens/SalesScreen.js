import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  FlatList,
  Pressable,
  StatusBar,
  Switch,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import AppCard from '../components/ui/AppCard';
import ScalePressable from '../components/ui/ScalePressable';
import {
  COLORS,
  RADIUS,
  SHADOW,
  SPACING,
  TYPOGRAPHY,
} from '../constants/designSystem';

function AnimatedTransactionCard({ item, index }) {
  const profit = Number(item.profit || 0);
  const isLoss = profit < 0;

  return (
    <Animatable.View
      animation="fadeInUp"
      duration={600}
      delay={120 + Math.min(index * 40, 320)}
      style={styles.transactionWrapper}
    >
      <AppCard style={styles.transactionCard}>
        <View style={styles.transactionTopRow}>
          <View>
            <Text style={styles.transactionTitle}>{item.modelName || 'Item'}</Text>
            <Text style={styles.transactionSubText}>{item.category || 'Other'}</Text>
          </View>
          <View style={styles.qtyBadge}>
            <Text style={styles.qtyBadgeText}>x{item.quantitySold || 1}</Text>
          </View>
        </View>

        <View style={styles.transactionMetaRow}>
          <Text style={styles.transactionMeta}>CP ₹{Number(item.costPrice || 0).toFixed(2)}</Text>
          <Text style={styles.transactionMeta}>SP ₹{Number(item.sellingPrice || 0).toFixed(2)}</Text>
        </View>

        <Text style={[styles.transactionProfit, isLoss ? styles.lossText : styles.successText]}>
          {isLoss ? 'Loss' : 'Profit'} ₹{profit.toFixed(2)}
        </Text>
      </AppCard>
    </Animatable.View>
  );
}

export default function SalesScreen() {
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [autoRefreshAtMidnight, setAutoRefreshAtMidnight] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [report, setReport] = useState({
    totalSales: 0,
    totalProfit: 0,
    categoryBreakdown: [],
    detailedSales: [],
  });

  const formatDateForApi = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDateForUi = (date) => {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const fetchDailyReport = useCallback(async () => {
    setLoading(true);

    try {
      const dateParam = formatDateForApi(selectedDate);
      const response = await fetch(
        `https://bikribox-backend.onrender.com/api/sales/daily-report?date=${dateParam}`
      );
      const json = await response.json();
      const payload = json?.data || json || {};

      setReport({
        totalSales: Number(payload.totalSales) || 0,
        totalProfit: Number(payload.totalProfit) || 0,
        categoryBreakdown: Array.isArray(payload.categoryBreakdown)
          ? payload.categoryBreakdown
          : [],
        detailedSales: Array.isArray(payload.detailedSales)
          ? payload.detailedSales
          : [],
      });
    } catch {
      setReport({
        totalSales: 0,
        totalProfit: 0,
        categoryBreakdown: [],
        detailedSales: [],
      });
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  const handleDateChange = (_, date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (date) {
      setSelectedDate(date);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDailyReport();
    }, [fetchDailyReport])
  );

  useEffect(() => {
    fetchDailyReport();
  }, [fetchDailyReport]);

  useEffect(() => {
    if (!autoRefreshAtMidnight) {
      return;
    }

    const now = new Date();
    const nextMidnight = new Date(now);
    nextMidnight.setHours(24, 0, 5, 0);
    const timeoutMs = nextMidnight.getTime() - now.getTime();

    const timerId = setTimeout(() => {
      setSelectedDate(new Date());
    }, timeoutMs);

    return () => clearTimeout(timerId);
  }, [autoRefreshAtMidnight, selectedDate]);

  const filteredTransactions = report.detailedSales.filter((entry) => {
    const profit = Number(entry.profit || 0);
    if (filter === 'profit') return profit >= 0;
    if (filter === 'loss') return profit < 0;
    return true;
  });

  const totalProfitAbs = Math.max(Number(report.totalProfit) || 0, 1);

  const handleDownloadSalesPdf = async () => {
    if (!filteredTransactions.length) {
      Alert.alert('No Data', 'No transactions available for this filter/date.');
      return;
    }

    setDownloadingPdf(true);

    try {
      const rowsHtml = filteredTransactions
        .map(
          (entry) => `
            <tr>
              <td>${entry.modelName || 'Item'}</td>
              <td>${entry.category || 'Other'}</td>
              <td style="text-align:center;">${entry.quantitySold || 1}</td>
              <td style="text-align:right;">₹ ${Number(entry.costPrice || 0).toFixed(2)}</td>
              <td style="text-align:right;">₹ ${Number(entry.sellingPrice || 0).toFixed(2)}</td>
              <td style="text-align:right; color:${Number(entry.profit || 0) < 0 ? '#DC2626' : '#16A34A'};">₹ ${Number(entry.profit || 0).toFixed(2)}</td>
            </tr>
          `
        )
        .join('');

      const html = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
              h1 { margin: 0 0 6px; }
              .sub { color: #64748B; margin-bottom: 14px; }
              .summary { margin-bottom: 16px; padding: 10px; border: 1px solid #E2E8F0; border-radius: 8px; background: #F8FAFC; }
              .summary-row { margin: 4px 0; font-size: 13px; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #E2E8F0; padding: 8px; font-size: 12px; }
              th { background: #F1F5F9; text-align: left; }
            </style>
          </head>
          <body>
            <h1>Sales Dashboard Report</h1>
            <div class="sub">Date: ${formatDateForUi(selectedDate)} · Filter: ${filter.toUpperCase()} · Generated: ${new Date().toLocaleString()}</div>

            <div class="summary">
              <div class="summary-row"><strong>Total Items Sold:</strong> ${report.totalSales}</div>
              <div class="summary-row"><strong>Total Profit:</strong> ₹ ${Number(report.totalProfit || 0).toFixed(2)}</div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Category</th>
                  <th>Qty</th>
                  <th>Cost Price</th>
                  <th>Selling Price</th>
                  <th>Profit/Loss</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();

      if (!canShare) {
        Alert.alert('PDF Created', `PDF saved at: ${uri}`);
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Download Sales Report PDF',
        UTI: 'com.adobe.pdf',
      });
    } catch {
      Alert.alert('Error', 'Unable to generate sales PDF right now.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.listContent}
      data={filteredTransactions}
      keyExtractor={(item, index) => item.saleId || `${item.modelName}-${index}`}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View>
          <LinearGradient
            colors={['#00A8E8', '#0077CC']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.topPanel}
          >
            <Text style={styles.greetingText}>Hello, Admin 👋</Text>
            <Text style={styles.screenTitle}>Sales Dashboard</Text>
          </LinearGradient>

          <Pressable style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
            <MaterialCommunityIcons name="calendar-month" size={18} color={COLORS.primary} />
            <Text style={styles.dateButtonText}>{formatDateForUi(selectedDate)}</Text>
          </Pressable>

          <ScalePressable
            style={styles.pdfButton}
            onPress={handleDownloadSalesPdf}
            disabled={downloadingPdf}
          >
            <MaterialCommunityIcons name="file-pdf-box" size={18} color="#FFFFFF" />
            <Text style={styles.pdfButtonText}>
              {downloadingPdf ? 'Generating...' : 'Download PDF'}
            </Text>
          </ScalePressable>

          <View style={styles.autoRefreshRow}>
            <Text style={styles.autoRefreshText}>Auto refresh after 12 AM</Text>
            <Switch
              value={autoRefreshAtMidnight}
              onValueChange={setAutoRefreshAtMidnight}
              trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
              thumbColor={autoRefreshAtMidnight ? COLORS.primary : '#F8FAFC'}
            />
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={handleDateChange}
              maximumDate={new Date()}
            />
          )}

          <LinearGradient
            colors={['#00A8E8', '#0096D6', '#0077CC']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.summaryCard}
          >
            <Text style={styles.summaryLabel}>Sales for {formatDateForUi(selectedDate)}</Text>
            <Text style={styles.summaryValue}>₹ {report.totalProfit.toFixed(2)}</Text>
            <Text style={styles.summarySub}>{report.totalSales} items sold on selected day</Text>
          </LinearGradient>

          <Animatable.View animation="fadeInUp" duration={600} delay={100} style={styles.kpiGrid}>
            <AppCard style={styles.kpiCard}>
              <MaterialCommunityIcons name="package-variant-closed" size={22} color={COLORS.primary} />
              <Text style={styles.kpiLabel}>Items Sold</Text>
              <Text style={styles.kpiValue}>{report.totalSales}</Text>
            </AppCard>

            <AppCard style={styles.kpiCard}>
              <MaterialCommunityIcons name="cash-multiple" size={22} color={COLORS.success} />
              <Text style={styles.kpiLabel}>Today's Profit</Text>
              <Text style={[styles.kpiValue, styles.successText]}>₹ {report.totalProfit.toFixed(0)}</Text>
            </AppCard>
          </Animatable.View>

          <Text style={styles.sectionTitle}>Category Breakdown</Text>

          {report.categoryBreakdown.length === 0 ? (
            <AppCard>
              <Text style={styles.emptyText}>No sales by category yet.</Text>
            </AppCard>
          ) : (
            report.categoryBreakdown.map((entry, index) => {
              const categoryProfit = Number(entry.profit || 0);
              const percentage = Math.max((categoryProfit / totalProfitAbs) * 100, 0);

              return (
                <Animatable.View
                  key={`${entry.category}-${index}`}
                  animation="fadeInUp"
                  duration={600}
                  delay={120 + index * 60}
                >
                  <AppCard style={styles.categoryCard}>
                    <View style={styles.categoryHeaderRow}>
                      <Text style={styles.categoryName}>{entry.category}</Text>
                      <Text style={styles.categoryQty}>{entry.quantity} sold</Text>
                    </View>
                    <Text style={styles.categoryProfit}>₹ {categoryProfit.toFixed(2)}</Text>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${Math.min(percentage, 100)}%` }]} />
                    </View>
                  </AppCard>
                </Animatable.View>
              );
            })
          )}

          <View style={styles.transactionHeaderRow}>
            <Text style={styles.sectionTitle}>Transactions</Text>
            <View style={styles.filterRow}>
              {['all', 'profit', 'loss'].map((option) => (
                <ScalePressable
                  key={option}
                  style={[
                    styles.filterChip,
                    filter === option && styles.filterChipActive,
                  ]}
                  onPress={() => setFilter(option)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      filter === option && styles.filterTextActive,
                    ]}
                  >
                    {option[0].toUpperCase() + option.slice(1)}
                  </Text>
                </ScalePressable>
              ))}
            </View>
          </View>
        </View>
      }
      ListEmptyComponent={
        <AppCard>
          <Text style={styles.emptyText}>No transactions in this filter.</Text>
        </AppCard>
      }
      renderItem={({ item, index }) => <AnimatedTransactionCard item={item} index={index} />}
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  screen: {
    flex: 1,
    backgroundColor: '#F4F9FF',
  },
  listContent: {
    paddingHorizontal: SPACING.sm,
    paddingTop: 0,
    paddingBottom: 120,
    gap: SPACING.md,
  },
  topPanel: {
    marginHorizontal: -SPACING.sm,
    paddingTop: (StatusBar.currentHeight || 0) + 18,
    paddingBottom: 26,
    paddingHorizontal: SPACING.sm,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: SPACING.md,
  },
  greetingText: {
    color: '#EAF7FF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  screenTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
  },
  dateButton: {
    alignSelf: 'flex-start',
    marginBottom: SPACING.md,
    borderRadius: RADIUS.pill,
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  pdfButton: {
    alignSelf: 'flex-start',
    marginBottom: SPACING.sm,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...SHADOW,
  },
  pdfButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  autoRefreshRow: {
    marginBottom: SPACING.md,
    borderRadius: 16,
    borderWidth: 0,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  autoRefreshText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  summaryCard: {
    borderRadius: 16,
    padding: SPACING.md,
    ...SHADOW,
    shadowOpacity: 0.18,
    elevation: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  summaryValue: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  summarySub: {
    fontSize: 14,
    color: '#FFFFFF',
    marginTop: 6,
    opacity: 0.95,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  kpiCard: {
    flex: 1,
  },
  kpiLabel: {
    marginTop: SPACING.xs,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  kpiValue: {
    marginTop: 6,
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subHeading,
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  categoryCard: {
    marginTop: SPACING.xs,
    borderRadius: 16,
    borderColor: '#BDE0FE',
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
    ...SHADOW,
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  categoryQty: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  categoryProfit: {
    fontSize: 18,
    fontWeight: '800',
    color: '#5DD016',
    marginBottom: SPACING.xs,
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: '#E6F7FF',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
  },
  transactionHeaderRow: {
    marginTop: SPACING.sm,
  },
  filterRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginTop: SPACING.sm,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#BDE0FE',
    backgroundColor: COLORS.surface,
  },
  filterChipActive: {
    backgroundColor: '#E6F7FF',
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  filterTextActive: {
    color: COLORS.primary,
  },
  transactionWrapper: {
    marginTop: SPACING.sm,
  },
  transactionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderColor: '#BDE0FE',
    borderWidth: 1,
    ...SHADOW,
  },
  transactionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transactionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  transactionSubText: {
    marginTop: 3,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  qtyBadge: {
    backgroundColor: '#E6F7FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  qtyBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  transactionMetaRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  transactionMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  transactionProfit: {
    marginTop: SPACING.xs,
    fontSize: 15,
    fontWeight: '800',
  },
  successText: {
    color: '#5DD016',
  },
  lossText: {
    color: COLORS.danger,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
