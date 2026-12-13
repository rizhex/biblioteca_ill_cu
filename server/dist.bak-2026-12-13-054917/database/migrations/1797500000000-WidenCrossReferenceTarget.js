"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WidenCrossReferenceTarget1797500000000 = void 0;
class WidenCrossReferenceTarget1797500000000 {
    name = 'WidenCrossReferenceTarget1797500000000';
    async up(q) {
        await q.query(`ALTER TABLE "cross_references" ALTER COLUMN "target_text" TYPE text`);
    }
    async down(q) {
        await q.query(`ALTER TABLE "cross_references" ALTER COLUMN "target_text" TYPE varchar(255)
       USING LEFT("target_text", 255)`);
    }
}
exports.WidenCrossReferenceTarget1797500000000 = WidenCrossReferenceTarget1797500000000;
//# sourceMappingURL=1797500000000-WidenCrossReferenceTarget.js.map