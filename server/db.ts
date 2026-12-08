import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

export interface StandardRecord {
  id: number;
  code: string;
  title: string;
  equivalent_iec: string;
  category: string;
  keywords: string;
  scheme: string;
  qco_status: string;
  qco_number: string;
  effective_date: string;
  summary: string;
  clauses_json: string;
  testing_params_json: string;
  lab_requirements: string;
  marking_rules: string;
}

export interface QcoUpdateRecord {
  id: number;
  standard_code: string;
  title: string;
  ministry: string;
  effective_date: string;
  severity: string;
  summary: string;
  impact_products: string;
  gazette_ref: string;
  created_at: string;
}

export function createDatabase(dbPathInput?: string): Database.Database {
  const dbPath = dbPathInput || process.env.DB_PATH || './data/bis_mitra.db';

  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      is_guest INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS standards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      equivalent_iec TEXT NOT NULL,
      category TEXT NOT NULL,
      keywords TEXT NOT NULL,
      scheme TEXT NOT NULL,
      qco_status TEXT NOT NULL,
      qco_number TEXT NOT NULL,
      effective_date TEXT NOT NULL,
      summary TEXT NOT NULL,
      clauses_json TEXT NOT NULL,
      testing_params_json TEXT NOT NULL,
      lab_requirements TEXT NOT NULL,
      marking_rules TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS qco_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      standard_code TEXT NOT NULL,
      title TEXT NOT NULL,
      ministry TEXT NOT NULL,
      effective_date TEXT NOT NULL,
      severity TEXT NOT NULL,
      summary TEXT NOT NULL,
      impact_products TEXT NOT NULL,
      gazette_ref TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS compliance_audits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      standard_code TEXT NOT NULL,
      product_name TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      readiness_score INTEGER NOT NULL,
      status_label TEXT NOT NULL,
      summary TEXT NOT NULL,
      checklist_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS audit_findings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      audit_id INTEGER NOT NULL,
      clause_ref TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      detail TEXT NOT NULL,
      remediation TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (audit_id) REFERENCES compliance_audits(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS copilot_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      user_id INTEGER,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      citations_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  seedInitialData(db);
  return db;
}

function seedInitialData(db: Database.Database): void {
  const existingStandards = db.prepare('SELECT COUNT(*) AS count FROM standards').get() as { count: number };

  if (existingStandards.count === 0) {
    const insertStd = db.prepare(`
      INSERT INTO standards (
        code, title, equivalent_iec, category, keywords, scheme, qco_status,
        qco_number, effective_date, summary, clauses_json, testing_params_json,
        lab_requirements, marking_rules
      ) VALUES (
        @code, @title, @equivalent_iec, @category, @keywords, @scheme, @qco_status,
        @qco_number, @effective_date, @summary, @clauses_json, @testing_params_json,
        @lab_requirements, @marking_rules
      )
    `);

    const seedStandards = [
      {
        code: 'IS 13252 (Part 1) : 2010 / IEC 60950-1',
        title: 'Information Technology Equipment — Safety (Mobile Phones)',
        equivalent_iec: 'IEC 60950-1',
        category: 'Mobile Phone',
        keywords: 'mobile phone handset smartphone cellular 5g it equipment safety charger meity crs',
        scheme: 'CRS COMPULSORY REGISTRATION SCHEME',
        qco_status: 'Mandatory QCO: Active',
        qco_number: 'S.O. 2357(E) — MeitY Electronics & IT Goods CRS Order',
        effective_date: '2013-07-03',
        summary: 'Governs electrical, thermal, fire, mechanical, and insulation safety requirements for mains-operated and battery-powered IT equipment including mobile phone handsets, laptops, and power adapters sold or imported in India.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 2.9', title: 'Electrical Insulation & Clearance/Creepage', requirement: 'Reinforced or double insulation between hazardous voltage and SELV circuits.' },
          { clause: 'Clause 4.5', title: 'Thermal Requirements & Surface Temperature', requirement: 'Accessible surfaces and battery compartments must remain within safe thermal rise limits under normal and fault conditions.' },
          { clause: 'Clause 5.2', title: 'Electric Strength & Dielectric Breakdown', requirement: 'Withstand 1500V/3000V AC dielectric test without breakdown or flashover.' },
          { clause: 'SAR Annex', title: 'Specific Absorption Rate (SAR) Limit', requirement: 'Head and body localized SAR must not exceed 1.6 W/kg averaged over 1 gram of tissue (DoT / BIS norm).' }
        ]),
        testing_params_json: JSON.stringify([
          'Clause 4.5 & 5.2: Electrical Safety, Thermal & Isolation (IS 13252 Part 1)',
          'IS 16333 (Part 3): Indian Language Input & Display Support',
          'SAR Compliance: Specific Absorption Rate (≤ 1.6 W/kg)',
          'BIS Standard Mark (CRS R-Number) & NABL Lab Report'
        ]),
        lab_requirements: 'Testing must be performed at a BIS-recognized laboratory in India with valid NABL ISO/IEC 17025 accreditation. Test reports remain valid for 90 days prior to Manakonline Form-I filing.',
        marking_rules: 'Display the BIS Standard Mark ("Self Declaration — Conforming to IS 13252 (Part 1)") with the unique 8-digit R-XXXXXXXX number on the product packaging and device body or E-label under Settings > Regulatory.'
      },
      {
        code: 'IS 16333 (Part 3) : 2022',
        title: 'Mobile Phone Handsets — Indian Language Support Requirements',
        equivalent_iec: 'National Standard (BIS LITD 14)',
        category: 'Mobile Phone',
        keywords: 'mobile phone handset smartphone indian language script hindi tamil font input display meity crs',
        scheme: 'CRS COMPULSORY REGISTRATION SCHEME',
        qco_status: 'Mandatory QCO: Active',
        qco_number: 'S.O. 3194(E) — MeitY Mobile Handset Language Support QCO',
        effective_date: '2022-07-01',
        summary: 'Mandates text input, font rendering, and readability support for English, Hindi, and at least one additional official Indian scheduled language across all mobile phone handsets sold in India.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 4.1', title: 'Message Display & Unicode Script Rendering', requirement: 'Accurate shaping and rendering of Devanagari and regional Indic conjunct glyphs without garbling.' },
          { clause: 'Clause 4.2', title: 'Indian Language Text Input Capability', requirement: 'InScript or phonetic virtual/physical keypad input for Hindi and scheduled Indian languages.' },
          { clause: 'Clause 5.1', title: 'Menu & Critical Alert Localization', requirement: 'Regulatory warnings, emergency dialer prompts, and SMS readability in supported Indian scripts.' },
          { clause: 'Clause 6.0', title: 'E-Labeling & CRS Registration Declaration', requirement: 'Handset firmware must carry verifiable BIS CRS Standard Mark and R-number declaration.' }
        ]),
        testing_params_json: JSON.stringify([
          'IS 16333 (Part 3): Indian Language Input & Display Support',
          'Clause 4.1: Regional Indian Script Font Rendering Verification',
          'SAR Compliance: Specific Absorption Rate (≤ 1.6 W/kg)',
          'BIS Standard Mark (CRS R-Number) & NABL Lab Report'
        ]),
        lab_requirements: 'Requires firmware/OS character-rendering validation at a BIS-approved CRS electronics lab alongside IS 13252 (Part 1) safety testing.',
        marking_rules: 'Both IS 13252 (Part 1) and IS 16333 (Part 3) must appear on the CRS Standard Mark label with the assigned R-Number before customs clearance or retail distribution.'
      },
      {
        code: 'IS 16046 (Part 2) : 2018 / IEC 62133-2',
        title: 'Secondary Cells and Batteries — Safety Requirements for Lithium Systems',
        equivalent_iec: 'IEC 62133-2',
        category: 'Battery & Power',
        keywords: 'lithium ion battery cell power bank mobile battery ev portable crs',
        scheme: 'CRS COMPULSORY REGISTRATION SCHEME',
        qco_status: 'Mandatory QCO: Active',
        qco_number: 'S.O. 1820(E) — MeitY CRS Phase III',
        effective_date: '2018-09-01',
        summary: 'Specifies safety tests for portable sealed secondary lithium-ion cells and battery packs used in mobile phones, laptops, wearables, and power banks.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 7.2', title: 'External Short-Circuit & Overcharge Protection', requirement: 'Cells and battery packs must not catch fire or explode under external short-circuit at 55°C.' },
          { clause: 'Clause 7.3', title: 'Thermal Abuse & Crush Resistance', requirement: 'Must withstand 130°C thermal soak and mechanical crush limits without rupture.' },
          { clause: 'Clause 8.2', title: 'UN 38.3 Transport & Cell Traceability', requirement: 'Requires batch traceability, polarity markings, and rated capacity verification.' }
        ]),
        testing_params_json: JSON.stringify([
          'Clause 7.2: External Short Circuit & Overcharge Safety',
          'Clause 7.3: Thermal Abuse (130°C) & Mechanical Drop/Crush',
          'UN 38.3 / IEC 62133-2 Cell Compliance Cross-Check',
          'BIS Standard Mark (CRS R-Number) on Battery Pack'
        ]),
        lab_requirements: 'Cell-level and pack-level testing in BIS-recognized battery safety labs; series models may share a base test report per BIS grouping guidelines.',
        marking_rules: 'Print IS 16046 (Part 2) / IEC 62133-2 and CRS R-Number directly on the battery pack label.'
      },
      {
        code: 'IS 13252 (Part 1) : 2010 — Power Adapters',
        title: 'Power Adaptors for IT Equipment & Mobile Chargers',
        equivalent_iec: 'IEC 60950-1',
        category: 'Electronics & Chargers',
        keywords: 'power adapter charger usb-c fast charger laptop adapter it equipment crs',
        scheme: 'CRS COMPULSORY REGISTRATION SCHEME',
        qco_status: 'Mandatory QCO: Active',
        qco_number: 'S.O. 2905(E) — MeitY CRS Order',
        effective_date: '2015-05-13',
        summary: 'Applies to external AC-DC power supplies and USB fast chargers bundled with mobile phones, tablets, and IT equipment.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 2.10', title: 'Reinforced Insulation & Transformer Isolation', requirement: 'Primary-to-secondary reinforced insulation meeting creepage and clearance limits.' },
          { clause: 'Clause 4.5', title: 'Abnormal Operation & Overload Thermal Safety', requirement: 'No molten enclosure dripping or hazardous temperature rise during output short circuit.' },
          { clause: 'Clause 1.7', title: 'Rating Plate & Plug Pin Safety (IS 1293)', requirement: 'Indian 2-pin/3-pin plug dimensional compliance and indelible rating marking.' }
        ]),
        testing_params_json: JSON.stringify([
          'Clause 2.10: Primary-Secondary Reinforced Isolation',
          'Clause 4.5: Abnormal Fault & Thermal Rise Test',
          'Indian Plug Pin Dimension Check (IS 1293)',
          'BIS CRS R-Number Permanent Marking'
        ]),
        lab_requirements: 'Mandatory sample testing at a BIS-approved laboratory; separate CRS registration required from the mobile handset unless exclusively covered under approved packaging rules.',
        marking_rules: 'Laser-etched or indelible BIS Standard Mark with R-Number on adapter housing.'
      },
      {
        code: 'IS 10322 (Part 5 / Sec 1) : 2012',
        title: 'Luminaires — Fixed General Purpose LED Luminaires',
        equivalent_iec: 'IEC 60598-2-1',
        category: 'Lighting & LED',
        keywords: 'led luminaire lighting lamp fixture driver crs',
        scheme: 'CRS COMPULSORY REGISTRATION SCHEME',
        qco_status: 'Mandatory QCO: Active',
        qco_number: 'S.O. 2357(E) — MeitY LED Lighting CRS',
        effective_date: '2016-03-01',
        summary: 'Safety and construction specification for fixed general-purpose LED luminaires and indoor/outdoor lighting fixtures.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 4', title: 'Construction & Ingress Protection', requirement: 'Mechanical integrity, earthing continuity, and IP rating verification.' },
          { clause: 'Clause 12', title: 'Endurance & Thermal Cycling Test', requirement: 'Continuous operation at elevated ambient temperature without insulation failure.' }
        ]),
        testing_params_json: JSON.stringify([
          'Clause 4: Mechanical & Earthing Continuity',
          'Clause 12: Endurance & Thermal Operation',
          'LED Driver Compliance (IS 15885 Part 2/Sec 13)',
          'CRS Standard Mark on Luminaire Housing'
        ]),
        lab_requirements: 'BIS-recognized lighting laboratory report required; LED driver must hold separate valid CRS registration.',
        marking_rules: 'BIS Standard Mark with R-Number and rated wattage/voltage permanently marked.'
      },
      {
        code: 'IS 302 (Part 1) : 2024',
        title: 'Safety of Household, Commercial and Similar Electrical Appliances',
        equivalent_iec: 'IEC 60335-1',
        category: 'Home Appliances',
        keywords: 'appliance microwave washing machine kettle iron air fryer toaster isi qco',
        scheme: 'ISI MARK SCHEME I (COMPULSORY)',
        qco_status: 'Mandatory QCO: Transition Active',
        qco_number: 'DPIIT Safety of Household Electrical Appliances QCO 2024',
        effective_date: '2025-03-19',
        summary: 'Comprehensive Indian Standard aligned with IEC 60335-1 governing electrical, mechanical, thermal, and abnormal-operation safety for household and commercial appliances.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 8', title: 'Protection Against Access to Live Parts', requirement: 'Standard test finger probe compliance across all user-accessible openings.' },
          { clause: 'Clause 11 & 19', title: 'Heating & Abnormal Operation Safety', requirement: 'Thermal cutoff and non-self-resetting protection under locked-rotor or dry-boil faults.' }
        ]),
        testing_params_json: JSON.stringify([
          'Clause 8: Live Parts Protection & Probe Test',
          'Clause 11 & 19: Heating & Abnormal Fault Safety',
          'In-Factory Quality Control Lab Inspection (STI)',
          'ISI Monogram & CM/L Licence Number'
        ]),
        lab_requirements: 'Requires both factory inspection by a BIS officer under Scheme-I and independent NABL/BIS lab verification.',
        marking_rules: 'Display the official ISI Standard Mark with IS 302 (Part 1) and 10-digit CM/L licence number.'
      },
      {
        code: 'IS 9873 (Part 1) : 2019',
        title: 'Safety of Toys — Mechanical and Physical Properties',
        equivalent_iec: 'ISO 8124-1',
        category: 'Consumer & Toys',
        keywords: 'toys kids plastic electric toy safety isi qco',
        scheme: 'ISI MARK SCHEME I (COMPULSORY)',
        qco_status: 'Mandatory QCO: Active',
        qco_number: 'DPIIT Toys (Quality Control) Order 2020',
        effective_date: '2021-01-01',
        summary: 'Mandatory safety standard preventing choking hazards, sharp edges, small parts detachment, and projectile risks in toys for children under 14.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 4.4', title: 'Small Parts & Choking Cylinder Test', requirement: 'No detachable parts fitting inside the 31.7mm small-parts cylinder for toys under 36 months.' },
          { clause: 'Clause 4.6', title: 'Sharp Edges & Points Verification', requirement: 'Accessible metal/polymer edges must pass edge and point tester thresholds.' }
        ]),
        testing_params_json: JSON.stringify([
          'Clause 4.4: Small Parts Choking Cylinder Test',
          'Clause 4.6: Accessible Sharp Edges & Points',
          'Phthalates & Heavy Metals Chemical Check (Part 3 & 9)',
          'ISI Mark & CM/L Licence Number'
        ]),
        lab_requirements: 'Mandatory factory audit and annual surveillance under BIS Scheme-I.',
        marking_rules: 'ISI Standard Mark with CM/L number printed on primary toy packaging.'
      },
      {
        code: 'IS 1786 : 2008',
        title: 'High Strength Deformed Steel Bars and Wires for Concrete Reinforcement',
        equivalent_iec: 'National Structural Standard',
        category: 'Steel & Construction',
        keywords: 'steel tmt bar rebar construction iron structural isi qco',
        scheme: 'ISI MARK SCHEME I (COMPULSORY)',
        qco_status: 'Mandatory QCO: Active',
        qco_number: 'Ministry of Steel QCO — Steel & Steel Products',
        effective_date: '2012-09-12',
        summary: 'Covers Fe 415, Fe 500, Fe 550, and Fe 600 thermo-mechanically treated (TMT) steel reinforcement bars used in civil infrastructure.',
        clauses_json: JSON.stringify([
          { clause: 'Clause 5', title: 'Chemical Composition (Carbon, Sulphur, Phosphorus)', requirement: 'Strict ladle and product analysis limits for weldability and ductility.' },
          { clause: 'Clause 8', title: 'Tensile Strength, Elongation & Bend/Rebend', requirement: 'Minimum 0.2% proof stress and elongation compliance per grade.' }
        ]),
        testing_params_json: JSON.stringify([
          'Clause 5: Spectrometer Chemical Composition Check',
          'Clause 8: UTM Tensile, Yield & Bend/Rebend Test',
          'In-House Mill Lab Calibration Certificate',
          'Embossment of Brand + Grade + ISI CM/L Number'
        ]),
        lab_requirements: 'Requires full-scale in-house metallurgical testing laboratory at the rolling mill and BIS officer inspection.',
        marking_rules: 'Rolled bar embossment plus metal tag carrying ISI Mark and CM/L number.'
      }
    ];

    const insertMany = db.transaction((items: typeof seedStandards) => {
      for (const item of items) {
        insertStd.run(item);
      }
    });
    insertMany(seedStandards);
  }

  const existingUpdates = db.prepare('SELECT COUNT(*) AS count FROM qco_updates').get() as { count: number };
  if (existingUpdates.count === 0) {
    const insertUpdate = db.prepare(`
      INSERT INTO qco_updates (
        standard_code, title, ministry, effective_date, severity, summary, impact_products, gazette_ref
      ) VALUES (
        @standard_code, @title, @ministry, @effective_date, @severity, @summary, @impact_products, @gazette_ref
      )
    `);

    const seedUpdates = [
      {
        standard_code: 'IS 13252 (Part 1) & IS 16333 (Part 3)',
        title: 'Dual Mandatory Compliance for Mobile Phone Handsets under CRS',
        ministry: 'Ministry of Electronics & IT (MeitY)',
        effective_date: 'Active Enforcement (2026)',
        severity: 'Critical QCO',
        summary: 'QCO Alert: Mobile Phone Handsets require mandatory compliance with both IS 13252 (Part 1) & IS 16333 (Part 3) prior to import or sale in India.',
        impact_products: 'Smartphones, Feature Phones, 5G Handsets, Rugged Mobile Terminals',
        gazette_ref: 'S.O. 2357(E) & S.O. 3194(E)'
      },
      {
        standard_code: 'IS 16046 (Part 2) : 2018',
        title: 'Strict Cell-to-Pack Traceability & NABL Lab Renewal Mandate',
        ministry: 'Ministry of Electronics & IT (MeitY)',
        effective_date: '2026-06-30',
        severity: 'High Priority',
        summary: 'All CRS registrations for mobile phone lithium-ion battery packs must maintain active NABL calibration records and linked cell R-numbers during surveillance renewals.',
        impact_products: 'Lithium-Ion Cells, Smartphone Batteries, Power Banks',
        gazette_ref: 'BIS/CRS/Circular-2026/04'
      },
      {
        standard_code: 'IS 302 (Part 1) : 2024',
        title: 'Transition Window to IS 302 (Part 1) : 2024 for Electrical Appliances',
        ministry: 'DPIIT — Ministry of Commerce & Industry',
        effective_date: '2026-09-01',
        severity: 'Amendment',
        summary: 'Manufacturers holding ISI licences under the 2008 edition must submit updated lab test reports conforming to IS 302 (Part 1) : 2024 before the transition cutoff.',
        impact_products: 'Domestic & Commercial Electrical Appliances (Up to 250V)',
        gazette_ref: 'G.S.R. 542(E) / DPIIT-QCO-2024'
      },
      {
        standard_code: 'IS 13252 (Part 1) — USB-C Adapters',
        title: 'Common Charger & USB Type-C Interoperability Alignment',
        ministry: 'Department of Consumer Affairs & MeitY',
        effective_date: '2026-11-15',
        severity: 'Advisory',
        summary: 'Mobile phone manufacturers and charger OEMs transitioning to USB Type-C PD adapters must verify updated dielectric and thermal profiles alongside CRS E-labeling.',
        impact_products: 'Mobile Chargers, Fast Adapters, Smartphones, Tablets',
        gazette_ref: 'BIS LITD 14 / CRS-2026-11'
      },
      {
        standard_code: 'IS 10322 (Part 5 / Sec 1)',
        title: 'Updated Surveillance Sampling Protocol for LED Luminaires',
        ministry: 'Ministry of Electronics & IT (MeitY)',
        effective_date: '2026-08-01',
        severity: 'Compliance Notice',
        summary: 'Online market surveillance samples drawn from e-commerce marketplaces must verify matching CRS R-number markings on both carton and luminaire body.',
        impact_products: 'LED Lamps, Fixed Luminaires, Street Lights',
        gazette_ref: 'BIS/CMD-III/CRS-2026/19'
      }
    ];

    const insertManyUpdates = db.transaction((items: typeof seedUpdates) => {
      for (const item of items) {
        insertUpdate.run(item);
      }
    });
    insertManyUpdates(seedUpdates);
  }
}
