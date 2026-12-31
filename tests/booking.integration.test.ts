import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";

describe("PostgreSQL partial unique index & double-booking prevention", () => {
  let db: PGlite;
  const doctorId = "doc_test_1";
  const slotUtc = "2027-01-04T04:00:00.000Z";
  const tokenDate = "2027-01-04";

  before(async () => {
    db = new PGlite();
    const migrationPath = path.join(
      process.cwd(),
      "prisma/migrations/20261231000000_init/migration.sql"
    );
    const sql = fs.readFileSync(migrationPath, "utf8");
    await db.exec(sql);

    await db.query(
      `INSERT INTO "doctors" ("id", "name", "qualification", "speciality", "council", "reg_number", "updated_at")
       VALUES ($1, '[Doctor Name]', '[Qualification]', '[Speciality]', '[Council]', '[Reg]', NOW())`,
      [doctorId]
    );
  });

  after(async () => {
    await db.close();
  });

  it("enforces partial unique index so two simultaneous bookings yield one success and one 23505 conflict", async () => {
    const attemptInsert = async (id: string, name: string, tokenNo: number) => {
      try {
        await db.query(
          `INSERT INTO "appointments"
            ("id", "doctor_id", "patient_name", "phone", "slot_start", "token_date", "token_no", "status", "updated_at")
           VALUES ($1, $2, $3, '9876543210', $4, $5, $6, 'booked', NOW())`,
          [id, doctorId, name, slotUtc, tokenDate, tokenNo]
        );
        return { ok: true as const, id };
      } catch (err) {
        const code = (err as { code?: string }).code;
        return { ok: false as const, code };
      }
    };

    const [a, b] = await Promise.all([
      attemptInsert("appt_a", "Patient A", 1),
      attemptInsert("appt_b", "Patient B", 2),
    ]);

    const successes = [a, b].filter((r) => r.ok);
    const failures = [a, b].filter((r) => !r.ok);

    assert.equal(successes.length, 1);
    assert.equal(failures.length, 1);
    assert.equal(failures[0].code, "23505");
  });

  it("allows re-booking the exact same slot once the previous appointment is cancelled", async () => {
    await db.query(
      `UPDATE "appointments" SET "status" = 'cancelled', "updated_at" = NOW() WHERE "doctor_id" = $1 AND "slot_start" = $2`,
      [doctorId, slotUtc]
    );

    await db.query(
      `INSERT INTO "appointments"
        ("id", "doctor_id", "patient_name", "phone", "slot_start", "token_date", "token_no", "status", "updated_at")
       VALUES ('appt_rebooked', $1, 'Patient C', '9876543211', $2, $3, 3, 'booked', NOW())`,
      [doctorId, slotUtc, tokenDate]
    );

    // Restoring the cancelled row while appt_rebooked holds the slot must fail with 23505
    await assert.rejects(
      async () => {
        await db.query(
          `UPDATE "appointments" SET "status" = 'booked' WHERE "slot_start" = $1 AND "status" = 'cancelled'`,
          [slotUtc]
        );
      },
      (err: unknown) => (err as { code?: string }).code === "23505"
    );
  });

  it("prevents duplicate token numbers for the same doctor and IST date", async () => {
    await assert.rejects(
      async () => {
        await db.query(
          `INSERT INTO "appointments"
            ("id", "doctor_id", "patient_name", "phone", "slot_start", "token_date", "token_no", "status", "updated_at")
           VALUES ('appt_dup_token', $1, 'Patient D', '9876543212', '2027-01-04T04:15:00.000Z', $2, 3, 'booked', NOW())`,
          [doctorId, tokenDate]
        );
      },
      (err: unknown) => (err as { code?: string }).code === "23505"
    );
  });

  it("enforces clinic_settings singleton check constraint (id = 1)", async () => {
    await assert.rejects(async () => {
      await db.query(
        `INSERT INTO "clinic_settings" ("id", "name", "address", "phone", "cmo_reg_number", "updated_at")
         VALUES (2, 'X', 'Y', '1234567890', 'CMO', NOW())`
      );
    });
  });
});
