/**
 * 分类服务
 * 处理分类相关的业务逻辑
 */

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  /**
   * 获取所有分类
   * @returns 分类列表
   */
  async findAll(): Promise<Category[]> {
    return this.categoryRepository.find({
      order: { name: 'ASC' },
    });
  }

  /**
   * 根据ID获取单个分类
   * @param id 分类ID
   * @returns 分类信息
   */
  async findOne(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException(`分类ID ${id} 不存在`);
    }
    return category;
  }

  /**
   * 创建新分类
   * @param createDto 创建分类的数据
   * @returns 创建的分类
   */
  async create(createDto: CreateCategoryDto): Promise<Category> {
    // 检查分类名称是否已存在
    const existing = await this.categoryRepository.findOne({
      where: { name: createDto.name },
    });
    if (existing) {
      throw new BadRequestException('分类名称已存在');
    }

    const category = this.categoryRepository.create(createDto);
    return this.categoryRepository.save(category);
  }

  /**
   * 更新分类
   * @param id 分类ID
   * @param updateDto 更新的数据
   * @returns 更新后的分类
   */
  async update(id: number, updateDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    
    // 如果要更新名称，检查新名称是否已存在
    if (updateDto.name && updateDto.name !== category.name) {
      const existing = await this.categoryRepository.findOne({
        where: { name: updateDto.name },
      });
      if (existing) {
        throw new BadRequestException('分类名称已存在');
      }
    }

    Object.assign(category, updateDto);
    return this.categoryRepository.save(category);
  }

  /**
   * 删除分类
   * @param id 分类ID
   */
  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);
    
    // 检查是否有商品使用该分类（由数据库外键约束处理，这里捕获异常）
    try {
      await this.categoryRepository.remove(category);
    } catch (error) {
      throw new BadRequestException('无法删除：该分类下还有商品');
    }
  }
}
