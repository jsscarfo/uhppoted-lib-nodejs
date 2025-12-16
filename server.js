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

function parseControllerId(value) {
  const v = parseInt(`${value || ''}`.trim(), 10);
  return Number.isFinite(v) ? v : null;
}

async function resolveController(req) {
  // Accept either controller_id (preferred) or controllerId for convenience
  const requested =
    parseControllerId(req.query.controller_id) || parseControllerId(req.query.controllerId);

  const controllerId = await getController(requested);

  // Optional direct address override (usually for TCP)
  const address = `${req.query.address || ''}`.trim();
  const protocol = `${req.query.protocol || ''}`.trim().toLowerCase();

  if (address) {
    return {
      id: controllerId,
      address,
      protocol: protocol === 'udp' ? 'udp' : 'tcp',
    };
  }

  return controllerId;
}

function normaliseDoorMode(mode) {
  const m = `${mode || ''}`.trim().toLowerCase();
  if (!m) {
    return 'controlled';
  }

  // Accept wrapper inputs: normally_open/normally_closed/controlled
  if (m === 'normally_open' || m === 'normally open') {
    return 'normally open';
  }

  if (m === 'normally_closed' || m === 'normally closed') {
    return 'normally closed';
  }

  return 'controlled';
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

// Controller: device info (matches Django wrapper /api/device)
app.get('/api/device', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const device = await uhppoted.getDevice(config, controller);
    res.status(200).json(device);
  } catch (err) {
    console.error('Error getting device:', err);
    res.status(500).json({ message: 'Error getting device', error: err.message });
  }
});

// Controller: status (matches Django wrapper /api/status)
app.get('/api/status', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const status = await uhppoted.getStatus(config, controller);
    res.status(200).json(status);
  } catch (err) {
    console.error('Error getting status:', err);
    res.status(500).json({ message: 'Error getting status', error: err.message });
  }
});

// Cards: count (matches Django wrapper /api/cards)
app.get('/api/cards', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const cards = await uhppoted.getCards(config, controller);
    res.status(200).json(cards);
  } catch (err) {
    console.error('Error getting cards:', err);
    res.status(500).json({ message: 'Error getting cards', error: err.message });
  }
});

// Cards: get one (matches Django wrapper /api/card)
app.get('/api/card', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const cardNumber = parseControllerId(req.query.card_number || req.query.cardNumber);
    if (!cardNumber) {
      return res.status(400).json({ message: 'card_number is required' });
    }

    const card = await uhppoted.getCard(config, controller, cardNumber);
    res.status(200).json(card);
  } catch (err) {
    console.error('Error getting card:', err);
    res.status(500).json({ message: 'Error getting card', error: err.message });
  }
});

// Cards: upsert (matches Django wrapper put_card -> /api/card POST)
app.post('/api/card', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const {
      card_number,
      cardNumber,
      valid_from,
      validFrom,
      valid_until,
      validUntil,
      doors,
      PIN,
      pin,
    } = req.body || {};

    const number = parseControllerId(card_number || cardNumber);
    const from = `${valid_from || validFrom || ''}`.trim();
    const until = `${valid_until || validUntil || ''}`.trim();

    if (!number || !from || !until) {
      return res.status(400).json({
        message: 'card_number, valid_from, valid_until are required',
      });
    }

    const permissions = doors && typeof doors === 'object' ? doors : { 1: true, 2: true, 3: true, 4: true };
    const p = parseControllerId(pin || PIN) || 0;

    const result = await uhppoted.putCard(config, controller, number, from, until, permissions, p);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error putting card:', err);
    res.status(500).json({ message: 'Error putting card', error: err.message });
  }
});

// Cards: delete (matches Django wrapper delete_card -> /api/card DELETE)
app.delete('/api/card', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const cardNumber = parseControllerId(req.query.card_number || req.query.cardNumber);
    if (!cardNumber) {
      return res.status(400).json({ message: 'card_number is required' });
    }

    const result = await uhppoted.deleteCard(config, controller, cardNumber);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error deleting card:', err);
    res.status(500).json({ message: 'Error deleting card', error: err.message });
  }
});

// Events: get one (matches Django wrapper /api/event)
app.get('/api/event', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const index = parseControllerId(req.query.index);
    if (!index) {
      return res.status(400).json({ message: 'index is required' });
    }

    const event = await uhppoted.getEvent(config, controller, index);
    res.status(200).json(event);
  } catch (err) {
    console.error('Error getting event:', err);
    res.status(500).json({ message: 'Error getting event', error: err.message });
  }
});

// Anti-passback: get/set (matches Django wrapper /api/antipassback)
app.get('/api/antipassback', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const mode = await uhppoted.getAntiPassback(config, controller);
    res.status(200).json(mode);
  } catch (err) {
    console.error('Error getting antipassback:', err);
    res.status(500).json({ message: 'Error getting antipassback', error: err.message });
  }
});

app.post('/api/antipassback', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const mode = parseControllerId(req.body?.mode ?? req.body?.antipassback);
    if (mode === null) {
      return res.status(400).json({ message: 'mode is required' });
    }

    const result = await uhppoted.setAntiPassback(config, controller, mode);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error setting antipassback:', err);
    res.status(500).json({ message: 'Error setting antipassback', error: err.message });
  }
});

// Listener: set (matches Django wrapper /api/listener)
app.post('/api/listener', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const address = `${req.body?.address || ''}`.trim();
    const port = parseControllerId(req.body?.port);
    const interval = parseControllerId(req.body?.interval) ?? 15;

    if (!address || !port) {
      return res.status(400).json({ message: 'address and port are required' });
    }

    const result = await uhppoted.setListener(config, controller, address, port, interval);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error setting listener:', err);
    res.status(500).json({ message: 'Error setting listener', error: err.message });
  }
});

// PC control: set (matches Django wrapper /api/pc-control)
app.post('/api/pc-control', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const enable = !!req.body?.enable;
    const result = await uhppoted.setPCControl(config, controller, enable);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error setting PC control:', err);
    res.status(500).json({ message: 'Error setting PC control', error: err.message });
  }
});

// Door control: set (matches Django wrapper /api/door/control)
app.post('/api/door/control', async (req, res) => {
  try {
    const controller = await resolveController(req);
    const door = parseControllerId(req.body?.door_number ?? req.body?.door);
    const delay = parseControllerId(req.body?.delay);
    const mode = normaliseDoorMode(req.body?.mode);

    if (!door || delay === null) {
      return res.status(400).json({ message: 'door_number and delay are required' });
    }

    const result = await uhppoted.setDoorControl(config, controller, door, delay, mode);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error setting door control:', err);
    res.status(500).json({ message: 'Error setting door control', error: err.message });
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