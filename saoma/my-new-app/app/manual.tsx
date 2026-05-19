import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { insertBatchItem, getBatchItems, deleteBatchItem } from '../utils/storage';
import Toast from 'react-native-toast-message';

type OperationType = '入库' | '出库' | '调货';
type ProductType = '衣服' | '丝袜';

export default function ManualScreen() {
  const router = useRouter();
  const [operationType, setOperationType] = useState<OperationType>('出库');
  const [productType, setProductType] = useState<ProductType>('衣服');
  const [suffix, setSuffix] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [batchItems, setBatchItems] = useState<any[]>([]);

  // 每次进入页面时刷新批次列表
  useFocusEffect(
    useCallback(() => {
      loadBatch();
      return undefined;
    }, [])
  );

  const loadBatch = async () => {
    try {
      const items = await getBatchItems();
      setBatchItems(items);
    } catch (error) {
      console.error('加载批次失败:', error);
    }
  };

  const getFullCode = () => {
    const prefix = productType === '衣服' ? '200' : '300';
    return `${prefix}${suffix}`;
  };

  const handleAdd = async () => {
    if (!suffix.trim()) {
      Toast.show({
        type: 'info',
        text1: '请输入编号',
        position: 'top',
        visibilityTime: 1500,
      });
      return;
    }

    const fullCode = getFullCode();
    
    try {
      // 检查是否已存在相同编码
      const existingIndex = batchItems.findIndex(item => item.content === fullCode);
      
      if (existingIndex !== -1) {
        // 数量+1
        const existingItem = batchItems[existingIndex];
        const newQuantity = existingItem.quantity + quantity;
        
        await deleteBatchItem(existingItem.id);
        await insertBatchItem({ 
          ...existingItem, 
          quantity: newQuantity,
          scannedAt: new Date().toISOString()
        });
        
        Toast.show({
          type: 'success',
          text1: '已增加数量',
          text2: `${fullCode} +${quantity}`,
          position: 'top',
          visibilityTime: 1500,
        });
      } else {
        // 新增
        const newItem = {
          content: fullCode,
          format: 'manual',
          scannedAt: new Date().toISOString(),
          quantity: quantity,
          note: `${productType}`,
        };
        await insertBatchItem(newItem);
        Toast.show({
          type: 'success',
          text1: '添加成功',
          text2: `${fullCode} x ${quantity}`,
          position: 'top',
          visibilityTime: 1500,
        });
      }
      
      // 清空输入，准备下一条
      setSuffix('');
      setQuantity(1);
      // 刷新批次列表
      await loadBatch();
      
    } catch (error) {
      console.error('添加失败:', error);
      Toast.show({
        type: 'error',
        text1: '添加失败',
        position: 'top',
        visibilityTime: 1500,
      });
    }
  };

  const updateQuantity = async (id: number, delta: number) => {
    const item = batchItems.find(i => i.id === id);
    if (item) {
      const newQuantity = Math.max(1, item.quantity + delta);
      await deleteBatchItem(id);
      await insertBatchItem({ ...item, quantity: newQuantity });
      await loadBatch();
    }
  };

  const handleDeleteItem = async (id: number) => {
    await deleteBatchItem(id);
    await loadBatch();
  };

  // 返回扫码页面
  const goToScan = () => {
    router.push('/');
  };

  return (
    <View style={styles.container}>
      {/* 操作类型选择 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>操作类型</Text>
        <View style={styles.optionsRow}>
          <TouchableOpacity
            style={[styles.option, operationType === '入库' && styles.optionActive]}
            onPress={() => setOperationType('入库')}
          >
            <Text style={[styles.optionText, operationType === '入库' && styles.optionTextActive]}>入库</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.option, operationType === '出库' && styles.optionActive]}
            onPress={() => setOperationType('出库')}
          >
            <Text style={[styles.optionText, operationType === '出库' && styles.optionTextActive]}>出库</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.option, operationType === '调货' && styles.optionActive]}
            onPress={() => setOperationType('调货')}
          >
            <Text style={[styles.optionText, operationType === '调货' && styles.optionTextActive]}>调货</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 商品类型选择 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>商品类型</Text>
        <View style={styles.optionsRow}>
          <TouchableOpacity
            style={[styles.option, productType === '衣服' && styles.optionActive]}
            onPress={() => setProductType('衣服')}
          >
            <Text style={[styles.optionText, productType === '衣服' && styles.optionTextActive]}>衣服</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.option, productType === '丝袜' && styles.optionActive]}
            onPress={() => setProductType('丝袜')}
          >
            <Text style={[styles.optionText, productType === '丝袜' && styles.optionTextActive]}>丝袜</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 编码输入 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>编码后缀</Text>
        <View style={styles.codePreview}>
          <Text style={styles.codePrefix}>{productType === '衣服' ? '200' : '300'}</Text>
          <TextInput
            style={styles.codeInput}
            placeholder="输入编号"
            value={suffix}
            onChangeText={setSuffix}
            keyboardType="numeric"
          />
        </View>
        <Text style={styles.fullCodeTip}>完整编码：{getFullCode() || '等待输入'}</Text>
      </View>

      {/* 数量 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>数量</Text>
        <View style={styles.quantityRow}>
          <TouchableOpacity onPress={() => setQuantity(Math.max(1, quantity - 1))} style={styles.quantityBtn}>
            <Text style={styles.quantityBtnText}>-</Text>
          </TouchableOpacity>
          <Text style={styles.quantityValue}>{quantity}</Text>
          <TouchableOpacity onPress={() => setQuantity(quantity + 1)} style={styles.quantityBtn}>
            <Text style={styles.quantityBtnText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 添加按钮 */}
      <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
        <Text style={styles.addButtonText}>添加记录</Text>
      </TouchableOpacity>

      {/* 当前批次列表 - 显示与扫码页面共享的批次 */}
      <View style={styles.batchSection}>
        <Text style={styles.sectionTitle}>
          当前批次 ({batchItems.length} 条) - {operationType}
        </Text>
        <ScrollView style={styles.batchList} nestedScrollEnabled>
          {batchItems.map((item, idx) => (
            <View key={item.id} style={styles.batchItem}>
              <Text style={styles.batchIndex}>{idx + 1}.</Text>
              <View style={styles.batchContent}>
                <Text style={styles.batchContentText}>{item.content}</Text>
                <Text style={styles.batchFormat}>{item.format === 'manual' ? '手动录入' : item.format}</Text>
                {item.note ? <Text style={styles.batchNote}>{item.note}</Text> : null}
              </View>
              <View style={styles.batchActions}>
                <TouchableOpacity onPress={() => updateQuantity(item.id, -1)} style={styles.qtyBtn}>
                  <Text style={styles.qtyBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.batchQuantity}>{item.quantity}</Text>
                <TouchableOpacity onPress={() => updateQuantity(item.id, 1)} style={styles.qtyBtn}>
                  <Text style={styles.qtyBtnText}>+</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeleteItem(item.id)}>
                  <Text style={styles.deleteBtn}>删除</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          {batchItems.length === 0 && (
            <Text style={styles.emptyText}>暂无记录，请扫码或手动添加</Text>
          )}
        </ScrollView>
      </View>

      {/* 底部按钮 */}
      <View style={styles.bottomButtons}>
        <TouchableOpacity style={styles.scanButton} onPress={goToScan}>
          <Text style={styles.scanButtonText}>返回扫码页面</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  section: { backgroundColor: '#fff', borderRadius: 8, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  optionsRow: { flexDirection: 'row' },
  option: { flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 8, marginHorizontal: 4 },
  optionActive: { backgroundColor: '#007AFF' },
  optionText: { fontSize: 16, color: '#333' },
  optionTextActive: { color: '#fff' },
  codePreview: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ccc', borderRadius: 8, overflow: 'hidden' },
  codePrefix: { backgroundColor: '#f0f0f0', paddingHorizontal: 16, paddingVertical: 12, fontSize: 18, fontWeight: 'bold' },
  codeInput: { flex: 1, paddingHorizontal: 16, paddingVertical: 12, fontSize: 18 },
  fullCodeTip: { marginTop: 8, fontSize: 14, color: '#666' },
  quantityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  quantityBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
  quantityBtnText: { fontSize: 24, fontWeight: 'bold', color: '#007AFF' },
  quantityValue: { fontSize: 24, fontWeight: 'bold', marginHorizontal: 32, minWidth: 50, textAlign: 'center' },
  addButton: { backgroundColor: '#28a745', paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginBottom: 16 },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  batchSection: { flex: 1, backgroundColor: '#fff', borderRadius: 8, padding: 16, marginBottom: 16 },
  batchList: { maxHeight: 250 },
  batchItem: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  batchIndex: { width: 30, fontWeight: 'bold' },
  batchContent: { flex: 1 },
  batchContentText: { fontSize: 14 },
  batchFormat: { fontSize: 11, color: '#888' },
  batchNote: { fontSize: 12, color: '#666' },
  batchActions: { flexDirection: 'row', alignItems: 'center' },
  qtyBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center', marginHorizontal: 4 },
  qtyBtnText: { fontSize: 18, fontWeight: 'bold', color: '#007AFF' },
  batchQuantity: { width: 30, textAlign: 'center', fontSize: 16 },
  deleteBtn: { color: '#ff3b30', marginLeft: 12, fontSize: 14 },
  emptyText: { textAlign: 'center', color: '#999', paddingVertical: 20 },
  bottomButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  scanButton: { flex: 1, backgroundColor: '#007AFF', paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
  scanButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});