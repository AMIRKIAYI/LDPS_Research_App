require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const User = require('./models/User');
const School = require('./models/School');
const Stream = require('./models/Stream');
const Learner = require('./models/Learner');

async function run() {
  await connectDB();
  console.log('Clearing collections…');
  await Promise.all([
    User.deleteMany({}), School.deleteMany({}),
    Stream.deleteMany({}), Learner.deleteMany({}),
  ]);

  // Schools
  const schoolDefs = [
    { schoolCode: 'GAR-T-01', name: 'Garissa Primary A', condition: 'LDPS', pairId: 'P1', enrollmentG79: 210, teachersG79: 12, pupilTeacherRatio: 17.5 },
    { schoolCode: 'GAR-T-02', name: 'Garissa Primary B', condition: 'ROUTINE', pairId: 'P1', enrollmentG79: 205, teachersG79: 11, pupilTeacherRatio: 18.6 },
    { schoolCode: 'GAR-T-03', name: 'Township Junior 1', condition: 'LDPS', pairId: 'P2', enrollmentG79: 220, teachersG79: 13, pupilTeacherRatio: 16.9 },
    { schoolCode: 'GAR-T-04', name: 'Township Junior 2', condition: 'ROUTINE', pairId: 'P2', enrollmentG79: 215, teachersG79: 12, pupilTeacherRatio: 17.9 },
    { schoolCode: 'GAR-T-05', name: 'Central Junior A', condition: 'LDPS', pairId: 'P3', enrollmentG79: 200, teachersG79: 11, pupilTeacherRatio: 18.2 },
    { schoolCode: 'GAR-T-06', name: 'Central Junior B', condition: 'ROUTINE', pairId: 'P3', enrollmentG79: 198, teachersG79: 10, pupilTeacherRatio: 19.8 },
    { schoolCode: 'GAR-T-07', name: 'East Junior A', condition: 'LDPS', pairId: 'P4', enrollmentG79: 225, teachersG79: 13, pupilTeacherRatio: 17.3 },
    { schoolCode: 'GAR-T-08', name: 'East Junior B', condition: 'ROUTINE', pairId: 'P4', enrollmentG79: 220, teachersG79: 12, pupilTeacherRatio: 18.3 },
  ];
  const schools = await School.insertMany(schoolDefs);
  console.log(`✓ ${schools.length} schools created`);

  // Streams (3 per school, G7A, G8A, G9A)
  const streamDocs = [];
  for (const s of schools) {
    for (const g of [7, 8, 9]) {
      streamDocs.push({
        streamCode: `${s.schoolCode}-G${g}A`,
        school: s._id,
        grade: g,
      });
    }
  }
  const streams = await Stream.insertMany(streamDocs);
  console.log(`✓ ${streams.length} streams created`);

  // Learners (8 per stream for demo)
  const learnerDocs = [];
  let n = 1;
  for (const st of streams) {
    for (let i = 0; i < 8; i++) {
      const att = 70 + Math.floor(Math.random() * 30);
      const asm = 60 + Math.floor(Math.random() * 40);
      learnerDocs.push({
        studyId: `LDPS-${String(n).padStart(5, '0')}`,
        stream: st._id,
        school: st.school,
        grade: st.grade,
        gender: Math.random() > 0.5 ? 'F' : 'M',
        priorTermAttendanceRate: att,
        priorTermAssessmentContinuity: asm,
      });
      n++;
    }
  }
  const learners = await Learner.insertMany(learnerDocs);
  console.log(`✓ ${learners.length} learners created`);

  // Users
  const hash = await bcrypt.hash('demo', 10);
  const users = [
    { email: 'researcher@ldps.ke', name: 'Dr. Researcher', role: 'RESEARCHER', passwordHash: hash },
    { email: 'head.gar-t-01@ldps.ke', name: 'Headteacher GAR-T-01', role: 'HEADTEACHER', school: schools[0]._id, passwordHash: hash },
    { email: 'head.gar-t-02@ldps.ke', name: 'Headteacher GAR-T-02', role: 'HEADTEACHER', school: schools[1]._id, passwordHash: hash },
    { email: 'teacher1@ldps.ke', name: 'Teacher One', role: 'TEACHER', school: schools[0]._id, teacherRole: 'CLASS_TEACHER', passwordHash: hash },
    { email: 'teacher2@ldps.ke', name: 'Teacher Two', role: 'TEACHER', school: schools[0]._id, teacherRole: 'LEARNING_AREA_TEACHER', passwordHash: hash },
  ];
  const createdUsers = await User.insertMany(users);
  console.log(`✓ ${createdUsers.length} users created`);

  console.log('\n=== Demo accounts (password: demo) ===');
  users.forEach(u => console.log(`  ${u.email}  (${u.role})`));

  await mongoose.disconnect();
  console.log('\n✓ Seed complete');
}

run().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});