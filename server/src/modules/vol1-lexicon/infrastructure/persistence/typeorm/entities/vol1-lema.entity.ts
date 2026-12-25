import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'vol1', name: 'lema' })
export class Vol1LemaEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'source_id', type: 'uuid' })
  sourceId: string;

  @Column({ type: 'varchar', length: 500 })
  texto: string;

  @Column({ type: 'integer', default: 0 })
  orden: number;

  @Column({ name: 'legacy_entry_id', type: 'uuid', nullable: true, unique: true })
  legacyEntryId: string | null;
}
