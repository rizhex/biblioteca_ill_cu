"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddIsPublishedToSources1797106852241 = void 0;
class AddIsPublishedToSources1797106852241 {
    name = 'AddIsPublishedToSources1797106852241';
    async up(q) {
        await q.query(`ALTER TABLE "dictionary_sources" ADD COLUMN "is_published" boolean NOT NULL DEFAULT false`);
        await q.query(`UPDATE "dictionary_sources" SET "is_published" = true`);
    }
    async down(q) {
        await q.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "is_published"`);
    }
}
exports.AddIsPublishedToSources1797106852241 = AddIsPublishedToSources1797106852241;
//# sourceMappingURL=1797106852241-AddIsPublishedToSources.js.map