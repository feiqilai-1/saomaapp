import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getRecordsByBatch } from '../utils/storage';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ExportScreen() {
  const [batchCount, setBatchCount] = useState(0);
  const [recordCount, setRecordCount] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');

  const loadStats = async () => {
    try {
      const batches = await getRecordsByBatch();
      setBatchCount(batches.length);
      const totalRecords = batches.reduce((sum, b) => sum + b.recordCount, 0);
      setRecordCount(totalRecords);
    } catch (error) {
      setBatchCount(0);
      setRecordCount(0);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  const getCurrentWarehouse = async () => {
    try {
      const saved = await AsyncStorage.getItem('selected_warehouse');
      return saved === 'zhenjiangsi' || saved === 'dinsheng' ? saved : 'zhenjiangsi';
    } catch {
      return 'zhenjiangsi';
    }
  };

  const exportToJSON = async (): Promise<string> => {
    const fileName = `扫码记录_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
    const filePath = FileSystem.documentDirectory + fileName;
    
    const batches = await getRecordsByBatch();
    const warehouseCode = await getCurrentWarehouse();
    
    const exportData = {
      exportTime: new Date().toISOString(),
      warehouseCode,
      summary: {
        totalBatches: batches.length,
        totalRecords: recordCount,
      },
      batches: batches.map(batch => ({
        batchId: batch.batchId,
        batchTime: batch.batchTime,
        operationType: batch.operationType,
        recordCount: batch.recordCount,
        totalQuantity: batch.totalQuantity,
        records: batch.records.map(r => ({
          id: r.id,
          content: r.content,
          format: r.format,
          quantity: r.quantity,
          createdAt: r.created_at,
          note: r.note || '',
        })),
      })),
    };
    
    const jsonContent = JSON.stringify(exportData, null, 2);
    await FileSystem.writeAsStringAsync(filePath, jsonContent);
    return filePath;
  };

  const exportToCSV = async (): Promise<string> => {
    const fileName = `扫码记录_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
    const filePath = FileSystem.documentDirectory + fileName;
    
    const batches = await getRecordsByBatch();
    const warehouseCode = await getCurrentWarehouse();
    
    let csvContent = '\uFEFF';
    csvContent += `"仓库编码","${warehouseCode}"\n\n`;
    
    for (const batch of batches) {
      csvContent += `\n"【批次 ${batch.batchId.slice(-8)} - ${batch.operationType}】",,,,,,\n`;
      csvContent += `"批次时间",${batch.batchTime},,,,,\n`;
      csvContent += `"记录数量",${batch.recordCount},,,,,\n`;
      csvContent += `"总数量",${batch.totalQuantity},,,,,\n`;
      csvContent += `\n`;
      csvContent += `条码内容,码制,数量,创建时间,备注,批次ID\n`;
      
      for (const r of batch.records) {
        const row = [
          `"${(r.content || '').replace(/"/g, '""')}"`,
          r.format || '',
          r.quantity || 1,
          r.created_at ? new Date(r.created_at).toLocaleString() : '',
          `"${(r.note || '').replace(/"/g, '""')}"`,
          batch.batchId,
        ].join(',');
        csvContent += row + '\n';
      }
      
      csvContent += '\n';
    }
    
    await FileSystem.writeAsStringAsync(filePath, csvContent);
    return filePath;
  };

  const handleExport = async () => {
    if (recordCount === 0) {
      Toast.show({
        type: 'info',
        text1: '暂无记录可导出',
        position: 'top',
        visibilityTime: 1500,
      });
      return;
    }

    setExporting(true);
    try {
      let filePath: string;
      
      if (exportFormat === 'json') {
        filePath = await exportToJSON();
      } else {
        filePath = await exportToCSV();
      }
      
      const isSharingAvailable = await Sharing.isAvailableAsync();
      if (isSharingAvailable) {
        await Sharing.shareAsync(filePath, {
          mimeType: exportFormat === 'json' ? 'application/json' : 'text/csv',
          dialogTitle: '导出记录',
        });
      }
      
      Toast.show({
        type: 'success',
        text1: '导出成功',
        text2: '文件已导出，数据未清空',
        position: 'top',
        visibilityTime: 2000,
      });
    } catch (error: any) {
      console.error('导出失败:', error);
      Toast.show({
        type: 'error',
        text1: '导出失败',
        text2: error.message || '请重试',
        position: 'top',
        visibilityTime: 2000,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.countText}>
          {batchCount} 个批次，共 {recordCount} 条记录
        </Text>
        
        <View style={styles.formatSelector}>
          <TouchableOpacity
            style={[styles.formatOption, exportFormat === 'json' && styles.formatOptionActive]}
            onPress={() => setExportFormat('json')}
          >
            <Text style={[styles.formatText, exportFormat === 'json' && styles.formatTextActive]}>
              JSON
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.formatOption, exportFormat === 'csv' && styles.formatOptionActive]}
            onPress={() => setExportFormat('csv')}
          >
            <Text style={[styles.formatText, exportFormat === 'csv' && styles.formatTextActive]}>
              CSV
            </Text>
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity
          style={[styles.exportButton, exporting && styles.disabledButton]}
          onPress={handleExport}
          disabled={exporting}
        >
          {exporting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.exportButtonText}>
              导出 {exportFormat === 'json' ? 'JSON' : 'CSV'} 文件
            </Text>
          )}
        </TouchableOpacity>
        
        <Text style={styles.hintText}>
          导出后数据不会自动清空，请到"记录"页面手动清空
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 24, margin: 20, alignItems: 'center', elevation: 2, width: '90%' },
  countText: { fontSize: 18, marginBottom: 20, color: '#333' },
  
  formatSelector: { flexDirection: 'row', marginBottom: 20, borderRadius: 8, backgroundColor: '#f0f0f0', padding: 4, width: '100%' },
  formatOption: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 6 },
  formatOptionActive: { backgroundColor: '#007AFF' },
  formatText: { fontSize: 16, color: '#666' },
  formatTextActive: { color: '#fff', fontWeight: 'bold' },
  
  exportButton: { backgroundColor: '#007AFF', paddingHorizontal: 32, paddingVertical: 12, borderRadius: 8, marginBottom: 16, width: '100%', alignItems: 'center' },
  exportButtonText: { color: '#fff', fontSize: 16, fontWeight: '500' },
  disabledButton: { backgroundColor: '#999' },
  hintText: { color: '#888', fontSize: 12, textAlign: 'center' },
});