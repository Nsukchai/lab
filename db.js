// Database state manager for Lab Workflow Prototype
// Stores data in localStorage to persist across page refreshes

const STORAGE_KEY = 'lab_workflow_db_v1';

// Seed data to make the prototype look fully operational on first load
const SEED_DATA = [
  {
    id: 'LAB-2026-001',
    patient: {
      firstName: 'Samantha',
      lastName: 'Vance',
      dob: '1988-04-12',
      gender: 'Female',
      maritalStatus: 'Married',
      race: 'WH',
      address: '742 Evergreen Terrace',
      city: 'Springfield',
      state: 'IL',
      zipcode: '62704',
      chartNumber: 'C-98213',
      medicaidNumber: '',
      providerName: 'Dr. Julius Hibbert',
      providerId: 'NPI-882910'
    },
    specimen: {
      type: 'Swab',
      source: 'Nasopharynx',
      dateCollected: '2026-07-06',
      timeCollected: '08:30',
      temperature: '4.2', // Target 2-8°C
      tubeExpiration: '2027-12-01',
      dateReceived: '2026-07-06 09:15'
    },
    submitter: {
      facilityName: 'Springfield General Hospital',
      contactPerson: 'Nurse Edna',
      phone: '555-0199'
    },
    tests: ['influenza', 'resp_panel'],
    status: 'Processing', // Processing, In Review, Finalized, Rejected
    virologyStatus: 'In Progress', // Pending, In Progress, Completed, Not Required
    immunologyStatus: 'Not Required',
    virologyResults: {},
    immunologyResults: {},
    history: [
      { step: 'Intake logged by front desk', time: '2026-07-06 09:15' },
      { step: 'Sample routed to Virology Laboratory', time: '2026-07-06 09:20' }
    ]
  },
  {
    id: 'LAB-2026-002',
    patient: {
      firstName: 'Marcus',
      lastName: 'Chen',
      dob: '1995-11-23',
      gender: 'Male',
      maritalStatus: 'Single',
      race: 'AP',
      address: '128 Lotus Lane',
      city: 'Seattle',
      state: 'WA',
      zipcode: '98101',
      chartNumber: 'C-10928',
      medicaidNumber: 'MC-882031',
      providerName: 'Dr. Helen Cho',
      providerId: 'NPI-112093'
    },
    specimen: {
      type: 'Original Material',
      source: 'Serum (Acute / Convalescent)',
      dateCollected: '2026-07-05',
      timeCollected: '14:15',
      temperature: '3.8',
      tubeExpiration: '2028-02-15',
      dateReceived: '2026-07-05 16:00'
    },
    submitter: {
      facilityName: 'U-District Community Clinic',
      contactPerson: 'Dr. Chen',
      phone: '555-0242'
    },
    tests: ['hep_c', 'rubella'],
    status: 'Processing',
    virologyStatus: 'Not Required',
    immunologyStatus: 'In Progress',
    virologyResults: {},
    immunologyResults: {
      rubella: { value: 'Reactive (1.8 IU/mL)', status: 'Completed' }
    },
    history: [
      { step: 'Intake logged by clinic staff', time: '2026-07-05 16:00' },
      { step: 'Sample routed to Immunology Serology Lab', time: '2026-07-05 16:15' },
      { step: 'Rubella IgG antibody assay run by Lab Tech A. Carter', time: '2026-07-06 10:12' }
    ]
  },
  {
    id: 'LAB-2026-003',
    patient: {
      firstName: 'Eleanor',
      lastName: 'Rigby',
      dob: '1940-08-29',
      gender: 'Female',
      maritalStatus: 'Single',
      race: 'WH',
      address: '9 Chapel Street',
      city: 'Boston',
      state: 'MA',
      zipcode: '02108',
      chartNumber: 'C-00942',
      medicaidNumber: '',
      providerName: 'Dr. Robert McKenzie',
      providerId: 'NPI-003920'
    },
    specimen: {
      type: 'Swab',
      source: 'Oropharynx',
      dateCollected: '2026-07-06',
      timeCollected: '07:00',
      temperature: '12.5', // High temperature!
      tubeExpiration: '2026-05-12', // Expired!
      dateReceived: '2026-07-06 08:30'
    },
    submitter: {
      facilityName: 'St. Jude Health Center',
      contactPerson: 'Father McKenzie',
      phone: '555-0810'
    },
    tests: ['influenza'],
    status: 'Rejected',
    rejectionReason: 'Specimen temp too high (12.5°C) and collection tube expired (2026-05-12). Re-sampling requested.',
    virologyStatus: 'Not Required',
    immunologyStatus: 'Not Required',
    virologyResults: {},
    immunologyResults: {},
    history: [
      { step: 'Intake scanned by front desk', time: '2026-07-06 08:30' },
      { step: 'Specimen rejected: Temperature alert & expired tube', time: '2026-07-06 08:35' }
    ]
  },
  {
    id: 'LAB-2026-004',
    patient: {
      firstName: 'Darnell',
      lastName: 'Jackson',
      dob: '1974-06-18',
      gender: 'Male',
      maritalStatus: 'Divorced',
      race: 'BL',
      address: '42 Oak Boulevard',
      city: 'Atlanta',
      state: 'GA',
      zipcode: '30303',
      chartNumber: 'C-77402',
      medicaidNumber: '',
      providerName: 'Dr. Lisa Cuddy',
      providerId: 'NPI-774910'
    },
    specimen: {
      type: 'Aspirate/Wash',
      source: 'Blood',
      dateCollected: '2026-07-04',
      timeCollected: '10:00',
      temperature: '5.1',
      tubeExpiration: '2027-09-30',
      dateReceived: '2026-07-04 11:30'
    },
    submitter: {
      facilityName: 'Princeton Plainsboro Clinic',
      contactPerson: 'Dr. Eric Foreman',
      phone: '555-0155'
    },
    tests: ['influenza', 'hep_b'],
    status: 'In Review', // Both tests finished, pathologist signoff pending
    virologyStatus: 'Completed',
    immunologyStatus: 'Completed',
    virologyResults: {
      influenza: { value: 'Negative for Influenza A/B via RT-PCR', status: 'Completed', technician: 'Jane Doe', date: '2026-07-05 09:30' }
    },
    immunologyResults: {
      hep_b: { value: 'Non-reactive (HBsAg negative)', status: 'Completed', technician: 'Mark Smith', date: '2026-07-05 14:45' }
    },
    history: [
      { step: 'Intake logged', time: '2026-07-04 11:30' },
      { step: 'Sample routed to Virology & Immunology labs', time: '2026-07-04 11:45' },
      { step: 'Virology testing completed by Jane Doe', time: '2026-07-05 09:30' },
      { step: 'Immunology testing completed by Mark Smith', time: '2026-07-05 14:45' },
      { step: 'Sent to Pathologist Review', time: '2026-07-05 15:00' }
    ]
  },
  {
    id: 'LAB-2026-005',
    patient: {
      firstName: 'Emily',
      lastName: 'Watson',
      dob: '2001-09-05',
      gender: 'Female',
      maritalStatus: 'Single',
      race: 'WH',
      address: '14 River Road',
      city: 'Minneapolis',
      state: 'MN',
      zipcode: '55401',
      chartNumber: 'C-44591',
      medicaidNumber: 'MC-223910',
      providerName: 'Dr. Gregory House',
      providerId: 'NPI-102930'
    },
    specimen: {
      type: 'Swab',
      source: 'Blood',
      dateCollected: '2026-07-02',
      timeCollected: '08:00',
      temperature: '4.8',
      tubeExpiration: '2027-01-10',
      dateReceived: '2026-07-02 10:15'
    },
    submitter: {
      facilityName: 'University Medical Center',
      contactPerson: 'Dr. Allison Cameron',
      phone: '555-0104'
    },
    tests: ['dengue'],
    status: 'Finalized',
    virologyStatus: 'Completed',
    immunologyStatus: 'Not Required',
    virologyResults: {
      dengue: { value: 'Positive - Dengue Virus Type 1 Detected (Ct: 22.4)', status: 'Completed', technician: 'Jane Doe', date: '2026-07-03 11:00' }
    },
    immunologyResults: {},
    pathologistReview: {
      signedBy: 'Dr. Robert Chase, MD',
      signedAt: '2026-07-03 15:30',
      notes: 'Findings consistent with acute Dengue Virus infection. Recommend monitoring platelet counts and hydration.'
    },
    history: [
      { step: 'Intake logged', time: '2026-07-02 10:15' },
      { step: 'Sample routed to Virology Laboratory', time: '2026-07-02 10:30' },
      { step: 'Virology testing completed by Jane Doe', time: '2026-07-03 11:00' },
      { step: 'Sent to Pathologist Review', time: '2026-07-03 11:15' },
      { step: 'Final report signed by Dr. Robert Chase', time: '2026-07-03 15:30' }
    ]
  }
];

