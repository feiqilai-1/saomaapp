import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Vibration,
} from 'react-native';
// 在文件顶部添加
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { 
  initDatabase, 
  insertBatchItem, 
  getBatchItems, 
  deleteBatchItem, 
  clearBatchItems, 
  commitBatch,
  hasRecords  // 添加这个导入
} from '../utils/storage';
import Toast from 'react-native-toast-message';
import { useRouter, useFocusEffect } from 'expo-router';

type OperationType = '入库' | '出库' | '调货';

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [batchItems, setBatchItems] = useState<any[]>([]);
  const [autoSaveRemaining, setAutoSaveRemaining] = useState<string | null>(null);
  const [operationType, setOperationType] = useState<OperationType>('出库');
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const firstScanTime = useRef<Date | null>(null);
  const isProcessing = useRef(false);

  // 在组件中添加状态
  const [warehouseCode, setWarehouseCode] = useState('zhenjiangsi');
  const [hasShownClearWarning, setHasShownClearWarning] = useState(false);

  // 加载仓库选择
  useEffect(() => {
    const loadWarehouse = async () => {
      try {
        const saved = await AsyncStorage.getItem('selected_warehouse');
        if (saved === 'zhenjiangsi' || saved === 'dinsheng') {
          setWarehouseCode(saved);
        }
      } catch (error) { }
    };
    loadWarehouse();
  }, []);

  // 检查是否有未清空数据（只提醒一次）
  useEffect(() => {
    const checkRecords = async () => {
      const hasData = await hasRecords();
      if (hasData && !hasShownClearWarning) {
        setHasShownClearWarning(true);
        Toast.show({
          type: 'info',
          text1: '提示',
          text2: '历史记录中还有数据，请在"记录"页面手动清空',
          position: 'top',
          visibilityTime: 3000,
        });
      }
    };
    checkRecords();
  }, [hasShownClearWarning]);

  useEffect(() => {
    let isMounted = true;

    const setup = async () => {
      try {
        await initDatabase();
        if (isMounted) {
          await loadBatchFromDB();
        }
      } catch (error) {
        console.error('初始化失败:', error);
        if (isMounted) {
          Alert.alert('初始化失败', '请重启应用');
        }
      }
    };

    setup();

    return () => {
      isMounted = false;
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBatchFromDB();
      return undefined;  // 可选，但明确返回
    }, [])
  );

  const loadBatchFromDB = async () => {
    const items = await getBatchItems();
    setBatchItems(items);
    if (items.length > 0) {
      const firstTime = new Date(Math.min(...items.map((i: any) => new Date(i.scannedAt).getTime())));
      firstScanTime.current = firstTime;
      startAutoSaveTimer();
    }
  };

  const startAutoSaveTimer = () => {
    if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
    if (!firstScanTime.current) return;

    const updateRemaining = () => {
      const elapsed = (Date.now() - firstScanTime.current!.getTime()) / 1000;
      const remaining = 20 * 60 - elapsed;
      if (remaining <= 0) {
        handleCommitBatch();
        setAutoSaveRemaining(null);
      } else {
        const minutes = Math.floor(remaining / 60);
        const seconds = Math.floor(remaining % 60);
        setAutoSaveRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
      }
    };

    updateRemaining();
    autoSaveTimer.current = setInterval(updateRemaining, 1000);
  };

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    if (isProcessing.current) return;

    isProcessing.current = true;
    Vibration.vibrate(50);

    addToBatch(data, type);

    setTimeout(() => {
      isProcessing.current = false;
    }, 1000);
  };

  const addToBatch = async (content: string, format: string) => {
    const existingIndex = batchItems.findIndex(item => item.content === content);

    if (existingIndex !== -1) {
      const existingItem = batchItems[existingIndex];
      const newQuantity = existingItem.quantity + 1;

      await deleteBatchItem(existingItem.id);
      const newId = await insertBatchItem({
        ...existingItem,
        quantity: newQuantity,
        scannedAt: new Date().toISOString()
      });

      const updatedItem = {
        ...existingItem,
        id: newId,
        quantity: newQuantity,
        scannedAt: new Date().toISOString()
      };

      setBatchItems([updatedItem, ...batchItems.filter((_, idx) => idx !== existingIndex)]);

      if (firstScanTime.current === null) {
        firstScanTime.current = new Date();
        startAutoSaveTimer();
      }
    } else {
      const newItem = {
        content,
        format,
        scannedAt: new Date().toISOString(),
        quantity: 1,
        note: '',
      };
      const id = await insertBatchItem(newItem);
      setBatchItems(prev => [{ ...newItem, id }, ...prev]);

      if (firstScanTime.current === null) {
        firstScanTime.current = new Date();
        startAutoSaveTimer();
      }
    }
  };

  const updateQuantity = async (id: number, newQuantity: number) => {
    if (newQuantity < 1) newQuantity = 1;

    const item = batchItems.find(i => i.id === id);
    if (item) {
      await deleteBatchItem(id);
      await insertBatchItem({ ...item, quantity: newQuantity });
      setBatchItems(prev => prev.map(i => i.id === id ? { ...i, quantity: newQuantity } : i));
    }
  };

  const handleDeleteItem = async (id: number) => {
    await deleteBatchItem(id);
    setBatchItems(prev => prev.filter(item => item.id !== id));
    if (batchItems.length <= 1) {
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
      firstScanTime.current = null;
      setAutoSaveRemaining(null);
    }
  };

  const clearBatch = async () => {
    Alert.alert('清空批次', '确定要清空当前批次的所有扫码吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定', style: 'destructive',
        onPress: async () => {
          await clearBatchItems();
          setBatchItems([]);
          if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
          firstScanTime.current = null;
          setAutoSaveRemaining(null);
        }
      }
    ]);
  };

