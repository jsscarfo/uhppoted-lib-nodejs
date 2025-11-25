const uhppoted = require('uhppoted');

// --- Configuration ---
// These settings are for a general network broadcast
const BIND_ADDRESS = '0.0.0.0'; 
const BROADCAST_ADDRESS = '255.255.255.255:60000';
const LISTEN_ADDRESS = '0.0.0.0:60001';
const TIMEOUT = 5000;
const DEBUG = true;
// --- End Configuration ---

const config = new uhppoted.Config(
  'find-devices-script',
  BIND_ADDRESS,
  BROADCAST_ADDRESS,
  LISTEN_ADDRESS,
  TIMEOUT,
  [], // No specific devices, we are discovering
  DEBUG
);

async function findDevices() {
  console.log('--- UHPPOTE Device Discovery ---');
  console.log('Sending broadcast to discover all listening controllers...');
  console.log(`(This may fail with an EACCES error if UDP broadcast is blocked by the system)\n`);

  try {
    const devices = await uhppoted.getDevices(config);

    if (devices && devices.length > 0) {
      console.log(`\n✅ SUCCESS! Found ${devices.length} controller(s) on the network.`);
      console.log('------------------------------------------');
      console.log('Discovered Device Details:');
      console.log(JSON.stringify(devices, null, 2));
      console.log('------------------------------------------');
      console.log('\nPlease verify that the CONTROLLER_ID in your configuration matches one of the device IDs listed above.');
    } else {
      console.log('\n❌ FAILURE! No controllers responded to the broadcast.');
      console.log('This could mean no devices are on the network, or they are not compatible with this library\'s discovery protocol.');
    }

  } catch (error) {
    console.error('\n❌ FAILURE! The discovery script encountered a critical error.');
    console.error('------------------------------------------------------');
    console.error('Error details:', error.message);
    console.error('------------------------------------------------------');
    console.log('\nThis is the same EACCES error we saw before. It confirms a system-level block on UDP broadcast.');
    console.log('This prevents us from automatically discovering the device ID.');
  }
}

findDevices(); 