class LabDatabase {
  constructor() {
    this.storageKey = STORAGE_KEY;
    this.init();
  }

  init() {
    if (!localStorage.getItem(this.storageKey)) {
      localStorage.setItem(this.storageKey, JSON.stringify(SEED_DATA));
    }
  }

  getSpecimens() {
    try {
      return JSON.parse(localStorage.getItem(this.storageKey)) || [];
    } catch (e) {
      console.error('Error reading lab database', e);
      return [];
    }
  }

  saveSpecimens(specimens) {
    localStorage.setItem(this.storageKey, JSON.stringify(specimens));
  }

  getSpecimenById(id) {
    return this.getSpecimens().find(s => s.id === id);
  }

  // Create a new specimen from the Intake form
  createSpecimen(formData) {
    const specimens = this.getSpecimens();
    
    // Generate laboratory code
    const year = new Date().getFullYear();
    const count = specimens.length + 1;
    const padCount = String(count).padStart(3, '0');
    const id = `LAB-${year}-${padCount}`;
    
    const now = new Date();
    const dateReceivedStr = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);

    // Determine target departments based on tests
    const virologyTests = ['influenza', 'resp_panel', 'norovirus', 'arbovirus', 'dengue', 'orthopox', 'mers_cov'];
    const immunologyTests = ['hep_b', 'hep_b_imm', 'hep_c', 'rubella', 'mumps'];
    