// 修改 handleCommitBatch
const handleCommitBatch = async () => {
  if (batchItems.length === 0) return;
  
  const savedCount = batchItems.length;
  await commitBatch(operationType, warehouseCode);
  setBatchItems([]);
  if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
  firstScanTime.current = null;
  setAutoSaveRemaining(null);
  
  Toast.show({
    type: 'success',
    text1: '保存成功',
    text2: `已保存 ${savedCount} 条记录 (${operationType})`,
    position: 'top',
    visibilityTime: 1500,
  });
};

  if (!permission) {
    return <View style={styles.container}><Text>请求相机权限中...</Text></View>;
  }
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text>需要相机权限才能扫码</Text>
        <TouchableOpacity onPress={requestPermission}><Text>授予权限</Text></TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 操作类型选择器 */}
      <View style={styles.operationBar}>
        <Text style={styles.operationLabel}>操作类型：</Text>
        <View style={styles.operationOptions}>
          <TouchableOpacity
            style={[styles.operationOption, operationType === '入库' && styles.operationOptionActive]}
            onPress={() => setOperationType('入库')}
          >
            <Text style={[styles.operationOptionText, operationType === '入库' && styles.operationOptionTextActive]}>入库</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.operationOption, operationType === '出库' && styles.operationOptionActive]}
            onPress={() => setOperationType('出库')}
          >
            <Text style={[styles.operationOptionText, operationType === '出库' && styles.operationOptionTextActive]}>出库</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.operationOption, operationType === '调货' && styles.operationOptionActive]}
            onPress={() => setOperationType('调货')}
          >
            <Text style={[styles.operationOptionText, operationType === '调货' && styles.operationOptionTextActive]}>调货</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.cameraContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            interval: 500,
          }}
        />
        <View style={styles.scanRegionOverlay}>
          <View style={styles.scanRegion} />
          <Text style={styles.scanRegionText}>将条码对准框内</Text>
        </View>
        {autoSaveRemaining && (
          <View style={styles.timerBadge}>
            <Text style={styles.timerText}>{autoSaveRemaining} 后自动保存</Text>
          </View>
        )}
      </View>

      <View style={styles.batchContainer}>
        <Text style={styles.batchTitle}>
          当前批次 ({batchItems.length} 条) - {operationType}
        </Text>
        <ScrollView style={styles.batchList}>
          {batchItems.map((item, idx) => (
            <View key={item.id} style={styles.batchItem}>
              <Text style={styles.batchIndex}>{idx + 1}.</Text>
              <View style={styles.batchContent}>
                <Text numberOfLines={1} style={styles.batchContentText}>{item.content}</Text>
                <Text style={styles.batchFormat}>{item.format}</Text>
              </View>
              <View style={styles.batchActions}>
                <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity - 1)}>
                  <Text style={styles.batchQuantityBtn}>-</Text>
                </TouchableOpacity>
                <Text style={styles.batchQuantity}>{item.quantity}</Text>
                <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity + 1)}>
                  <Text style={styles.batchQuantityBtn}>+</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeleteItem(item.id)}>
                  <Text style={styles.batchDeleteBtn}>删除</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
        <View style={styles.batchButtons}>
          <TouchableOpacity style={styles.commitButton} onPress={handleCommitBatch}>
            <Text style={styles.commitButtonText}>立即保存本批次</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.clearButton} onPress={clearBatch}>
            <Text style={styles.clearButtonText}>清空批次</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  operationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  operationLabel: { fontSize: 14, fontWeight: 'bold', marginRight: 12 },
  operationOptions: { flexDirection: 'row', flex: 1 },
  operationOption: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#f0f0f0',
  },
  operationOptionActive: { backgroundColor: '#007AFF' },
  operationOptionText: { fontSize: 14, color: '#333' },
  operationOptionTextActive: { color: '#fff' },
  manualButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  manualButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  cameraContainer: { height: 300, position: 'relative' },
  scanRegionOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanRegion: {
    width: 220,
    height: 150,
    borderWidth: 2,
    borderColor: '#00FF00',
    backgroundColor: 'rgba(0, 255, 0, 0.05)',
    borderRadius: 12,
  },
  scanRegionText: {
    marginTop: 8,
    color: '#00FF00',
    fontSize: 12,
    fontWeight: 'bold',
  },
  timerBadge: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.7)', padding: 8, borderRadius: 8 },
  timerText: { color: '#fff', fontSize: 12 },
  batchContainer: { flex: 1, backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 12, borderRadius: 8, elevation: 2, overflow: 'hidden' },
  batchTitle: { padding: 12, fontWeight: 'bold', borderBottomWidth: 1, borderBottomColor: '#eee' },
  batchList: { flex: 1 },
  batchItem: { flexDirection: 'row', padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  batchIndex: { width: 30, fontWeight: 'bold' },
  batchContent: { flex: 1 },
  batchContentText: { fontSize: 14 },
  batchFormat: { fontSize: 10, color: '#888', marginTop: 2 },
  batchActions: { flexDirection: 'row', alignItems: 'center' },
  batchQuantityBtn: { fontSize: 18, paddingHorizontal: 8, color: '#007AFF' },
  batchQuantity: { width: 30, textAlign: 'center' },
  batchDeleteBtn: { color: '#ff3b30', marginLeft: 12 },
  batchButtons: { flexDirection: 'row', padding: 12, borderTopWidth: 1, borderTopColor: '#eee' },
  commitButton: { flex: 1, backgroundColor: '#007AFF', padding: 12, borderRadius: 8, marginRight: 6, alignItems: 'center' },
  commitButtonText: { color: '#fff', fontWeight: 'bold' },
  clearButton: { flex: 1, backgroundColor: '#e0e0e0', padding: 12, borderRadius: 8, marginLeft: 6, alignItems: 'center' },
  clearButtonText: { color: '#333' },
});