const pool = require("../config/db");

class ApprehensionEnforcer {
  static async create(data, connection = pool) {
    const [result] = await connection.query(
      `INSERT INTO apprehension_enforcers (
        apprehension_id,
        enforcer_id,
        commission_share
      ) VALUES (?, ?, ?)`,
      [
        data.apprehension_id,
        data.enforcer_id,
        data.commission_share || 0,
      ]
    );

    return result;
  }

  static async createManyFromEnforcerIds(
    apprehensionId,
    enforcerIds,
    totalCommission,
    connection = pool
  ) {
    if (!Array.isArray(enforcerIds) || enforcerIds.length === 0) {
      throw new Error("At least one enforcer is required");
    }

    const uniqueIds = [...new Set(enforcerIds.map((id) => Number(id)))].filter(
      Boolean
    );

    if (uniqueIds.length === 0) {
      throw new Error("Invalid enforcer selection");
    }

    const placeholders = uniqueIds.map(() => "?").join(",");

    const [enforcers] = await connection.query(
      `SELECT id
       FROM enforcers
       WHERE id IN (${placeholders})
       AND status = 'ACTIVE'`,
      uniqueIds
    );

    if (enforcers.length !== uniqueIds.length) {
      throw new Error("One or more selected enforcers are invalid or inactive");
    }

    const commissionShare = Number(totalCommission || 0) / uniqueIds.length;

    const values = uniqueIds.map((enforcerId) => [
      apprehensionId,
      enforcerId,
      commissionShare,
    ]);

    const [result] = await connection.query(
      `INSERT INTO apprehension_enforcers (
        apprehension_id,
        enforcer_id,
        commission_share
      ) VALUES ?`,
      [values]
    );

    return {
      result,
      commissionShare,
      enforcerIds: uniqueIds,
    };
  }

  static async findByApprehensionId(apprehensionId) {
    const [rows] = await pool.query(
      `SELECT 
        apprehension_enforcers.*,
        TRIM(CONCAT(
          COALESCE(enforcers.first_name, ''),
          ' ',
          COALESCE(enforcers.middle_name, ''),
          ' ',
          COALESCE(enforcers.last_name, ''),
          ' ',
          COALESCE(enforcers.suffix, '')
        )) AS enforcer_name,
        enforcers.enforcer_code
       FROM apprehension_enforcers
       LEFT JOIN enforcers 
        ON enforcers.id = apprehension_enforcers.enforcer_id
       WHERE apprehension_enforcers.apprehension_id = ?`,
      [apprehensionId]
    );

    return rows;
  }

  static async findByEnforcerId(enforcerId) {
    const [rows] = await pool.query(
      `SELECT 
        apprehension_enforcers.*,
        apprehensions.ticket_number,
        apprehensions.apprehension_date,
        apprehensions.location,
        apprehensions.status,
        apprehensions.total_penalty,
        apprehensions.violator_type,
        apprehensions.unregistered_name,
        TRIM(CONCAT(
          COALESCE(drivers.first_name, ''),
          ' ',
          COALESCE(drivers.middle_name, ''),
          ' ',
          COALESCE(drivers.last_name, ''),
          ' ',
          COALESCE(drivers.suffix, '')
        )) AS driver_name,
        vehicles.plate_number
       FROM apprehension_enforcers
       LEFT JOIN apprehensions 
        ON apprehensions.id = apprehension_enforcers.apprehension_id
       LEFT JOIN drivers
        ON drivers.id = apprehensions.driver_id
       LEFT JOIN vehicles
        ON vehicles.id = apprehensions.vehicle_id
       WHERE apprehension_enforcers.enforcer_id = ?
       ORDER BY apprehensions.apprehension_date DESC`,
      [enforcerId]
    );

    return rows;
  }

  static async deleteByApprehensionId(apprehensionId, connection = pool) {
    const [result] = await connection.query(
      `DELETE FROM apprehension_enforcers WHERE apprehension_id = ?`,
      [apprehensionId]
    );

    return result;
  }
}

module.exports = ApprehensionEnforcer;