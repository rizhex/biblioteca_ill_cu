"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnablePgTrgm1796836971209 = void 0;
class EnablePgTrgm1796836971209 {
    name = 'EnablePgTrgm1796836971209';
    async up(queryRunner) {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_headwords_display_trgm
         ON headwords USING gin (display_form gin_trgm_ops)`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS idx_headwords_display_trgm`);
    }
}
exports.EnablePgTrgm1796836971209 = EnablePgTrgm1796836971209;
//# sourceMappingURL=1796836971209-EnablePgTrgm.js.map