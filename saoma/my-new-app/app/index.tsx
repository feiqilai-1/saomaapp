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
import { CameraView, useCameraPermissions } from 'expo-camera';
import { initDatabase, insertBatchItem, getBatchItems, deleteBatchItem, clearBatchItems, commitBatch, hasRecords } from '../utils/storage';
import Toast from 'react-native-toast-message';
import { useRouter, useFocusEffect } from 'expo-router';

type OperationType = '入库' | '出库' | '调货';

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [batchItems, setBatchItems] = useState<any[]>([]);
  const [autoSaveRemaining, setAutoSaveRemaining] = useState<string | null>(null);
  const [operationType, setOperationType] = useState<OperationType>('出库');
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const firstScanTime = useRef<Date | null>(null);
  const isProcessing = useRef(false); // 防重复添加
  const [isScanning, setIsScanning] = useState(false); // 扫码窗口开启标志
  const scanTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [hasShownClearWarning, setHasShownClearWarning] = useState(false);

  // 加载批次数据
  const loadBatchFromDB = async () => {
    const items = await getBatchItems();
    setBatchItems(items);
    if (items.length > 0) {
      const firstTime = new Date(Math.min(...items.map((i: any) => new Date(i.scannedAt).getTime())));
      firstScanTime.current = firstTime;
      startAutoSaveTimer();
    }
  };

  // 启动20分钟自动保存倒计时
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

  // 初始化
  useEffect(() => {
    initDatabase();
    loadBatchFromDB();
    return () => {
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
    };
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
  useFocusEffect(
    useCallback(() => {
      loadBatchFromDB();
      return undefined;
    }, [])
  );

  // 手动触发扫码：点击相机画面，开启一个短暂的扫码窗口
  const handleCameraPress = () => {
    if (isScanning) return; // 已经在扫码过程中，忽略
    if (isProcessing.current) return; // 正在处理添加数据，忽略

    // 开启扫码窗口
    setIsScanning(true);
    Vibration.vibrate(50); // 轻触震动，提示开启扫描

    // 设置超时，如果2秒内没扫到码，自动关闭扫码窗口
    if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
    scanTimeoutRef.current = setTimeout(() => {
      if (isScanning) {
        setIsScanning(false);
        // 可选：提示用户未扫到码，请重新点击
        Toast.show({
          type: 'info',
          text1: '未识别到条码',
          text2: '请重新点击画面扫码',
          position: 'top',
          visibilityTime: 1500,
        });
      }
    }, 2000);
  };

  // 扫码回调（只会在 isScanning 为 true 时生效）
  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    if (!isScanning) return; // 不在扫码窗口期，忽略（安全措施）

    // 扫到码了，立即关闭扫码窗口，停止识别
    setIsScanning(false);
    if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);

    // 避免重复处理
    if (isProcessing.current) return;
    isProcessing.current = true;

    // 震动反馈
    Vibration.vibrate(100);

    // 添加数据
    addToBatch(data, type);

    // 重置处理锁（给一些时间让添加完成）
    setTimeout(() => {
      isProcessing.current = false;
    }, 500);
  };

  // 添加数据到批次（合并相同条码）
  const addToBatch = async (content: string, format: string) => {
    const existingIndex = batchItems.findIndex(item => item.content === content);

    if (existingIndex !== -1) {
      // 已存在，数量+1，移到最前面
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
      // 新码，添加到最前面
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

  // 更新批次项数量
  const updateQuantity = async (id: number, newQuantity: number) => {
    if (newQuantity < 1) newQuantity = 1;

    const item = batchItems.find(i => i.id === id);
    if (item) {
      await deleteBatchItem(id);
      await insertBatchItem({ ...item, quantity: newQuantity });
      setBatchItems(prev => prev.map(i => i.id === id ? { ...i, quantity: newQuantity } : i));
    }
  };

  // 删除批次项
  const handleDeleteItem = async (id: number) => {
    await deleteBatchItem(id);
    setBatchItems(prev => prev.filter(item => item.id !== id));
    if (batchItems.length <= 1) {
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
      firstScanTime.current = null;
      setAutoSaveRemaining(null);
    }
  };

  // 清空当前批次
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

  // 保存当前批次
  const handleCommitBatch = async () => {
    if (batchItems.length === 0) return;

    const savedCount = batchItems.length;
    await commitBatch(operationType);
    setBatchItems([]);
    if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
    firstScanTime.current = null;
    setAutoSaveRemaining(null);

    Toast.show({
      type: 'success',
      text1: '保存成功',
      text2: `已保存 ${savedCount} 条记录 (${operationType})`,
      position: 'top',
      visibilityTime: 2000,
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

      {/* 相机取景区 - 点击触发扫码 */}
      <TouchableOpacity
        style={styles.cameraContainer}
        activeOpacity={1}
        onPress={handleCameraPress}
      >
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={isScanning ? handleBarCodeScanned : undefined}
        />
        {/* 扫码状态提示 */}
        <View style={styles.scanOverlay}>
          <Text style={styles.scanHintText}>
            {isScanning ? '识别中...' : '点击画面扫码'}
          </Text>
        </View>
        {autoSaveRemaining && (
          <View style={styles.timerBadge}>
            <Text style={styles.timerText}>{autoSaveRemaining} 后自动保存</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* 当前批次列表 */}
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
  cameraContainer: {
    height: 300,
    position: 'relative',
    backgroundColor: '#000',
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanHintText: {
    marginTop: 8,
    color: '#00FF00',
    fontSize: 14,
    fontWeight: 'bold',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    overflow: 'hidden',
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