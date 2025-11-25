const express = require('express');
const bodyParser = require('body-parser');
const uhppoted = require('./index.js');

const app = express();
const port = process.env.PORT || 3000;

// In-memory user store (for demonstration purposes)
const users = [
  {
    username: 'ACAdmin',
    password: 'iRiLwQY7kY9hzw6'
  }
];

// UHPPOTE Controller Configuration
// These should be environment variables in production
const BIND_ADDRESS = process.env.BIND_ADDRESS || '0.0.0.0'; // Reverted to 0.0.0.0 for broader compatibility
const BROADCAST_ADDRESS = process.env.BROADCAST_ADDRESS || '192.168.1.255:60000';
const LISTEN_ADDRESS = process.env.LISTEN_ADDRESS || '0.0.0.0:60001';
const TIMEOUT = parseInt(process.env.TIMEOUT) || 2500;
const DEBUG = process.env.DEBUG === 'true' || false;
const CONTROLLER_IP = process.env.CONTROLLER_IP || '192.168.1.251';
const CONTROLLER_ID = parseInt(process.env.CONTROLLER_ID) || 423137967; // Default serial number, change if needed.

const devicesToUse = [];
if (CONTROLLER_IP) {
  console.log(`Direct connection mode enabled for controller ${CONTROLLER_ID} at ${CONTROLLER_IP}`);
  devicesToUse.push({
    deviceId: CONTROLLER_ID,
    address: CONTROLLER_IP,
    forceBroadcast: false
  });
}

// Create configuration for UHPPOTE library
const config = new uhppoted.Config(
  'web-controller',
  BIND_ADDRESS,
  BROADCAST_ADDRESS,
  LISTEN_ADDRESS,
  TIMEOUT,
  devicesToUse, // Use explicitly defined devices
  DEBUG
);

// Store discovered devices
let discoveredDevices = [];

// Function to discover controllers on the network
async function discoverControllers() {
  // If a specific IP is provided, we can try to get its status directly
  if (CONTROLLER_IP) {
    console.log(`Attempting to connect to controller ${CONTROLLER_ID} at ${CONTROLLER_IP}...`);
    try {
      const device = await uhppoted.getDevice(config, CONTROLLER_ID);
      discoveredDevices = [device];
      console.log('Successfully connected to controller:', device);
    } catch (err) {
      console.error(`Failed to connect to controller at ${CONTROLLER_IP}. Please check IP, ID, and network.`, err);
      discoveredDevices = [];
    }
    return discoveredDevices;
  }

  // Otherwise, perform network discovery
  try {
    console.log('Discovering UHPPOTE controllers on network...');
    const devices = await uhppoted.getDevices(config);
    discoveredDevices = devices;
    console.log(`Found ${devices.length} controller(s):`, devices);
    return devices;
  } catch (err) {
    console.error('Error discovering controllers:', err);
    return [];
  }
}

// Function to get controller by ID or use first available
async function getController(controllerId = null) {
  if (controllerId) {
    return controllerId;
  }

  // If we have a direct connection device, use its ID
  if (devicesToUse.length > 0) {
    return devicesToUse[0].deviceId;
  }
  
  // Use first discovered device
  if (discoveredDevices.length > 0) {
      return discoveredDevices[0].deviceId;
  }
  
  // Fallback if no devices are found
  console.warn("No discovered or configured controllers. Using fallback ID. This may fail.");
  return 405419896;
}

app.use(express.static('public'));
app.use(bodyParser.json());

app.get('/', (req, res) => {
  res.send('Web Controller API is running');
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);

  if (user) {
    res.status(200).json({ message: 'Login successful' });
  } else {
    res.status(401).json({ message: 'Invalid credentials' });
  }
});

app.post('/api/logout', (req, res) => {
  res.status(200).json({ message: 'Logout successful' });
});

// Get discovered devices
app.get('/api/devices', async (req, res) => {
  try {
    if (discoveredDevices.length === 0) {
      await discoverControllers();
    }
    res.status(200).json(discoveredDevices);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error getting devices' });
  }
});

// Get doors from actual controller
app.get('/api/doors', async (req, res) => {
  try {
    const controllerId = await getController();
    const controller = await uhppoted.getDevice(config, controllerId);
    
    // Create door list based on controller information
    const doors = [
      { id: 1, name: 'Door 1', controller: controllerId },
      { id: 2, name: 'Door 2', controller: controllerId },
      { id: 3, name: 'Door 3', controller: controllerId },
      { id: 4, name: 'Door 4', controller: controllerId }
    ];
    
    res.status(200).json(doors);
  } catch (err) {
    console.error('Error getting doors:', err);
    res.status(500).json({ message: 'Error getting doors', error: err.message });
  }
});

app.post('/api/doors/:id/open', async (req, res) => {
  try {
    const doorId = parseInt(req.params.id, 10);
    const controllerId = await getController();
    
    console.log(`Opening door ${doorId} on controller ${controllerId}...`);
    await uhppoted.openDoor(config, controllerId, doorId);
    
    res.status(200).json({ message: `Door ${doorId} opened successfully` });
  } catch (err) {
    console.error('Error opening door:', err);
    res.status(500).json({ message: 'Error opening door', error: err.message });
  }
});

// In-memory user/card store (for demonstration purposes)
let cardholders = [
    { id: 1, name: 'User 1', cardNumber: 1001, permissions: 'admin' },
    { id: 2, name: 'User 2', cardNumber: 1002, permissions: 'user' },
    { id: 3, name: 'User 3', cardNumber: 1003, permissions: 'user' }
];
let nextHolderId = 4;

app.get('/api/users', (req, res) => {
    res.status(200).json(cardholders);
});

