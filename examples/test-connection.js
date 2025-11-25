const uhppoted = require('uhppoted');
const ctx = require('./common.js');

// --- Hardcoded Configuration ---
const CONTROLLER_ID = 423137967;
const CONTROLLER_IP = '192.168.1.251';
// --- End Configuration ---

// Override the context for this test
ctx.config.devices = [{
  deviceId: CONTROLLER_ID,
  address: CONTROLLER_IP,
  forceBroadcast: false
}];
ctx.config.debug = true;
ctx.config.timeout = 5000;


async function runTest() {
  console.log('--- Running Modified Official Example ---');
  console.log(`Attempting to connect to controller:`);
  console.log(`  - ID:      ${CONTROLLER_ID}`);
  console.log(`  - IP:      ${CONTROLLER_IP}\n`);

  try {
    // Test 1: Standard UDP request
    console.log('Running Test 1: Standard UDP connection...');
    const response = await uhppoted.getDevice(ctx, CONTROLLER_ID);
    console.log('✅ SUCCESS (Test 1): Received response:');
    console.log(JSON.stringify(response, null, 2));

  } catch (err) {
    console.error(`❌ FAILURE (Test 1): ${err.message}\n`);

    try {
        // Test 2: TCP request as a fallback
        console.log('Running Test 2: TCP connection (fallback)...');
        const tcpResponse = await uhppoted.getDevice(ctx, { id: CONTROLLER_ID, address: CONTROLLER_IP, protocol: 'tcp' });
        console.log('✅ SUCCESS (Test 2): Received response via TCP:');
        console.log(JSON.stringify(tcpResponse, null, 2));

    } catch (tcpErr) {
        console.error(`❌ FAILURE (Test 2): ${tcpErr.message}\n`);
        console.log('Conclusion: Both UDP and TCP connections failed. This strongly suggests a compatibility or deep network issue.');
    }
  }
}

runTest(); 