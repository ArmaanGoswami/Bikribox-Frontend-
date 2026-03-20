import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Switch,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import AppCard from '../components/ui/AppCard';
import ScalePressable from '../components/ui/ScalePressable';
import { COLORS, RADIUS, SHADOW, SPACING, TYPOGRAPHY } from '../constants/designSystem';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const CATEGORY_OPTIONS = ['All', 'Cover', 'Earphone', 'Tempered Glass', 'Charger', 'Other'];

export default function MarketListScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfEditMode, setPdfEditMode] = useState(false);
  const [pdfSelectionMap, setPdfSelectionMap] = useState({});
  const [removingId, setRemovingId] = useState(null);

  const [selectedFilter, setSelectedFilter] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('Cover');
  const [itemName, setItemName] = useState('');
  const [quantityNeeded, setQuantityNeeded] = useState('1');

  const fetchMarketList = useCallback(async () => {
    setLoading(true);

    try {
  const response = await fetch('https://bikribox-backend.onrender.com/api/market/list');
      const json = await response.json();
      setItems(Array.isArray(json?.data) ? json.data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMarketList();
    }, [fetchMarketList])
  );

  const filteredItems = useMemo(() => {
    if (selectedFilter === 'All') return items;
    return items.filter((item) => item.category === selectedFilter);
  }, [items, selectedFilter]);

  useEffect(() => {
    setPdfSelectionMap((prev) => {
      const next = {};
      filteredItems.forEach((item) => {
        next[item._id] = Object.prototype.hasOwnProperty.call(prev, item._id)
          ? prev[item._id]
          : true;
      });
      return next;
    });
  }, [filteredItems]);

  const handleAddItem = async () => {
    if (!itemName.trim()) {
      Alert.alert('Missing item name', 'Please enter an item name.');
      return;
    }

    const parsedQty = Number(quantityNeeded);
    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      Alert.alert('Invalid quantity', 'Quantity should be at least 1.');
      return;
    }

    setAdding(true);

    try {
      const response = await fetch('https://bikribox-backend.onrender.com/api/market/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          itemName: itemName.trim(),
          quantityNeeded: parsedQty,
        }),
      });

      if (!response.ok) throw new Error('Failed to add item');

      setItemName('');
      setQuantityNeeded('1');
      await fetchMarketList();
    } catch {
      Alert.alert('Error', 'Unable to add item. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const togglePurchased = async (id) => {
    if (!id) return;

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTogglingId(id);

    try {
      const response = await fetch(`https://bikribox-backend.onrender.com/api/market/toggle/${id}`, {
        method: 'PUT',
      });

      if (!response.ok) throw new Error('Failed to update');

      await fetchMarketList();
    } catch {
      Alert.alert('Error', 'Unable to update item status. Please try again.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDownloadPdf = async () => {
    const selectedItems = filteredItems.filter(
      (item) => pdfSelectionMap[item._id] !== false
    );

    if (!selectedItems.length) {
      Alert.alert('No Data', 'Market list is empty for this filter.');
      return;
    }

    setDownloadingPdf(true);

    try {
      const rowsHtml = selectedItems
        .map(
          (entry) => `
            <tr>
              <td>${entry.category || 'Other'}</td>
              <td>${entry.itemName || '-'}</td>
              <td style="text-align:center;">${entry.quantityNeeded || 0}</td>
              <td style="text-align:center;">${entry.isPurchased ? 'Purchased' : 'Pending'}</td>
            </tr>
          `
        )
        .join('');

      const html = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
              h1 { margin-bottom: 4px; }
              .sub { color: #64748B; margin-bottom: 14px; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #E2E8F0; padding: 8px; font-size: 12px; }
              th { background: #F1F5F9; text-align: left; }
            </style>
          </head>
          <body>
            <h1>Market List</h1>
            <div class="sub">Filter: ${selectedFilter} · Generated: ${new Date().toLocaleString()}</div>
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Item Name</th>
                  <th>Quantity</th>
                  <th>Status</th>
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
        dialogTitle: 'Download Market List PDF',
        UTI: 'com.adobe.pdf',
      });
    } catch {
      Alert.alert('Error', 'Unable to generate PDF right now.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const includePendingOnlyForPdf = () => {
    const next = {};
    filteredItems.forEach((item) => {
      next[item._id] = !item.isPurchased;
    });
    setPdfSelectionMap(next);
  };

  const includeAllForPdf = () => {
    const next = {};
    filteredItems.forEach((item) => {
      next[item._id] = true;
    });
    setPdfSelectionMap(next);
  };

  const togglePdfItemSelection = (id) => {
    setPdfSelectionMap((prev) => ({
      ...prev,
      [id]: !(prev[id] !== false),
    }));
  };

  const removeFromMarketList = async (id) => {
    if (!id) return;

    setRemovingId(id);

    try {
      const response = await fetch(`https://bikribox-backend.onrender.com/api/market/remove/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to remove item');

      await fetchMarketList();
    } catch {
      Alert.alert('Error', 'Unable to remove item. Please try again.');
    } finally {
      setRemovingId(null);
    }
  };

  const confirmRemoveItem = (id) => {
    Alert.alert('Remove Item', 'Is item ko list se remove karna hai?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeFromMarketList(id),
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredItems}
        keyExtractor={(item, index) => item._id || `${item.itemName}-${index}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <LinearGradient
              colors={['#00A8E8', '#0077CC']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.topPanel}
            >
              <Text style={styles.greetingText}>Hello, Admin 👋</Text>
              <Text style={styles.screenTitle}>Market List</Text>
            </LinearGradient>

            <ScalePressable
              style={styles.pdfButton}
              onPress={handleDownloadPdf}
              disabled={downloadingPdf}
            >
              <MaterialCommunityIcons name="file-pdf-box" size={18} color="#FFFFFF" />
              <Text style={styles.pdfButtonText}>
                {downloadingPdf ? 'Generating...' : 'Download PDF'}
              </Text>
            </ScalePressable>

            <View style={styles.pdfToolsRow}>
              <ScalePressable
                style={styles.editPdfButton}
                onPress={() => setPdfEditMode((prev) => !prev)}
              >
                <Text style={styles.editPdfButtonText}>
                  {pdfEditMode ? 'Done Editing PDF List' : 'Edit PDF List'}
                </Text>
              </ScalePressable>

              {pdfEditMode && (
                <View style={styles.quickSelectRow}>
                  <Pressable style={styles.quickActionChip} onPress={includePendingOnlyForPdf}>
                    <Text style={styles.quickActionText}>Pending Only</Text>
                  </Pressable>
                  <Pressable style={styles.quickActionChip} onPress={includeAllForPdf}>
                    <Text style={styles.quickActionText}>Include All</Text>
                  </Pressable>
                </View>
              )}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterChipsRow}>
                {CATEGORY_OPTIONS.map((option) => (
                  <ScalePressable
                    key={option}
                    style={[
                      styles.filterChip,
                      selectedFilter === option && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedFilter(option)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selectedFilter === option && styles.filterChipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </ScalePressable>
                ))}
              </View>
            </ScrollView>

            <Animatable.View animation="fadeInUp" duration={600} delay={100}>
              <AppCard style={styles.inputCard}>
              <Text style={styles.inputCardTitle}>Add Needed Item</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.categoryPickRow}>
                  {CATEGORY_OPTIONS.filter((item) => item !== 'All').map((option) => (
                    <ScalePressable
                      key={option}
                      style={[
                        styles.categoryPickChip,
                        selectedCategory === option && styles.categoryPickChipActive,
                      ]}
                      onPress={() => setSelectedCategory(option)}
                    >
                      <Text
                        style={[
                          styles.categoryPickChipText,
                          selectedCategory === option &&
                            styles.categoryPickChipTextActive,
                        ]}
                      >
                        {option}
                      </Text>
                    </ScalePressable>
                  ))}
                </View>
              </ScrollView>

              <TextInput
                style={styles.input}
                placeholder="Item name"
                placeholderTextColor="#94A3B8"
                value={itemName}
                onChangeText={setItemName}
              />

              <TextInput
                style={styles.input}
                placeholder="Quantity"
                keyboardType="numeric"
                placeholderTextColor="#94A3B8"
                value={quantityNeeded}
                onChangeText={setQuantityNeeded}
              />

              <ScalePressable style={styles.addButtonContainer} onPress={handleAddItem} disabled={adding}>
                <LinearGradient
                  colors={['#00A8E8', '#0077CC']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.addButtonGradient}
                >
                  {adding ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.addButtonText}>Add to Market List</Text>
                  )}
                </LinearGradient>
              </ScalePressable>
              </AppCard>
            </Animatable.View>
          </View>
        }
        ListEmptyComponent={
          <AppCard>
            <Text style={styles.emptyText}>No items found for this category.</Text>
          </AppCard>
        }
        renderItem={({ item, index }) => {
          const purchased = !!item.isPurchased;
          const includedForPdf = pdfSelectionMap[item._id] !== false;

          return (
            <Animatable.View animation="fadeInUp" duration={600} delay={120 + index * 60}>
              <AppCard style={styles.itemCard}>
              <View style={styles.itemRow}>
                <ScalePressable
                  style={styles.checkboxButton}
                  onPress={() => togglePurchased(item._id)}
                  disabled={togglingId === item._id}
                >
                  {togglingId === item._id ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <MaterialCommunityIcons
                      name={purchased ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                      size={24}
                      color={purchased ? COLORS.success : '#94A3B8'}
                    />
                  )}
                </ScalePressable>

                <View style={styles.itemTextContainer}>
                  <Text style={[styles.itemName, purchased && styles.purchasedText]}>{item.itemName}</Text>
                  <Text style={styles.itemMeta}>
                    {item.category || 'Other'} · Qty {item.quantityNeeded || 0}
                  </Text>
                </View>
              </View>

              {pdfEditMode && (
                <View style={styles.pdfEditRow}>
                  <View style={styles.includeRow}>
                    <Text style={styles.includeLabel}>Include in PDF</Text>
                    <Switch
                      value={includedForPdf}
                      onValueChange={() => togglePdfItemSelection(item._id)}
                      trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                      thumbColor={includedForPdf ? COLORS.primary : '#F8FAFC'}
                    />
                  </View>

                  <Pressable
                    style={styles.removeButton}
                    onPress={() => confirmRemoveItem(item._id)}
                    disabled={removingId === item._id}
                  >
                    {removingId === item._id ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.removeButtonText}>Remove</Text>
                    )}
                  </Pressable>
                </View>
              )}
              </AppCard>
            </Animatable.View>
          );
        }}
      />
    </View>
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
    paddingHorizontal: SPACING.sm,
  },
  listContent: {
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
  pdfButton: {
    alignSelf: 'flex-start',
    marginBottom: SPACING.md,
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
  pdfToolsRow: {
    marginBottom: SPACING.md,
    gap: SPACING.xs,
  },
  editPdfButton: {
    alignSelf: 'flex-start',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#BDE0FE',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  editPdfButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  quickSelectRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  quickActionChip: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#BDE0FE',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  quickActionText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  filterChipsRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  filterChip: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#BDE0FE',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#E6F7FF',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.primary,
  },
  inputCard: {
    marginBottom: SPACING.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 0,
    ...SHADOW,
  },
  inputCardTitle: {
    ...TYPOGRAPHY.subHeading,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  categoryPickRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  categoryPickChip: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#BDE0FE',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  categoryPickChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#EFF6FF',
  },
  categoryPickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  categoryPickChipTextActive: {
    color: COLORS.primary,
  },
  input: {
    borderWidth: 0,
    borderColor: '#BDE0FE',
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '600',
    marginBottom: SPACING.xs,
    ...SHADOW,
  },
  addButtonContainer: {
    marginTop: SPACING.sm,
    borderRadius: 25,
    overflow: 'hidden',
    ...SHADOW,
  },
  addButtonGradient: {
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  itemCard: {
    marginBottom: SPACING.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 0,
    ...SHADOW,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  checkboxButton: {
    alignSelf: 'center',
  },
  itemTextContainer: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  purchasedText: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  itemMeta: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  pdfEditRow: {
    marginTop: SPACING.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  includeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  includeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  removeButton: {
    borderRadius: 25,
    backgroundColor: '#FF5A5F',
    paddingHorizontal: 10,
    paddingVertical: 7,
    minWidth: 74,
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