    let hasVirology = false;
    let hasImmunology = false;

    formData.tests.forEach(test => {
      if (virologyTests.includes(test)) hasVirology = true;
      if (immunologyTests.includes(test)) hasImmunology = true;
      // Default to Virology if other test
      if (test === 'other') {
        hasVirology = true;
      }
    });

    const isRejected = parseFloat(formData.specimen.temperature) > 8.0 || 
                       parseFloat(formData.specimen.temperature) < 2.0 ||
                       new Date(formData.specimen.tubeExpiration) < new Date();

    const status = isRejected ? 'Rejected' : 'Processing';
    const virologyStatus = hasVirology && !isRejected ? 'Pending' : 'Not Required';
    const immunologyStatus = hasImmunology && !isRejected ? 'Pending' : 'Not Required';

    const newSpecimen = {
      id,
      patient: formData.patient,
      specimen: {
        ...formData.specimen,
        dateReceived: dateReceivedStr
      },
      submitter: formData.submitter,
      tests: formData.tests,
      status,
      virologyStatus,
      immunologyStatus,
      virologyResults: {},
      immunologyResults: {},
      rejectionReason: isRejected ? 
        `Specimen rejected: Temperature (${formData.specimen.temperature}°C) out of safe range (2-8°C) or tube expired.` : null,
      resampleOf: formData.resampleOf || null,
      history: [
        { step: formData.resampleOf ? `Intake logged as re-sample of ${formData.resampleOf}` : 'Intake logged by front desk', time: dateReceivedStr }
      ]
    };

