import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';

/**
 * 公共导出服务
 * 提供Excel导出功能
 */
@Injectable()
export class ExportService {
  /**
   * 导出数据为Excel文件
   * @param res Express响应对象
   * @param data 要导出的数据
   * @param options 导出选项
   */
  async exportToExcel(
    res: Response,
    data: any[],
    options: {
      filename?: string;
      sheetName?: string;
      columns: {
        header: string;
        key: string;
        width?: number;
        formatter?: (value: any, row?: any) => string;
      }[];
    },
  ): Promise<void> {
    const { filename, sheetName, columns } = options;
    
    // 创建工作簿
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheetName || 'Sheet1');

    // 设置列
    worksheet.columns = columns.map(col => ({
      header: col.header,
      key: col.key,
      width: col.width || 15,
    }));

    // 添加数据行
    for (const row of data) {
      const rowData: any = {};
      for (const col of columns) {
        let value = row[col.key];
        if (col.formatter) {
          value = col.formatter(value, row);
        }
        rowData[col.key] = value !== undefined && value !== null ? value : '-';
      }
      worksheet.addRow(rowData);
    }

    // 设置表头样式
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' },
    };

    // 自动调整列宽（可选）
    worksheet.columns.forEach(column => {
      if (!column.width) {
        let maxLength = column.header.length;
        for (const row of data) {
          const cellValue = row[column.key];
          if (cellValue) {
            const cellLength = String(cellValue).length;
            maxLength = Math.max(maxLength, Math.min(cellLength, 50));
          }
        }
        column.width = Math.min(maxLength + 2, 50);
      }
    });

    // 设置响应头
    const fileName = filename || `export_${Date.now()}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${encodeURIComponent(fileName)}`);

    // 写入响应
    const buffer = await workbook.xlsx.writeBuffer();
    res.send(buffer);
  }

  /**
   * 导出数据为Excel（返回Buffer，不直接响应）
   */
  async exportToExcelBuffer(
    data: any[],
    options: {
      sheetName?: string;
      columns: {
        header: string;
        key: string;
        width?: number;
        formatter?: (value: any, row?: any) => string;
      }[];
    },
  ): Promise<Buffer> {
    const { sheetName, columns } = options;
    
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheetName || 'Sheet1');

    worksheet.columns = columns.map(col => ({
      header: col.header,
      key: col.key,
      width: col.width || 15,
    }));

    for (const row of data) {
      const rowData: any = {};
      for (const col of columns) {
        let value = row[col.key];
        if (col.formatter) {
          value = col.formatter(value, row);
        }
        rowData[col.key] = value !== undefined && value !== null ? value : '-';
      }
      worksheet.addRow(rowData);
    }

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as unknown as Buffer;
  }
}