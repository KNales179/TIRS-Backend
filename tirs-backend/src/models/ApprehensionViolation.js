const pool = require("../config/db");

class ApprehensionViolation {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO apprehension_violations (
        apprehension_id,
        violation_type_id,
        penalty_amount,
        remarks
      ) VALUES (?, ?, ?, ?)`,
      [
        data.apprehension_id,
        data.violation_type_id,
        data.penalty_amount || 0,
        data.remarks || null,
      ]
    );

    return result;
  }

  static async createManyFromViolationTypeIds(
    apprehensionId,
    violationTypeIds,
    connection = pool
  ) {
    if (!Array.isArray(violationTypeIds) || violationTypeIds.length === 0) {
      throw new Error("At least one violation type is required");
    }

    const uniqueIds = [...new Set(violationTypeIds.map((id) => Number(id)))].filter(
      Boolean
    );

    if (uniqueIds.length === 0) {
      throw new Error("Invalid violation type selection");
    }

    const placeholders = uniqueIds.map(() => "?").join(",");

    const [violationTypes] = await connection.query(
      `SELECT id, penalty_amount
       FROM violation_types
       WHERE id IN (${placeholders})
       AND status = 'ACTIVE'`,
      uniqueIds
    );

    if (violationTypes.length !== uniqueIds.length) {
      throw new Error("One or more selected violation types are invalid or inactive");
    }

    const values = violationTypes.map((item) => [
      apprehensionId,
      item.id,
      item.penalty_amount || 0,
      null,
    ]);

    const [result] = await connection.query(
      `INSERT INTO apprehension_violations (
        apprehension_id,
        violation_type_id,
        penalty_amount,
        remarks
      ) VALUES ?`,
      [values]
    );

    const totalPenalty = violationTypes.reduce(
      (sum, item) => sum + Number(item.penalty_amount || 0),
      0
    );

    return {
      result,
      totalPenalty,
      violationTypes,
    };
  }

  static async findByApprehensionId(apprehensionId) {
    const [rows] = await pool.query(
      `SELECT 
        apprehension_violations.*,
        violation_types.violation_code,
        violation_types.name,
        violation_types.group_name,
        violation_types.offense_level
       FROM apprehension_violations
       LEFT JOIN violation_types 
        ON violation_types.id = apprehension_violations.violation_type_id
       WHERE apprehension_violations.apprehension_id = ?`,
      [apprehensionId]
    );

    return rows;
  }

  static async deleteByApprehensionId(apprehensionId, connection = pool) {
    const [result] = await connection.query(
      `DELETE FROM apprehension_violations WHERE apprehension_id = ?`,
      [apprehensionId]
    );

    return result;
  }
}

module.exports = ApprehensionViolation;