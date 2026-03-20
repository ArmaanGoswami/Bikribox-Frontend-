import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  Switch,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';
import { COLORS, SHADOW, SPACING } from '../constants/designSystem';

const SETTINGS_OPTIONS = [
  { key: 'shop', label: 'Shop Details', icon: 'storefront-outline' },
  { key: 'theme', label: 'Theme Settings', icon: 'palette-outline' },
  { key: 'backup', label: 'Backup Data', icon: 'cloud-upload-outline' },
];

export default function ProfileScreen() {
  const [profileName, setProfileName] = useState('Armaan');
  const [profileEmail, setProfileEmail] = useState('armaangoswami00@gmail.com');
  const [editVisible, setEditVisible] = useState(false);
  const [nameInput, setNameInput] = useState('Armaan');
  const [emailInput, setEmailInput] = useState('armaangoswami00@gmail.com');
  const [shopModalVisible, setShopModalVisible] = useState(false);
  const [themeModalVisible, setThemeModalVisible] = useState(false);
  const [shopDetails, setShopDetails] = useState({
    shopName: 'Armaan Mobile Store',
    phone: '+91 98765 43210',
    address: 'Main Market, Jaipur',
  });
  const [shopForm, setShopForm] = useState(shopDetails);
  const [themeSettings, setThemeSettings] = useState({
    parrotHighlights: true,
    cardGlow: true,
  });

  const onOptionPress = (label) => {
    if (label === 'Shop Details') {
      setShopForm(shopDetails);
      setShopModalVisible(true);
      return;
    }

    if (label === 'Theme Settings') {
      setThemeModalVisible(true);
      return;
    }

    if (label === 'Backup Data') {
      handleBackupData();
      return;
    }

    Alert.alert(label, `${label} selected.`);
  };

  const handleBackupData = async () => {
    try {
      const payload = {
        profile: {
          name: profileName,
          email: profileEmail,
        },
        shopDetails,
        themeSettings,
        exportedAt: new Date().toISOString(),
      };

      await Share.share({
        title: 'Inventory App Backup',
        message: `Inventory Backup\n\n${JSON.stringify(payload, null, 2)}`,
      });
    } catch {
      Alert.alert('Error', 'Backup share nahi ho paaya. Please try again.');
    }
  };

  const openEditModal = () => {
    setNameInput(profileName);
    setEmailInput(profileEmail);
    setEditVisible(true);
  };

  const handleSaveProfile = () => {
    const cleanName = nameInput.trim();
    const cleanEmail = emailInput.trim();

    if (!cleanName || !cleanEmail) {
      Alert.alert('Missing details', 'Name aur email dono required hain.');
      return;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(cleanEmail)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    setProfileName(cleanName);
    setProfileEmail(cleanEmail);
    setEditVisible(false);
  };

  const handleSaveShopDetails = () => {
    const cleanShopName = shopForm.shopName.trim();
    const cleanPhone = shopForm.phone.trim();
    const cleanAddress = shopForm.address.trim();

    if (!cleanShopName || !cleanPhone || !cleanAddress) {
      Alert.alert('Missing details', 'Shop name, phone aur address required hain.');
      return;
    }

    setShopDetails({
      shopName: cleanShopName,
      phone: cleanPhone,
      address: cleanAddress,
    });
    setShopModalVisible(false);
  };

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={themeSettings.parrotHighlights ? ['#00A8E8', '#0094D8'] : ['#00A8E8', '#0077CC']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.topPanel}
      >
        <Text style={styles.greetingText}>Hello, Admin 👋</Text>
        <Text style={styles.screenTitle}>My Profile</Text>
      </LinearGradient>

      <Animatable.View animation="fadeInUp" duration={600} style={styles.contentWrap}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatarCircle}>
            <MaterialCommunityIcons name="account" size={52} color="#00A8E8" />
          </View>
        </View>

        <Text style={styles.nameText}>{profileName}</Text>
        <Text style={styles.emailText}>{profileEmail}</Text>

        <Pressable style={styles.editProfileButton} onPress={openEditModal}>
          <MaterialCommunityIcons name="account-edit-outline" size={18} color="#FFFFFF" />
          <Text style={styles.editProfileText}>Edit Profile</Text>
        </Pressable>

        <View style={[styles.shopPreviewCard, !themeSettings.cardGlow && styles.shopPreviewCardFlat]}>
          <View style={styles.shopPreviewTitleRow}>
            <MaterialCommunityIcons name="storefront-outline" size={18} color={COLORS.primary} />
            <Text style={styles.shopPreviewTitle}>Shop Snapshot</Text>
          </View>
          <Text style={styles.shopPreviewText}>{shopDetails.shopName}</Text>
          <Text style={styles.shopPreviewMeta}>{shopDetails.phone}</Text>
          <Text style={styles.shopPreviewMeta}>{shopDetails.address}</Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.menuContainer}
        >
          {SETTINGS_OPTIONS.map((item) => (
            <Pressable
              key={item.key}
              style={[styles.menuCard, !themeSettings.cardGlow && styles.menuCardFlat]}
              onPress={() => onOptionPress(item.label)}
            >
              <View style={styles.menuLeft}>
                <View style={styles.menuIconBadge}>
                  <MaterialCommunityIcons name={item.icon} size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.menuText}>{item.label}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#8AA2B6" />
            </Pressable>
          ))}

          <Pressable style={styles.logoutButton} onPress={() => onOptionPress('Log Out')}>
            <MaterialCommunityIcons name="logout" size={18} color="#FFFFFF" />
            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>
        </ScrollView>
      </Animatable.View>

      <Modal visible={editVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profile</Text>

            <TextInput
              style={styles.input}
              placeholder="Name"
              value={nameInput}
              onChangeText={setNameInput}
              placeholderTextColor="#9AA8B6"
            />

            <TextInput
              style={styles.input}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={emailInput}
              onChangeText={setEmailInput}
              placeholderTextColor="#9AA8B6"
            />

            <View style={styles.modalActionRow}>
              <Pressable style={styles.cancelBtn} onPress={() => setEditVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={handleSaveProfile}>
                <Text style={styles.saveBtnText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={shopModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Shop Details</Text>

            <TextInput
              style={styles.input}
              placeholder="Shop Name"
              value={shopForm.shopName}
              onChangeText={(value) => setShopForm((prev) => ({ ...prev, shopName: value }))}
              placeholderTextColor="#9AA8B6"
            />

            <TextInput
              style={styles.input}
              placeholder="Phone"
              keyboardType="phone-pad"
              value={shopForm.phone}
              onChangeText={(value) => setShopForm((prev) => ({ ...prev, phone: value }))}
              placeholderTextColor="#9AA8B6"
            />

            <TextInput
              style={styles.input}
              placeholder="Address"
              value={shopForm.address}
              onChangeText={(value) => setShopForm((prev) => ({ ...prev, address: value }))}
              placeholderTextColor="#9AA8B6"
            />

            <View style={styles.modalActionRow}>
              <Pressable style={styles.cancelBtn} onPress={() => setShopModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={handleSaveShopDetails}>
                <Text style={styles.saveBtnText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={themeModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Theme Settings</Text>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Parrot highlights</Text>
              <Switch
                value={themeSettings.parrotHighlights}
                onValueChange={(value) =>
                  setThemeSettings((prev) => ({ ...prev, parrotHighlights: value }))
                }
                trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                thumbColor={themeSettings.parrotHighlights ? '#5DD016' : '#F8FAFC'}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Card glow effect</Text>
              <Switch
                value={themeSettings.cardGlow}
                onValueChange={(value) =>
                  setThemeSettings((prev) => ({ ...prev, cardGlow: value }))
                }
                trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                thumbColor={themeSettings.cardGlow ? '#00A8E8' : '#F8FAFC'}
              />
            </View>

            <Pressable style={styles.saveBtnSingle} onPress={() => setThemeModalVisible(false)}>
              <Text style={styles.saveBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F0F8FF',
  },
  topPanel: {
    paddingTop: (StatusBar.currentHeight || 0) + 18,
    paddingBottom: 26,
    paddingHorizontal: SPACING.sm,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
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
  contentWrap: {
    flex: 1,
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.md,
  },
  avatarWrap: {
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  avatarCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  nameText: {
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '900',
    color: '#1B263B',
  },
  emailText: {
    marginTop: 4,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#7A8A9A',
  },
  editProfileButton: {
    marginTop: SPACING.sm,
    alignSelf: 'center',
    backgroundColor: '#00A8E8',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...SHADOW,
  },
  editProfileText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  menuContainer: {
    paddingTop: SPACING.md,
    paddingBottom: 120,
    gap: SPACING.sm,
  },
  shopPreviewCard: {
    marginTop: SPACING.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...SHADOW,
  },
  shopPreviewCardFlat: {
    shadowOpacity: 0,
    elevation: 0,
  },
  shopPreviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  shopPreviewTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1B263B',
  },
  shopPreviewText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1B263B',
  },
  shopPreviewMeta: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: '#7A8A9A',
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOW,
  },
  menuCardFlat: {
    shadowOpacity: 0,
    elevation: 0,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E6F7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1B263B',
  },
  logoutButton: {
    marginTop: SPACING.sm,
    backgroundColor: '#FF5A5F',
    borderRadius: 25,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    ...SHADOW,
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1B263B',
    marginBottom: SPACING.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: '#BDE0FE',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#1B263B',
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  modalActionRow: {
    marginTop: SPACING.xs,
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  cancelBtnText: {
    color: '#1B263B',
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: '#00A8E8',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  saveBtnSingle: {
    marginTop: SPACING.sm,
    backgroundColor: '#00A8E8',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BDE0FE',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: SPACING.xs,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1B263B',
  },
});