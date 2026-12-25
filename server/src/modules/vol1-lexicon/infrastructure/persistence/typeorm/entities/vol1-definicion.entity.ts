import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'vol1', name: 'definicion' })
export class Vol1DefinicionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'lema_id', type: 'uuid' })
  lemaId: string;

  @Column({ name: 'sense_number', type: 'integer' })
  senseNumber: number;

  @Column({ name: 'definition_html', type: 'text' })
  definitionHtml: string;

  @Column({ name: 'legacy_sense_id', type: 'uuid', nullable: true, unique: true })
  legacySenseId: string | null;
}
