import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('source_photos_bank')
export class SourcePhotoEntity {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  filename: string;

  @Column({ name: 'content_type', type: 'varchar', length: 100 })
  contentType: string;

  @Column({ name: 'size_bytes', type: 'int' })
  sizeBytes: number;

  @Column({ type: 'bytea' })
  data: Buffer;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
