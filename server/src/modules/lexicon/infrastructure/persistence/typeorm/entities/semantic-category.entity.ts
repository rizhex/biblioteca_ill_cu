import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { SemanticCategory } from '../../../../domain/models/catalog.model';

@Entity('semantic_categories')
@Index('uq_semantic_categories_code', ['code'], { unique: true })
export class SemanticCategoryEntity implements SemanticCategory {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 150 }) code: string;
  @Column({ type: 'varchar', length: 200 }) label: string;
}