app.post('/api/users', async (req, res) => {
    const { name, cardNumber, permissions } = req.body;
    const newUser = { id: nextHolderId++, name, cardNumber, permissions };
    cardholders.push(newUser);
    
    // Also add card to actual controller
    try {
        const controllerId = await getController();
        const validFrom = new Date().toISOString().split('T')[0];
        const validUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const doors = { 1: true, 2: true, 3: true, 4: true };
        
        await uhppoted.putCard(config, controllerId, cardNumber, validFrom, validUntil, doors);
        console.log(`Added card ${cardNumber} to controller ${controllerId}`);
    } catch (err) {
        console.error('Error adding card to controller:', err);
    }
    
    res.status(201).json(newUser);
});

app.get('/api/users/:id', (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const user = cardholders.find(u => u.id === userId);

    if (user) {
        res.status(200).json(user);
    } else {
        res.status(404).json({ message: 'User not found' });
    }
});

app.put('/api/users/:id', (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const userIndex = cardholders.findIndex(u => u.id === userId);

    if (userIndex !== -1) {
        const { name, cardNumber, permissions } = req.body;
        cardholders[userIndex] = { ...cardholders[userIndex], name, cardNumber, permissions };
        res.status(200).json(cardholders[userIndex]);
    } else {
        res.status(404).json({ message: 'User not found' });
    }
});

app.delete('/api/users/:id', async (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const userIndex = cardholders.findIndex(u => u.id === userId);

    if (userIndex !== -1) {
        const user = cardholders[userIndex];
        cardholders.splice(userIndex, 1);
        
        // Also delete card from actual controller
        try {
            const controllerId = await getController();
            await uhppoted.deleteCard(config, controllerId, user.cardNumber);
            console.log(`Deleted card ${user.cardNumber} from controller ${controllerId}`);
        } catch (err) {
            console.error('Error deleting card from controller:', err);
        }
        
        res.status(204).send();
    } else {
        res.status(404).json({ message: 'User not found' });
    }
});

app.get('/api/time-profiles/:id', async (req, res) => {
    try {
        const profileId = parseInt(req.params.id, 10);
        const controllerId = await getController();
        const profile = await uhppoted.getTimeProfile(config, controllerId, profileId);
        res.status(200).json(profile);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error getting time profile' });
    }
});

app.put('/api/time-profiles/:id', async (req, res) => {
    try {
        const profileId = parseInt(req.params.id, 10);
        const profile = req.body;
        const controllerId = await getController();
        await uhppoted.setTimeProfile(config, controllerId, { ...profile, id: profileId });
        res.status(200).json({ message: 'Time profile updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error setting time profile' });
    }
});

app.delete('/api/time-profiles', async (req, res) => {
    try {
        const controllerId = await getController();
        await uhppoted.clearTimeProfiles(config, controllerId);
        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error clearing time profiles' });
    }
});

app.post('/api/tasks', async (req, res) => {
    try {
        const task = req.body;
        const controllerId = await getController();
        await uhppoted.addTask(config, controllerId, task);
        res.status(201).json({ message: 'Task added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error adding task' });
    }
});

app.delete('/api/tasks', async (req, res) => {
    try {
        const controllerId = await getController();
        await uhppoted.clearTaskList(config, controllerId);
        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error clearing task list' });
    }
});

app.post('/api/doors/:id/passcodes', async (req, res) => {
    try {
        const doorId = parseInt(req.params.id, 10);
        const { passcodes } = req.body;
        const controllerId = await getController();
        await uhppoted.setDoorPasscodes(config, controllerId, doorId, passcodes);
        res.status(200).json({ message: `Door ${doorId} passcodes set successfully` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error setting door passcodes' });
    }
});

app.post('/api/interlock', async (req, res) => {
    try {
        const { mode } = req.body;
        const controllerId = await getController();
        await uhppoted.setInterlock(config, controllerId, mode);
        res.status(200).json({ message: 'Interlock mode set successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error setting interlock mode' });
    }
});

app.post('/api/keypads', async (req, res) => {
    try {
        const { keypads } = req.body;
        const controllerId = await getController();
        await uhppoted.activateKeypads(config, controllerId, keypads);
        res.status(200).json({ message: 'Keypads activated/deactivated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error activating/deactivating keypads' });
    }
});

// Get real events from controller
app.get('/api/events', async (req, res) => {
    try {
        const controllerId = await getController();
        const events = await uhppoted.getEvents(config, controllerId);
        
        // Get actual events from controller
        const eventList = [];
        if (events.first && events.last) {
            for (let i = events.first; i <= events.last; i++) {
                try {
                    const event = await uhppoted.getEvent(config, controllerId, i);
                    eventList.push(event);
                } catch (err) {
                    console.error(`Error getting event ${i}:`, err);
                }
            }
        }
        
        res.status(200).json(eventList);
    } catch (err) {
        console.error('Error getting events:', err);
        res.status(500).json({ message: 'Error getting events', error: err.message });
    }
});

// In-memory configuration store
let configStore = {
    setting1: 'value1',
    setting2: 'value2'
};

app.get('/api/config', (req, res) => {
    res.status(200).json(configStore);
});

app.put('/api/config', (req, res) => {
    configStore = { ...configStore, ...req.body };
    res.status(200).json(configStore);
});

// Initialize controller discovery on startup
app.listen(port, async () => {
  console.log(`Web Controller server running on port ${port}`);
  console.log('Configuration:');
  console.log(`  Bind Address: ${BIND_ADDRESS}`);
  console.log(`  Broadcast Address: ${BROADCAST_ADDRESS}`);
  console.log(`  Listen Address: ${LISTEN_ADDRESS}`);
  console.log(`  Timeout: ${TIMEOUT}ms`);
  console.log(`  Debug: ${DEBUG}`);
  
  // Discover controllers on startup
  await discoverControllers();
}); 