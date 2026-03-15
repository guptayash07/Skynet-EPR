import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("users", (table) => {
    table.increments("id").primary();
    table.text("name").notNullable();
    table.text("email").notNullable().unique();
    table.text("role").notNullable();
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw(
    `ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK ("role" IN ('student','instructor','admin'))`
  );

  await knex.schema.createTable("courses", (table) => {
    table.increments("id").primary();
    table.text("name").notNullable();
    table.text("license_type").notNullable();
    table.specificType("total_required_hours", "numeric").notNullable();
  });

  await knex.schema.createTable("enrollments", (table) => {
    table.increments("id").primary();
    table
      .integer("student_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("RESTRICT");
    table
      .integer("course_id")
      .notNullable()
      .references("id")
      .inTable("courses")
      .onDelete("RESTRICT");
    table.date("start_date").notNullable();
    table.text("status").notNullable();
    table.index(["student_id"]);
    table.index(["course_id"]);
  });
  await knex.raw(
    `ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_status_check" CHECK ("status" IN ('active','completed','dropped'))`
  );

  await knex.schema.createTable("epr_records", (table) => {
    table.increments("id").primary();
    table
      .integer("person_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("RESTRICT");
    table
      .integer("evaluator_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("RESTRICT");

    table.text("role_type").notNullable();
    table.date("period_start").notNullable();
    table.date("period_end").notNullable();

    table.integer("overall_rating").notNullable();
    table.integer("technical_skills_rating").notNullable();
    table.integer("non_technical_skills_rating").notNullable();

    table.text("remarks");

    table.text("status").notNullable();

    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(["person_id"]);
    table.index(["evaluator_id"]);
    table.index(["period_start"]);
    table.index(["period_end"]);
  });
  await knex.raw(
    `ALTER TABLE "epr_records" ADD CONSTRAINT "epr_records_role_type_check" CHECK ("role_type" IN ('student','instructor'))`
  );
  await knex.raw(
    `ALTER TABLE "epr_records" ADD CONSTRAINT "epr_records_status_check" CHECK ("status" IN ('draft','submitted','archived'))`
  );
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("epr_records");
  await knex.schema.dropTableIfExists("enrollments");
  await knex.schema.dropTableIfExists("courses");
  await knex.schema.dropTableIfExists("users");
}

