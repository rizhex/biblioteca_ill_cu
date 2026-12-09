"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateLexiconSchema1796836954933 = void 0;
class CreateLexiconSchema1796836954933 {
    name = 'CreateLexiconSchema1796836954933';
    async up(queryRunner) {
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'editor')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying(255) NOT NULL, "password_hash" character varying(255) NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'editor', "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_users_email" ON "users"  ("email") `);
        await queryRunner.query(`CREATE TABLE "dictionary_sources" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying(500), "fullTitle" text, "original_date_cent" character varying(20), "publishing_place" character varying(255), "publisher" character varying(255), "publishing_date" character varying(50), "dict_edition" character varying(100), "dict_src_url" character varying(500), "geo_iso" character varying(10), "remarks" text, "project_name" character varying(255), "transcription_author" character varying(255), "transcription_date" character varying(50), "revision_author" character varying(255), "revision_date" character varying(50), "description" text, "file_name" character varying(255), "assigned_editor_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_2b16f4d1ef4c5aac26ed2c9f06a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_dictionary_sources_assigned" ON "dictionary_sources"  ("assigned_editor_id") `);
        await queryRunner.query(`CREATE TABLE "headwords" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "entry_id" uuid NOT NULL, "reg_form" character varying(255), "display_form" character varying(500) NOT NULL, "position" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ef520b865d5b58ccf9356b8f0ed" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_headwords_display" ON "headwords"  ("display_form") `);
        await queryRunner.query(`CREATE INDEX "idx_headwords_entry" ON "headwords"  ("entry_id") `);
        await queryRunner.query(`CREATE TABLE "lexical_entries" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "source_id" uuid NOT NULL, "external_id" character varying(50), "parent_id" uuid, "sort_order" integer NOT NULL, "info_text" text, "raw_xml" text, "manually_edited" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_bed97143999ce72be5ad575f64d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_lexical_entries_parent" ON "lexical_entries"  ("parent_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_lexical_entries_source_external" ON "lexical_entries"  ("source_id", "external_id") `);
        await queryRunner.query(`CREATE TABLE "grammatical_categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(100) NOT NULL, "label" character varying(150) NOT NULL, CONSTRAINT "PK_6167a74048b58af4050592302a9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_grammatical_categories_code" ON "grammatical_categories"  ("code") `);
        await queryRunner.query(`CREATE TABLE "semantic_categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(150) NOT NULL, "label" character varying(200) NOT NULL, CONSTRAINT "PK_5969fcf3e2f89e539c2b85ee603" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_semantic_categories_code" ON "semantic_categories"  ("code") `);
        await queryRunner.query(`CREATE TABLE "geographic_usages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(100) NOT NULL, "label" character varying(150) NOT NULL, CONSTRAINT "PK_c7ceb17bb191df468bd7295df89" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_geographic_usages_code" ON "geographic_usages"  ("code") `);
        await queryRunner.query(`CREATE TABLE "senses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "entry_id" uuid NOT NULL, "external_id" character varying(50), "sense_number" integer NOT NULL, "grammatical_category_id" uuid, "semantic_category_id" uuid, "geographic_usage_id" uuid, "definition_text" text, "etymology" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5866f38cb1bbcf913d3b6884680" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_senses_entry" ON "senses"  ("entry_id") `);
        await queryRunner.query(`CREATE TABLE "cross_references" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sense_id" uuid NOT NULL, "target_text" character varying(255) NOT NULL, "target_headword_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_83beb1cb42b81b92152e3ffbde1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_cross_references_target" ON "cross_references"  ("target_headword_id") `);
        await queryRunner.query(`CREATE INDEX "idx_cross_references_sense" ON "cross_references"  ("sense_id") `);
        await queryRunner.query(`ALTER TABLE "dictionary_sources" ADD CONSTRAINT "FK_db0f3085f8f25c8ff48a76bfa1f" FOREIGN KEY ("assigned_editor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "headwords" ADD CONSTRAINT "FK_7771f839eb5715400540f2dbef3" FOREIGN KEY ("entry_id") REFERENCES "lexical_entries"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "lexical_entries" ADD CONSTRAINT "FK_325e462ab370944f7713d51d8cb" FOREIGN KEY ("source_id") REFERENCES "dictionary_sources"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "lexical_entries" ADD CONSTRAINT "FK_2964baa415cddae224954677f47" FOREIGN KEY ("parent_id") REFERENCES "lexical_entries"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "senses" ADD CONSTRAINT "FK_ef959f91bf6a231a86e9b57037a" FOREIGN KEY ("entry_id") REFERENCES "lexical_entries"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "senses" ADD CONSTRAINT "FK_dfc51b5ffdb95a58de622465a02" FOREIGN KEY ("grammatical_category_id") REFERENCES "grammatical_categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "senses" ADD CONSTRAINT "FK_c189496819a83dda5013bf8a67e" FOREIGN KEY ("semantic_category_id") REFERENCES "semantic_categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "senses" ADD CONSTRAINT "FK_8d04102f55c56c217f5e896ceb9" FOREIGN KEY ("geographic_usage_id") REFERENCES "geographic_usages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "cross_references" ADD CONSTRAINT "FK_537cb9c93fd5c4ca8f4889f5f2b" FOREIGN KEY ("sense_id") REFERENCES "senses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "cross_references" ADD CONSTRAINT "FK_35b3b4f2b85bd14a27d77d41da6" FOREIGN KEY ("target_headword_id") REFERENCES "headwords"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "cross_references" DROP CONSTRAINT "FK_35b3b4f2b85bd14a27d77d41da6"`);
        await queryRunner.query(`ALTER TABLE "cross_references" DROP CONSTRAINT "FK_537cb9c93fd5c4ca8f4889f5f2b"`);
        await queryRunner.query(`ALTER TABLE "senses" DROP CONSTRAINT "FK_8d04102f55c56c217f5e896ceb9"`);
        await queryRunner.query(`ALTER TABLE "senses" DROP CONSTRAINT "FK_c189496819a83dda5013bf8a67e"`);
        await queryRunner.query(`ALTER TABLE "senses" DROP CONSTRAINT "FK_dfc51b5ffdb95a58de622465a02"`);
        await queryRunner.query(`ALTER TABLE "senses" DROP CONSTRAINT "FK_ef959f91bf6a231a86e9b57037a"`);
        await queryRunner.query(`ALTER TABLE "lexical_entries" DROP CONSTRAINT "FK_2964baa415cddae224954677f47"`);
        await queryRunner.query(`ALTER TABLE "lexical_entries" DROP CONSTRAINT "FK_325e462ab370944f7713d51d8cb"`);
        await queryRunner.query(`ALTER TABLE "headwords" DROP CONSTRAINT "FK_7771f839eb5715400540f2dbef3"`);
        await queryRunner.query(`ALTER TABLE "dictionary_sources" DROP CONSTRAINT "FK_db0f3085f8f25c8ff48a76bfa1f"`);
        await queryRunner.query(`DROP INDEX "public"."idx_cross_references_sense"`);
        await queryRunner.query(`DROP INDEX "public"."idx_cross_references_target"`);
        await queryRunner.query(`DROP TABLE "cross_references"`);
        await queryRunner.query(`DROP INDEX "public"."idx_senses_entry"`);
        await queryRunner.query(`DROP TABLE "senses"`);
        await queryRunner.query(`DROP INDEX "public"."uq_geographic_usages_code"`);
        await queryRunner.query(`DROP TABLE "geographic_usages"`);
        await queryRunner.query(`DROP INDEX "public"."uq_semantic_categories_code"`);
        await queryRunner.query(`DROP TABLE "semantic_categories"`);
        await queryRunner.query(`DROP INDEX "public"."uq_grammatical_categories_code"`);
        await queryRunner.query(`DROP TABLE "grammatical_categories"`);
        await queryRunner.query(`DROP INDEX "public"."uq_lexical_entries_source_external"`);
        await queryRunner.query(`DROP INDEX "public"."idx_lexical_entries_parent"`);
        await queryRunner.query(`DROP TABLE "lexical_entries"`);
        await queryRunner.query(`DROP INDEX "public"."idx_headwords_entry"`);
        await queryRunner.query(`DROP INDEX "public"."idx_headwords_display"`);
        await queryRunner.query(`DROP TABLE "headwords"`);
        await queryRunner.query(`DROP INDEX "public"."idx_dictionary_sources_assigned"`);
        await queryRunner.query(`DROP TABLE "dictionary_sources"`);
        await queryRunner.query(`DROP INDEX "public"."uq_users_email"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    }
}
exports.CreateLexiconSchema1796836954933 = CreateLexiconSchema1796836954933;
//# sourceMappingURL=1796836954933-CreateLexiconSchema.js.map