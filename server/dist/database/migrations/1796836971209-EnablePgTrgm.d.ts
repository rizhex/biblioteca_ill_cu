import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class EnablePgTrgm1796836971209 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
}
