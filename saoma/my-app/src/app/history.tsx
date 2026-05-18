import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  SectionList,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { 
  getRecordsGroupedByBatch, 
  deleteRecord, 
  updateRecordNote, 
  clearAllRecords, 
  hasRecords 
} from '../utils/storage';
import Toast from 'react-native-toast-message';

export default function HistoryScreen() {
  const [sections, setSections] = useState<any[]>([]);
  const [searchText, setSearchText] = useState('');

  const loadRecords = async () => {
    try {
      const grouped = await getRecordsGroupedByBatch();
      const formattedSections = (grouped || []).map(section => ({
        title: `批次 ${section.batchId.slice(-8)} (${section.operationType})`,
        batchTime: section.batchTime,
        operationType: section.operationType,
        warehouseCode: section.warehouseCode,
        count: section.count,
        data: section.records,
      }));
      setSections(formattedSections);
    } catch (error) {
      console.error('加载记录失败:', error);
      setSections([]);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, [])
  );

  const handleDelete = async (id: number, content: string) => {
    Alert.alert(
      '删除记录',
      `确定要删除 "${content.substring(0, 30)}..." 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            await deleteRecord(id);
            loadRecords();
            Toast.show({
              type: 'success',
              text1: '删除成功',
              position: 'top',
              visibilityTime: 1000,
            });
          }
        }
      ]
    );
  };

  // 清空全部数据
  const handleClearAll = async () => {
    const hasData = await hasRecords();
    if (!hasData) {
      Toast.show({
        type: 'info',
        text1: '暂无数据',
        position: 'top',
        visibilityTime: 1000,
      });
      return;
    }

    Alert.alert(
      '清空全部数据',
      '确定要清空所有历史记录吗？此操作不可恢复！',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清空',
          style: 'destructive',
          onPress: async () => {
            await clearAllRecords();
            loadRecords();
            Toast.show({
              type: 'success',
              text1: '清空成功',
              text2: '所有历史记录已清空',
              position: 'top',
              visibilityTime: 1500,
            });
          }
        }
      ]
    );
  };

  const handleEditNote = (record: any) => {
    // 实现编辑备注的 Modal...
  };

  const filteredSections = searchText
    ? sections
        .map(section => ({
          ...section,
          data: (section.data || []).filter((r: any) =>
            r.content.toLowerCase().includes(searchText.toLowerCase()) ||
            (r.note && r.note.toLowerCase().includes(searchText.toLowerCase()))
          ),
        }))
        .filter(section => (section.data || []).length > 0)
    : sections;

  const renderSectionHeader = ({ section }: { section: any }) => {
    let headerBg = '#e8e8e8';
    if (section.operationType === '入库') headerBg = '#d4edda';
    if (section.operationType === '出库') headerBg = '#f8d7da';
    if (section.operationType === '调货') headerBg = '#fff3cd';
    
    return (
      <View style={[styles.sectionHeader, { backgroundColor: headerBg }]}>
        <View style={styles.sectionHeaderLeft}>
          <Text style={styles.sectionHeaderText}>
            📦 {section.title}
          </Text>
          <Text style={styles.sectionSubText}>
            {section.batchTime ? new Date(section.batchTime).toLocaleString() : '时间未知'}
          </Text>
          <Text style={styles.sectionWarehouseText}>
            仓库: {section.warehouseCode || 'zhenjiangsi'}
          </Text>
        </View>
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionBadgeText}>{section.count} 条</Text>
        </View>
      </View>
    );
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.recordItem}>
      <View style={styles.recordContent}>
        <Text style={styles.recordContentText} numberOfLines={2}>{item.content}</Text>
        <Text style={styles.recordInfo}>
          次数: {item.quantity}  |  {item.format}
        </Text>
        {item.note ? <Text style={styles.recordNote}>备注: {item.note}</Text> : null}
      </View>
      <View style={styles.recordActions}>
        <TouchableOpacity onPress={() => handleEditNote(item)} style={styles.actionButton}>
          <Text style={styles.actionEditText}>备注</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item.id, item.content)} style={styles.actionButton}>
          <Text style={styles.actionDeleteText}>删除</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="搜索内容或备注..."
          value={searchText}
          onChangeText={setSearchText}
        />
        <TouchableOpacity style={styles.clearAllButton} onPress={handleClearAll}>
          <Text style={styles.clearAllButtonText}>清空全部</Text>
        </TouchableOpacity>
      </View>
      <SectionList
        sections={filteredSections}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        renderSectionHeader={renderSectionHeader}
        renderItem={renderItem}
        stickySectionHeadersEnabled={true}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text>暂无历史记录</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    gap: 12,
  },
  searchInput: { flex: 1, backgroundColor: '#fff', padding: 12, borderRadius: 8, fontSize: 16, elevation: 2 },
  clearAllButton: { backgroundColor: '#ff3b30', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8 },
  clearAllButtonText: { color: '#fff', fontWeight: 'bold' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 8,
  },
  sectionHeaderLeft: { flex: 1 },
  sectionHeaderText: { fontWeight: 'bold', fontSize: 14 },
  sectionSubText: { fontSize: 11, color: '#666', marginTop: 2 },
  sectionWarehouseText: { fontSize: 10, color: '#888', marginTop: 2 },
  sectionBadge: { backgroundColor: '#007AFF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  sectionBadgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  recordItem: { backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 1, padding: 12, flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  recordContent: { flex: 1 },
  recordContentText: { fontSize: 14, fontWeight: '500', marginBottom: 4 },
  recordInfo: { fontSize: 11, color: '#888' },
  recordNote: { fontSize: 12, color: '#666', marginTop: 4 },
  recordActions: { justifyContent: 'center', alignItems: 'flex-end', marginLeft: 8 },
  actionButton: { paddingVertical: 4, paddingHorizontal: 8, marginVertical: 2 },
  actionEditText: { color: '#007AFF', fontSize: 12 },
  actionDeleteText: { color: '#ff3b30', fontSize: 12 },
  emptyContainer: { alignItems: 'center', marginTop: 50 },
});