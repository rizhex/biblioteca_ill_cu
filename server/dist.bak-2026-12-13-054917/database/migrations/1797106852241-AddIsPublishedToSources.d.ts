import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class AddIsPublishedToSources1797106852241 implements MigrationInterface {
    name: string;
    up(q: QueryRunner): Promise<void>;
    down(q: QueryRunner): Promise<void>;
}
