import { Module, Global } from '@nestjs/common';
import { ExportService } from './services/export.service';

@Global()  // 全局模块，无需在每个模块中导入
@Module({
  providers: [ExportService],
  exports: [ExportService],
})
export class CommonModule {}