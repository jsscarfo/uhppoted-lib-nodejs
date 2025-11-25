const uhppoted = require('./index.js');

// --- Configuration ---
const TIMEOUT = 5000;
const DEBUG = true;
const CONTROLLER_IP = '192.168.1.251';
const CONTROLLER_ID = 423137967; 
// --- End Configuration ---

console.log('--- UHPPOTE Final Diagnosis ---');
console.log('Attempting connection with no broadcast...');
console.log(`  - ID:      ${CONTROLLER_ID}`);
console.log(`  - IP:      ${CONTROLLER_IP}\n`);

// Minimal configuration with no broadcast address
const config = new uhppoted.Config(
  'diagnose-no-broadcast',
  '0.0.0.0',       // Bind address
  null,            // No broadcast address
  '0.0.0.0:60001', // Listen address
  TIMEOUT,
  [{ deviceId: CONTROLLER_ID, address: CONTROLLER_IP }],
  DEBUG
);

async function runDiagnosis() {
  try {
    console.log('Sending get-device command...');
    const deviceInfo = await uhppoted.getDevice(config, CONTROLLER_ID);

    console.log('\n✅ SUCCESS! Received response from controller.');
    console.log('------------------------------------------');
    console.log('Device Information:', JSON.stringify(deviceInfo, null, 2));
    console.log('------------------------------------------');

  } catch (error) {
    console.error('\n❌ FAILURE! Could not get a response.');
    console.error('------------------------------------------');
    console.error('Error details:', error.message);
    console.error('------------------------------------------');
    console.log('\nFinal diagnosis: The issue is likely with the network environment or Node.js permissions.');
    console.log('Please check for any system-level restrictions on UDP packet transmission.');
  }
}

runDiagnosis(); 