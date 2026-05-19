import React, { useState, useEffect } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'selected_warehouse';

export default function TabLayout() {
  const [warehouse, setWarehouse] = useState('zhenjiangsi');
  const [showDropdown, setShowDropdown] = useState(false);

  // 加载保存的仓库选择
  useEffect(() => {
    const loadWarehouse = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === 'zhenjiangsi' || saved === 'dinsheng') {
          setWarehouse(saved);
        }
      } catch (error) {
        console.error('加载仓库失败:', error);
      }
    };
    loadWarehouse();
  }, []);

  // 切换仓库
  const handleSelectWarehouse = async (code: string) => {
    setWarehouse(code);
    setShowDropdown(false);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, code);
      Toast.show({
        type: 'success',
        text1: '仓库已切换',
        text2: code,
        position: 'top',
        visibilityTime: 1000,
      });
    } catch (error) {
      console.error('保存仓库失败:', error);
    }
  };

  return (
    <>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#007AFF',
          tabBarInactiveTintColor: 'gray',
          headerStyle: { backgroundColor: '#007AFF' },
          headerTintColor: '#fff',
          headerRight: () => (
            <View style={styles.warehouseContainer}>
              <TouchableOpacity
                style={styles.warehouseButton}
                onPress={() => setShowDropdown(!showDropdown)}
              >
                <Text style={styles.warehouseButtonText}>{warehouse}</Text>
                <Ionicons name="chevron-down" size={16} color="#fff" />
              </TouchableOpacity>
              {showDropdown && (
                <View style={styles.dropdown}>
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => handleSelectWarehouse('zhenjiangsi')}
                  >
                    <Text style={styles.dropdownText}>zhenjiangsi</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => handleSelectWarehouse('dinsheng')}
                  >
                    <Text style={styles.dropdownText}>dinsheng</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: '扫码',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons name={focused ? 'scan' : 'scan-outline'} size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="manual"
          options={{
            title: '手动录入',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons name={focused ? 'create' : 'create-outline'} size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: '记录',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons name={focused ? 'list' : 'list-outline'} size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="export"
          options={{
            title: '导出',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons name={focused ? 'download' : 'download-outline'} size={size} color={color} />
            ),
          }}
        />
      </Tabs>
      <Toast />
    </>
  );
}

const styles = StyleSheet.create({
  warehouseContainer: {
    marginRight: 16,
    position: 'relative',
    zIndex: 999,
  },
  warehouseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  warehouseButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 4,
  },
  dropdown: {
    position: 'absolute',
    top: 40,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    minWidth: 120,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  dropdownText: {
    color: '#333',
    fontSize: 14,
  },
});