    if (isRejected) {
      newSpecimen.history.push({ step: 'Specimen rejected upon receipt', time: dateReceivedStr });
    } else {
      if (hasVirology) {
        newSpecimen.history.push({ step: 'Routed to Virology Laboratory', time: dateReceivedStr });
      }
      if (hasImmunology) {
        newSpecimen.history.push({ step: 'Routed to Immunology / Serology Laboratory', time: dateReceivedStr });
      }
    }

    if (formData.resampleOf) {
      const parentSpecimen = specimens.find(s => s.id === formData.resampleOf);
      if (parentSpecimen) {
        parentSpecimen.resampledAs = id;
        parentSpecimen.history.push({
          step: `Re-sample logged: linked to new specimen ${id}`,
          time: dateReceivedStr
        });
      }
    }

    specimens.unshift(newSpecimen); // Add to beginning of array
    this.saveSpecimens(specimens);
    return newSpecimen;
  }

  // Update Virology Results
  updateVirologyResults(id, results, technician) {
    const specimens = this.getSpecimens();
    const specimen = specimens.find(s => s.id === id);
    if (!specimen) return false;

    const now = new Date();
    const timeStr = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);

    // Save individual test results
    Object.keys(results).forEach(testKey => {
      specimen.virologyResults[testKey] = {
        value: results[testKey],
        status: 'Completed',
        technician,
        date: timeStr
      };
    });

    specimen.virologyStatus = 'Completed';
    specimen.history.push({
      step: `Virology testing completed by ${technician}`,
      time: timeStr
    });

    // If immunology is also required and completed (or not required), move to 'In Review'
    if (specimen.immunologyStatus === 'Completed' || specimen.immunologyStatus === 'Not Required') {
      specimen.status = 'In Review';
      specimen.history.push({
        step: 'Sent to Pathologist Review',
        time: timeStr
      });
    }

    this.saveSpecimens(specimens);
    return specimen;
  }

  // Update Immunology Results
  updateImmunologyResults(id, results, technician) {
    const specimens = this.getSpecimens();
    const specimen = specimens.find(s => s.id === id);
    if (!specimen) return false;

    const now = new Date();
    const timeStr = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);

    // Save individual test results
    Object.keys(results).forEach(testKey => {
      specimen.immunologyResults[testKey] = {
        value: results[testKey],
        status: 'Completed',
        technician,
        date: timeStr
      };
    });

    specimen.immunologyStatus = 'Completed';
    specimen.history.push({
      step: `Immunology testing completed by ${technician}`,
      time: timeStr
    });

    // If virology is also required and completed (or not required), move to 'In Review'
    if (specimen.virologyStatus === 'Completed' || specimen.virologyStatus === 'Not Required') {
      specimen.status = 'In Review';
      specimen.history.push({
        step: 'Sent to Pathologist Review',
        time: timeStr
      });
    }

    this.saveSpecimens(specimens);
    return specimen;
  }

  // Pathologist Final Sign-off
  finalizeSpecimen(id, pathologistName, notes) {
    const specimens = this.getSpecimens();
    const specimen = specimens.find(s => s.id === id);
    if (!specimen) return false;

    const now = new Date();
    const timeStr = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);

    specimen.status = 'Finalized';
    specimen.pathologistReview = {
      signedBy: pathologistName,
      signedAt: timeStr,
      notes
    };
    specimen.history.push({
      step: `Final report approved & signed by ${pathologistName}`,
      time: timeStr
    });

    this.saveSpecimens(specimens);
    return specimen;
  }

  // Reset database to seed data
  resetDatabase() {
    localStorage.setItem(this.storageKey, JSON.stringify(SEED_DATA));
  }

  // Generate random specimen for simulation
  generateRandomSpecimen() {
    const FIRST_NAMES = ['Aiden', 'Sophia', 'Liam', 'Olivia', 'Noah', 'Ava', 'Jackson', 'Isabella', 'Lucas', 'Mia'];
    const LAST_NAMES = ['Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas'];
    const STREETS = ['123 Maple St', '456 Oak Ave', '789 Pine Rd', '101 Cedar Ln', '202 Birch Dr'];
    const CITIES = ['Chicago', 'Dallas', 'Boston', 'Phoenix', 'Denver'];
    const STATES = ['IL', 'TX', 'MA', 'AZ', 'CO'];
    const ZIPCODES = ['60601', '75201', '02108', '85001', '80201'];
    const PROVIDERS = ['Dr. Sarah Carter', 'Dr. David Lee', 'Dr. Elena Rostova', 'Dr. Marcus Vance'];
    const FACILITIES = ['Metro Health Clinic', 'Downtown Urgent Care', 'Valley Medical Center', 'Northside Family Practice'];
    const CONTACTS = ['Nurse Nancy', 'Tech Tim', 'Coord Carla', 'Nurse Ned'];
    
    const VIROLOGY_TESTS = ['influenza', 'resp_panel', 'norovirus', 'arbovirus', 'dengue', 'orthopox', 'mers_cov'];
    const IMMUNOLOGY_TESTS = ['hep_b', 'hep_b_imm', 'hep_c', 'rubella', 'mumps'];

    const randElement = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const randRange = (min, max) => (Math.random() * (max - min) + min).toFixed(1);
    
    const first = randElement(FIRST_NAMES);
    const last = randElement(LAST_NAMES);
    const isMale = Math.random() > 0.5;
    
    const selectedTests = [];
    const testTypes = [...VIROLOGY_TESTS, ...IMMUNOLOGY_TESTS];
    const numTests = Math.floor(Math.random() * 2) + 1;
    for (let i = 0; i < numTests; i++) {
      const t = randElement(testTypes);
      if (!selectedTests.includes(t)) {
        selectedTests.push(t);
      }
    }
    if (selectedTests.length === 0) selectedTests.push('influenza');

    let temp = randRange(2.5, 7.5);
    if (Math.random() < 0.15) {
      temp = Math.random() > 0.5 ? randRange(8.5, 14.0) : randRange(-2.0, 1.5);
    }
    
    let expDate = new Date(Date.now() + 365*24*60*60*1000).toISOString().slice(0, 10);
    if (Math.random() < 0.05) {
      expDate = new Date(Date.now() - 30*24*60*60*1000).toISOString().slice(0, 10);
    }

    const today = new Date().toISOString().slice(0, 10);
    const timeCollect = new Date().toTimeString().slice(0, 5);

    const formData = {
      patient: {
        firstName: first,
        lastName: last,
        dob: `${Math.floor(Math.random() * 40) + 1965}-0${Math.floor(Math.random() * 9) + 1}-${Math.floor(Math.random() * 20) + 10}`,
        gender: isMale ? 'Male' : 'Female',
        maritalStatus: randElement(['Single', 'Married', 'Divorced']),
        race: randElement(['WH', 'BL', 'AP', 'MR', 'UK']),
        address: randElement(STREETS),
        city: randElement(CITIES),
        state: randElement(STATES),
        zipcode: randElement(ZIPCODES),
        chartNumber: `C-${Math.floor(Math.random() * 90000) + 10000}`,
        medicaidNumber: Math.random() > 0.7 ? `MC-${Math.floor(Math.random() * 900000) + 100000}` : '',
        providerName: randElement(PROVIDERS),
        providerId: `NPI-${Math.floor(Math.random() * 900000) + 100000}`
      },
      specimen: {
        type: randElement(['Swab', 'Blood', 'Tissue', 'Original Material']),
        source: randElement(['Nasopharynx', 'Nasal', 'Oropharynx', 'Blood', 'CSF']),
        dateCollected: today,
        timeCollected: timeCollect,
        temperature: temp,
        tubeExpiration: expDate
      },
      submitter: {
        facilityName: randElement(FACILITIES),
        contactPerson: randElement(CONTACTS),
        phone: `555-0${Math.floor(Math.random() * 900) + 100}`
      },
      tests: selectedTests
    };

    return this.createSpecimen(formData);
  }

  // Automate pending laboratory assays in queues
  runAutoAnalyzerForQueues() {
    const specimens = this.getSpecimens();
    let count = 0;
    
    const virologyTestsKeys = ['influenza', 'resp_panel', 'norovirus', 'arbovirus', 'dengue', 'orthopox', 'mers_cov', 'other'];
    const immunologyTestsKeys = ['hep_b', 'hep_b_imm', 'hep_c', 'rubella', 'mumps'];

    specimens.forEach(specimen => {
      if (specimen.status !== 'Processing') return;
      
      let updated = false;
      const now = new Date();
      const timeStr = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);

      // Auto-fill Virology
      if (specimen.virologyStatus === 'Pending' || specimen.virologyStatus === 'In Progress') {
        const vTests = specimen.tests.filter(t => virologyTestsKeys.includes(t));
        const results = {};
        vTests.forEach(testKey => {
          const isPos = Math.random() > 0.7;
          const val = isPos ? 'Positive - DNA/RNA detected' : 'Negative - Target sequence not detected';
          const note = isPos ? ` (Notes: Ct ${ (Math.random()*10 + 18).toFixed(1) })` : '';
          results[testKey] = val + note;
        });
        
        // Update inline
        Object.keys(results).forEach(testKey => {
          specimen.virologyResults[testKey] = {
            value: results[testKey],
            status: 'Completed',
            technician: 'RoboAnalyzer-V1',
            date: timeStr
          };
        });
        specimen.virologyStatus = 'Completed';
        specimen.history.push({
          step: 'Virology testing completed by RoboAnalyzer-V1',
          time: timeStr
        });
        updated = true;
      }

      // Auto-fill Immunology
      if (specimen.immunologyStatus === 'Pending' || specimen.immunologyStatus === 'In Progress') {
        const iTests = specimen.tests.filter(t => immunologyTestsKeys.includes(t));
        const results = {};
        iTests.forEach(testKey => {
          const isPos = Math.random() > 0.6;
          const val = isPos ? 'Reactive (Positive)' : 'Non-reactive (Negative)';
          const valUnit = testKey === 'hep_b_imm' || testKey === 'rubella' || testKey === 'mumps' ? 
                          ` (Titer: ${(Math.random()*15).toFixed(2)} IU/mL)` : '';
          results[testKey] = val + valUnit;
        });
        
        // Update inline
        Object.keys(results).forEach(testKey => {
          specimen.immunologyResults[testKey] = {
            value: results[testKey],
            status: 'Completed',
            technician: 'RoboTitrator-I5',
            date: timeStr
          };
        });
        specimen.immunologyStatus = 'Completed';
        specimen.history.push({
          step: 'Immunology testing completed by RoboTitrator-I5',
          time: timeStr
        });
        updated = true;
      }

      if (updated) {
        count++;
        if (specimen.virologyStatus === 'Completed' || specimen.virologyStatus === 'Not Required') {
          if (specimen.immunologyStatus === 'Completed' || specimen.immunologyStatus === 'Not Required') {
            specimen.status = 'In Review';
            specimen.history.push({
              step: 'Sent to Pathologist Review',
              time: timeStr
            });
          }
        }
      }
    });

    if (count > 0) {
      this.saveSpecimens(specimens);
    }
    return count;
  }

  // Automate approval of pathologist review queue
  autoApproveReviewQueue() {
    const specimens = this.getSpecimens();
    let count = 0;
    const now = new Date();
    const timeStr = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);

    specimens.forEach(specimen => {
      if (specimen.status === 'In Review') {
        specimen.status = 'Finalized';
        specimen.pathologistReview = {
          signedBy: 'Dr. Robert Chase, MD (Auto)',
          signedAt: timeStr,
          notes: 'Batch validation run. Results confirmed and authorized.'
        };
        specimen.history.push({
          step: 'Final report approved & signed by Dr. Robert Chase, MD (Auto)',
          time: timeStr
        });
        count++;
      }
    });

    if (count > 0) {
      this.saveSpecimens(specimens);
    }
    return count;
  }
}

// Export singleton instance
window.db = new LabDatabase();
