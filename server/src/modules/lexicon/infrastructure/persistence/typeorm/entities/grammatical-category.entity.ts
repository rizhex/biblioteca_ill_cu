import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { GrammaticalCategory } from '../../../../domain/models/catalog.model';

@Entity('grammatical_categories')
@Index('uq_grammatical_categories_code', ['code'], { unique: true })
export class GrammaticalCategoryEntity implements GrammaticalCategory {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 100 }) code: string;
  @Column({ type: 'varchar', length: 150 }) label: string;
}
