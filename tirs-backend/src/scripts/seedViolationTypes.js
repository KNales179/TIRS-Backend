const pool = require("../config/db");

const violationsMaster = [
  {
    code: "5001",
    name: "Colorum Tricycle – 1st Offense",
    group: "Colorum Tricycle",
    offenseLevel: 1,
    penalty: 3000,
  },
  {
    code: "5002",
    name: "Colorum Tricycle – 2nd and succeeding offense",
    group: "Colorum Tricycle",
    offenseLevel: 2,
    penalty: 5000,
  },
  {
    code: "5003",
    name: "Without ID Plate – 1st Offense",
    group: "Without ID Plate",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5004",
    name: "Without ID Plate – 2nd Offense",
    group: "Without ID Plate",
    offenseLevel: 2,
    penalty: 400,
  },
  {
    code: "5005",
    name: "Removal/Tampering of ID Card – 1st Offense",
    group: "Removal/Tampering of ID Card",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5006",
    name: "Removal/Tampering of ID Card – 2nd Offense",
    group: "Removal/Tampering of ID Card",
    offenseLevel: 2,
    penalty: 400,
  },
  {
    code: "5007",
    name: "Without Serial No. on windshield &/or Plate – 1st Offense",
    group: "Without Serial No. on windshield &/or Plate",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5008",
    name: "Without Serial No. on windshield &/or Plate – 2nd Offense",
    group: "Without Serial No. on windshield &/or Plate",
    offenseLevel: 2,
    penalty: 400,
  },
  {
    code: "5009",
    name: "Using Improvised ID No. Plate without Permit – 1st Offense",
    group: "Using Improvised ID No. Plate without Permit",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5010",
    name: "Using Improvised ID No. Plate without Permit – 2nd Offense",
    group: "Using Improvised ID No. Plate without Permit",
    offenseLevel: 2,
    penalty: 400,
  },
  {
    code: "5011",
    name: "Operating on Banned Days – 1st Offense",
    group: "Operating on Banned Days",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5012",
    name: "Operating on Banned Days – 2nd Offense",
    group: "Operating on Banned Days",
    offenseLevel: 2,
    penalty: 400,
  },
  {
    code: "5013",
    name: "No garbage receptacle – 1st Offense",
    group: "No garbage receptacle",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5014",
    name: "No garbage receptacle – 2nd Offense",
    group: "No garbage receptacle",
    offenseLevel: 2,
    penalty: 400,
  },
  {
    code: "5015",
    name: "Wearing Slipper, sando or short – 1st Offense",
    group: "Wearing Slipper, sando or short",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5016",
    name: "Wearing Slipper, sando or short – 2nd Offense",
    group: "Wearing Slipper, sando or short",
    offenseLevel: 2,
    penalty: 500,
  },
  {
    code: "5017",
    name: "Wearing Slipper, sando or short – 3rd Offense",
    group: "Wearing Slipper, sando or short",
    offenseLevel: 3,
    penalty: 1000,
  },
  {
    code: "5018",
    name: "Overcharging – 1st Offense",
    group: "Overcharging",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5019",
    name: "Overcharging – 2nd Offense",
    group: "Overcharging",
    offenseLevel: 2,
    penalty: 500,
  },
  {
    code: "5020",
    name: "Overcharging – 3rd Offense",
    group: "Overcharging",
    offenseLevel: 3,
    penalty: 1000,
  },
  {
    code: "5024",
    name: "Refusal to Convey Passenger – 1st Offense",
    group: "Refusal to Convey Passenger",
    offenseLevel: 1,
    penalty: 200,
  },
  {
    code: "5025",
    name: "Refusal to Convey Passenger – 2nd Offense",
    group: "Refusal to Convey Passenger",
    offenseLevel: 2,
    penalty: 500,
  },
  {
    code: "5026",
    name: "Refusal to Convey Passenger – 3rd Offense",
    group: "Refusal to Convey Passenger",
    offenseLevel: 3,
    penalty: 1000,
  },
  {
    code: "5027",
    name: "Selling of MTOP/Franchise Line",
    group: "Selling of MTOP/Franchise Line",
    offenseLevel: 1,
    penalty: 5000,
  },
];

async function seedViolationTypes() {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      `SELECT COUNT(*) AS total FROM violation_types`
    );

    const existingTotal = Number(existingRows[0]?.total || 0);

    if (existingTotal > 0) {
      await connection.rollback();

      console.log("ℹ️ Violation types table is not empty.");
      console.log("ℹ️ Seed skipped to protect admin changes.");
      console.log(`ℹ️ Existing records: ${existingTotal}`);

      return;
    }

    for (const item of violationsMaster) {
      await connection.query(
        `
        INSERT INTO violation_types (
          violation_code,
          name,
          group_name,
          offense_level,
          penalty_amount,
          status
        )
        VALUES (?, ?, ?, ?, ?, 'ACTIVE')
        `,
        [
          item.code,
          item.name,
          item.group,
          item.offenseLevel,
          item.penalty,
        ]
      );
    }

    await connection.commit();

    console.log("✅ Violation types seeded successfully.");
    console.log(`✅ Total inserted: ${violationsMaster.length}`);
  } catch (err) {
    await connection.rollback();

    console.error("❌ Failed to seed violation types:");
    console.error(err.message);
  } finally {
    connection.release();
    process.exit();
  }
}

seedViolationTypes();