import {
  Column, CreateDateColumn, Entity,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';

export type MarkGroupKind =
  | 'grammatical' | 'geographic' | 'usage'
  | 'reference' | 'structural' | 'inline';

@Entity('marks')
export class MarkEntity {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'css_class', type: 'varchar', length: 50 }) cssClass: string;
  @Column({ type: 'varchar', length: 255 }) name: string;
  @Column({ type: 'text', nullable: true }) styles: string | null;
  @Column({ name: 'inner_tag', type: 'varchar', length: 50, nullable: true }) innerTag: string | null;
  @Column({ name: 'group_kind', type: 'varchar', length: 20 }) groupKind: MarkGroupKind;
  @Column({ name: 'sort_order', type: 'int', default: 0 }) sortOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
