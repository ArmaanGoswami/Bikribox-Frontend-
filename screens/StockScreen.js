import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import AppCard from '../components/ui/AppCard';
import ScalePressable from '../components/ui/ScalePressable';
import { COLORS, RADIUS, SHADOW, SPACING, TYPOGRAPHY } from '../constants/designSystem';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const CATEGORY_ICONS = {
  Cover: 'cellphone-cog',
  Earphone: 'earbuds',
  'Tempered Glass': 'cellphone-screenshot',
  Charger: 'power-plug',
  Other: 'shape-outline',
};

const INITIAL_FORM = {
  category: '',
  modelName: '',
  stockQuantity: '',
  costPrice: '',
  sellingPrice: '',
};

export default function StockScreen() {
  const [stockItems, setStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState({});

  const [addItemModalVisible, setAddItemModalVisible] = useState(false);
  const [sellModalVisible, setSellModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [selling, setSelling] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deletingItemId, setDeletingItemId] = useState(null);

  const [selectedItem, setSelectedItem] = useState(null);
  const [enteredSellingPrice, setEnteredSellingPrice] = useState('');
  const [form, setForm] = useState(INITIAL_FORM);
  const [editForm, setEditForm] = useState(INITIAL_FORM);

  const fetchStock = async (showLoader = true) => {
    if (showLoader) setLoading(true);

    try {
  const response = await fetch('https://bikribox-backend.onrender.com/api/items/stock');
      const json = await response.json();
      setStockItems(Array.isArray(json?.data) ? json.data : []);
    } catch {
      setStockItems([]);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, []);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return stockItems;

    return stockItems.filter((item) => {
      const modelName = String(item.modelName || '').toLowerCase();
      const category = String(item.category || '').toLowerCase();
      return modelName.includes(query) || category.includes(query);
    });
  }, [stockItems, searchQuery]);

  const groupedItems = useMemo(() => {
    return filteredItems.reduce((accumulator, item) => {
      const categoryName = item.category || 'Other';
      const existingCategory = accumulator.find((group) => group.categoryName === categoryName);

      if (existingCategory) {
        existingCategory.items.push(item);
      } else {
        accumulator.push({ categoryName, items: [item] });
      }

      return accumulator;
    }, []);
  }, [filteredItems]);

  const toggleCategory = (categoryName) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryName]: !prev[categoryName],
    }));
  };

  const openSellModal = (item) => {
    if (item.stockQuantity <= 0 || selling) return;
    setSelectedItem(item);
    setEnteredSellingPrice(String(item.sellingPrice ?? ''));
    setSellModalVisible(true);
  };

  const closeSellModal = () => {
    setSellModalVisible(false);
    setSelectedItem(null);
    setEnteredSellingPrice('');
  };

  const openEditModal = (item) => {
    setSelectedItem(item);
    setEditForm({
      category: String(item.category ?? ''),
      modelName: String(item.modelName ?? ''),
      stockQuantity: String(item.stockQuantity ?? ''),
      costPrice: String(item.costPrice ?? ''),
      sellingPrice: String(item.sellingPrice ?? ''),
    });
    setEditModalVisible(true);
  };

  const closeEditModal = () => {
    setEditModalVisible(false);
    setSelectedItem(null);
    setEditForm(INITIAL_FORM);
  };

  const handleSubmit = async () => {
    if (
      !form.category.trim() ||
      !form.modelName.trim() ||
      !form.stockQuantity.trim() ||
      !form.costPrice.trim() ||
      !form.sellingPrice.trim()
    ) {
      Alert.alert('Missing details', 'Please fill all fields before submitting.');
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
          category: form.category.trim(),
        modelName: form.modelName.trim(),
        stockQuantity: Number(form.stockQuantity),
        costPrice: Number(form.costPrice),
        sellingPrice: Number(form.sellingPrice),
      };

      const response = await fetch('https://bikribox-backend.onrender.com/api/items/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorJson = await response.json().catch(() => ({}));
        throw new Error(errorJson?.message || 'Failed to add item');
      }

      setAddItemModalVisible(false);
      setForm(INITIAL_FORM);
      await fetchStock(false);
    } catch (error) {
      Alert.alert('Error', error?.message || 'Unable to add item. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSale = async () => {
    if (!selectedItem) return;

    const parsedPrice = Number(enteredSellingPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      Alert.alert('Invalid Price', 'Please enter a valid selling price.');
      return;
    }

    setSelling(true);

    try {
      const response = await fetch('https://bikribox-backend.onrender.com/api/sales/sell', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedItem._id,
          quantitySold: 1,
          actualSellingPrice: parsedPrice,
        }),
      });

      if (!response.ok) throw new Error('Sell request failed');

      Alert.alert('Success', 'Item sold!');
      closeSellModal();
      await fetchStock(false);
    } catch {
      Alert.alert('Error', 'Unable to complete sale. Please try again.');
    } finally {
      setSelling(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedItem?._id) return;

    if (
      !editForm.category.trim() ||
      !editForm.modelName.trim() ||
      !editForm.stockQuantity.trim() ||
      !editForm.costPrice.trim() ||
      !editForm.sellingPrice.trim()
    ) {
      Alert.alert('Missing details', 'Please fill all fields before saving.');
      return;
    }

    setEditing(true);

    try {
      const payload = {
          category: editForm.category.trim(),
        modelName: editForm.modelName.trim(),
        stockQuantity: Number(editForm.stockQuantity),
        costPrice: Number(editForm.costPrice),
        sellingPrice: Number(editForm.sellingPrice),
      };

      const response = await fetch(
        `https://bikribox-backend.onrender.com/api/items/update/${selectedItem._id}`,
        {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorJson = await response.json().catch(() => ({}));
        throw new Error(errorJson?.message || 'Failed to update item');
      }

      closeEditModal();
      await fetchStock(false);
    } catch (error) {
      Alert.alert('Error', error?.message || 'Unable to update item. Please try again.');
    } finally {
      setEditing(false);
    }
  };

  const deleteItemById = async (itemId) => {
    if (!itemId) return;

    setDeletingItemId(itemId);

    try {
      const response = await fetch(`https://bikribox-backend.onrender.com/api/items/delete/${itemId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete item');

      await fetchStock(false);
    } catch {
      Alert.alert('Error', 'Unable to delete item. Please try again.');
    } finally {
      setDeletingItemId(null);
    }
  };

  const handleDeletePress = (itemId) => {
    Alert.alert('Delete Item', 'Are you sure you want to delete this item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteItemById(itemId),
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
      <LinearGradient
        colors={['#00A8E8', '#0077CC']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.topPanel}
      >
        <Text style={styles.greetingText}>Hello, Admin 👋</Text>
        <Text style={styles.screenTitle}>Stock Overview</Text>
      </LinearGradient>

      <View style={styles.searchBar}>
        <MaterialCommunityIcons name="magnify" size={20} color={COLORS.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by model or category"
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={groupedItems}
        keyExtractor={(item) => item.categoryName}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.emptyText}>No stock data available.</Text>}
        renderItem={({ item: categoryGroup }) => {
          const isExpanded = !!expandedCategories[categoryGroup.categoryName];
          const totalQuantity = categoryGroup.items.reduce(
            (sum, entry) => sum + Number(entry.stockQuantity || 0),
            0
          );
          const lowStock = totalQuantity < 5;

          return (
            <Animatable.View animation="fadeInUp" duration={600} delay={100}>
              <AppCard style={styles.categoryCard}>
              <ScalePressable
                style={styles.categoryHeader}
                onPress={() => toggleCategory(categoryGroup.categoryName)}
              >
                <View style={styles.categoryLeft}>
                  <View style={styles.iconBadge}>
                    <MaterialCommunityIcons
                      name={CATEGORY_ICONS[categoryGroup.categoryName] || 'shape-outline'}
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <View>
                    <Text style={styles.categoryTitle}>{categoryGroup.categoryName}</Text>
                    <Text style={styles.categoryMeta}>
                      {categoryGroup.items.length} models · {totalQuantity} qty
                    </Text>
                  </View>
                </View>

                <View style={styles.categoryRight}>
                  {lowStock && <Text style={styles.lowStockBadge}>Low</Text>}
                  <MaterialCommunityIcons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={COLORS.textSecondary}
                  />
                </View>
              </ScalePressable>

              {isExpanded &&
                categoryGroup.items.map((item, index) => (
                  <Animatable.View
                    key={item._id || `${item.modelName}-${index}`}
                    animation="fadeInUp"
                    duration={600}
                    delay={120 + index * 60}
                  >
                    <View style={styles.itemCard}>
                      <Text style={styles.itemTitle}>{item.modelName}</Text>
                      <Text style={styles.itemMeta}>Price ₹{Number(item.sellingPrice || 0).toFixed(2)}</Text>
                      <Text style={styles.itemMeta}>Stock {item.stockQuantity}</Text>

                      <View style={styles.actionRow}>
                        <ScalePressable
                          style={[
                            styles.actionButton,
                            styles.sellButton,
                            item.stockQuantity <= 0 && styles.outOfStockButton,
                          ]}
                          onPress={() => openSellModal(item)}
                          disabled={item.stockQuantity <= 0 || selling}
                        >
                          <Text style={styles.actionText}>
                            {item.stockQuantity <= 0 ? 'Out' : 'Sell'}
                          </Text>
                        </ScalePressable>

                        <ScalePressable
                          style={[styles.actionButton, styles.editButton]}
                          onPress={() => openEditModal(item)}
                          disabled={editing || deletingItemId === item._id}
                        >
                          <Text style={styles.actionText}>Edit</Text>
                        </ScalePressable>

                        <ScalePressable
                          style={[styles.actionButton, styles.deleteButton]}
                          onPress={() => handleDeletePress(item._id)}
                          disabled={deletingItemId === item._id || editing}
                        >
                          {deletingItemId === item._id ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <Text style={styles.actionText}>Delete</Text>
                          )}
                        </ScalePressable>
                      </View>
                    </View>
                  </Animatable.View>
                ))}
              </AppCard>
            </Animatable.View>
          );
        }}
      />

      <ScalePressable style={styles.extendedFab} onPress={() => setAddItemModalVisible(true)}>
        <LinearGradient
          colors={['#00A8E8', '#0077CC']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.extendedFabInner}
        >
          <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
          <Text style={styles.extendedFabText}>Add Item</Text>
        </LinearGradient>
      </ScalePressable>

      <Modal visible={addItemModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Item</Text>

            {Object.keys(form).map((field) => (
              <TextInput
                key={field}
                style={styles.input}
                placeholder={field.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                keyboardType={field.includes('Price') || field.includes('Quantity') ? 'numeric' : 'default'}
                value={form[field]}
                onChangeText={(value) => setForm((prev) => ({ ...prev, [field]: value }))}
              />
            ))}

            <View style={styles.modalButtonsRow}>
              <Pressable style={styles.secondaryBtn} onPress={() => setAddItemModalVisible(false)}>
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primaryBtn} onPress={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Save</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={sellModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirm Sale</Text>
            <Text style={styles.modalSubtitle}>{selectedItem?.modelName || 'Selected Item'}</Text>

            <TextInput
              style={styles.input}
              placeholder="Actual Selling Price"
              keyboardType="numeric"
              value={enteredSellingPrice}
              onChangeText={setEnteredSellingPrice}
            />

            <View style={styles.modalButtonsRow}>
              <Pressable style={styles.secondaryBtn} onPress={closeSellModal}>
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.primaryBtn, styles.successBtn]} onPress={handleConfirmSale}>
                {selling ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Confirm</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Item</Text>

            {Object.keys(editForm).map((field) => (
              <TextInput
                key={field}
                style={styles.input}
                placeholder={field.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                keyboardType={field.includes('Price') || field.includes('Quantity') ? 'numeric' : 'default'}
                value={editForm[field]}
                onChangeText={(value) => setEditForm((prev) => ({ ...prev, [field]: value }))}
              />
            ))}

            <View style={styles.modalButtonsRow}>
              <Pressable style={styles.secondaryBtn} onPress={closeEditModal}>
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primaryBtn} onPress={handleSaveEdit} disabled={editing}>
                {editing ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Update</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  },
  topPanel: {
    paddingTop: (StatusBar.currentHeight || 0) + 18,
    paddingBottom: 26,
    paddingHorizontal: SPACING.sm,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: SPACING.sm,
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
  searchBar: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
    borderRadius: 12,
    borderWidth: 0,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    marginHorizontal: SPACING.sm,
    ...SHADOW,
  },
  searchInput: {
    flex: 1,
    height: 48,
    marginLeft: SPACING.xs,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: SPACING.sm,
    paddingBottom: 180,
    gap: SPACING.md,
  },
  categoryCard: {
    marginBottom: SPACING.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 0,
    ...SHADOW,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    backgroundColor: '#E6F7FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTitle: {
    ...TYPOGRAPHY.subHeading,
    color: COLORS.textPrimary,
  },
  categoryMeta: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  categoryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  lowStockBadge: {
    backgroundColor: '#FEE2E2',
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  itemCard: {
    marginTop: SPACING.md,
    borderRadius: 16,
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
    padding: SPACING.sm,
    ...SHADOW,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  itemMeta: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  actionRow: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  actionButton: {
    flex: 1,
    borderRadius: 25,
    paddingVertical: 10,
    alignItems: 'center',
  },
  sellButton: {
    backgroundColor: COLORS.success,
  },
  outOfStockButton: {
    backgroundColor: '#94A3B8',
  },
  editButton: {
    backgroundColor: COLORS.primary,
  },
  deleteButton: {
    backgroundColor: '#FF5A5F',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyText: {
    marginTop: SPACING.lg,
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  extendedFab: {
    position: 'absolute',
    right: SPACING.sm,
    bottom: 100,
    alignSelf: 'flex-start',
    ...SHADOW,
  },
  extendedFabInner: {
    borderRadius: 25,
    backgroundColor: '#00A8E8',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  extendedFabText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  modalTitle: {
    ...TYPOGRAPHY.subHeading,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  modalSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: '#BDE0FE',
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: 25,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  primaryBtn: {
    flex: 1,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  successBtn: {
    backgroundColor: COLORS.success,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
