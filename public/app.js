const app = document.getElementById('app');

const routes = {
    '/': '<h1>Home</h1><div id="doors"></div>',
    '/users': '<h1>Users</h1><div id="users"></div>',
    '/events': '<h1>Events</h1><div id="events"></div>',
    '/config': '<h1>Configuration</h1><div id="config"></div>',
    '/time-profiles': '<h1>Time Profiles</h1><div id="time-profiles"></div>',
    '/tasks': '<h1>Tasks</h1><div id="tasks"></div>',
    '/advanced': '<h1>Advanced Controls</h1><div id="advanced"></div>',
    '/devices': '<h1>Controllers</h1><div id="devices"></div>'
};

async function openDoor(doorId) {
    try {
        const response = await fetch(`/api/doors/${doorId}/open`, { method: 'POST' });
        const result = await response.json();
        alert(result.message);
    } catch (err) {
        console.error(err);
        alert('Error opening door');
    }
}

async function renderHome() {
    try {
        // First check if controllers are available
        const devicesResponse = await fetch('/api/devices');
        const devices = await devicesResponse.json();
        
        const doorsResponse = await fetch('/api/doors');
        const doors = await doorsResponse.json();
        
        const doorsDiv = document.getElementById('doors');
        
        if (devices.length === 0) {
            doorsDiv.innerHTML = `
                <div style="color: orange; margin-bottom: 20px;">
                    <h3>⚠️ No controllers found</h3>
                    <p>Please check the <a href="#/devices">Controllers</a> page for troubleshooting.</p>
                </div>
                <h2>Door Controls</h2>
                <div style="color: gray;">
                    <p>Door controls will be available once controllers are discovered.</p>
                </div>
            `;
        } else {
            doorsDiv.innerHTML = `
                <div style="color: green; margin-bottom: 20px;">
                    <h3>✓ ${devices.length} controller(s) found</h3>
                    <p>All systems operational</p>
                </div>
                <h2>Door Controls</h2>
                ${doors.map(door => `
                    <div style="margin: 10px 0; padding: 10px; border: 1px solid #ccc; border-radius: 5px;">
                        <span style="font-weight: bold;">${door.name}</span>
                        <button onclick="openDoor(${door.id})" style="margin-left: 10px; padding: 5px 15px; background: #007bff; color: white; border: none; border-radius: 3px; cursor: pointer;">Open</button>
                    </div>
                `).join('')}
            `;
        }
    } catch (err) {
        console.error(err);
        const doorsDiv = document.getElementById('doors');
        doorsDiv.innerHTML = `
            <div style="color: red;">
                <h3>Error connecting to controllers</h3>
                <p>${err.message}</p>
                <button onclick="renderHome()">Retry</button>
            </div>
        `;
    }
}

async function renderUsers() {
    try {
        const response = await fetch('/api/users');
        const users = await response.json();
        const usersDiv = document.getElementById('users');
        usersDiv.innerHTML = `
            <h2>Add User</h2>
            <form id="addUserForm">
                <input type="text" name="name" placeholder="Name" required>
                <input type="number" name="cardNumber" placeholder="Card Number" required>
                <input type="text" name="permissions" placeholder="Permissions" required>
                <button type="submit">Add</button>
            </form>
            <h2>Existing Users</h2>
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Card Number</th>
                        <th>Permissions</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(user => `
                        <tr data-user-id="${user.id}">
                            <td contenteditable="false">${user.name}</td>
                            <td contenteditable="false">${user.cardNumber}</td>
                            <td contenteditable="false">${user.permissions}</td>
                            <td>
                                <button onclick="toggleEdit(this, ${user.id})">Edit</button>
                                <button onclick="deleteUser(${user.id})">Delete</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        document.getElementById('addUserForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData.entries());
            
            try {
                await fetch('/api/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                renderUsers();
            } catch (err) {
                console.error(err);
                alert('Error adding user');
            }
        });
    } catch (err) {
        console.error(err);
        app.innerHTML = '<h1>Error loading users</h1>';
    }
}

async function renderEvents() {
    try {
        const response = await fetch('/api/events');
        const events = await response.json();
        const eventsDiv = document.getElementById('events');
        eventsDiv.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Timestamp</th>
                        <th>User ID</th>
                        <th>Event Type</th>
                    </tr>
                </thead>
                <tbody>
                    ${events.map(event => `
                        <tr>
                            <td>${new Date(event.timestamp).toLocaleString()}</td>
                            <td>${event.userId}</td>
                            <td>${event.eventType}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (err) {
        console.error(err);
        app.innerHTML = '<h1>Error loading events</h1>';
    }
}

async function renderConfig() {
    try {
        const response = await fetch('/api/config');
        const config = await response.json();
        const configDiv = document.getElementById('config');
        configDiv.innerHTML = `
            <form id="configForm">
                ${Object.entries(config).map(([key, value]) => `
                    <div>
                        <label for="${key}">${key}</label>
                        <input type="text" id="${key}" name="${key}" value="${value}">
                    </div>
                `).join('')}
                <button type="submit">Save</button>
            </form>
        `;

        document.getElementById('configForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData.entries());

            try {
                await fetch('/api/config', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                alert('Configuration saved');
            } catch (err) {
                console.error(err);
                alert('Error saving configuration');
            }
        });
    } catch (err) {
        console.error(err);
        app.innerHTML = '<h1>Error loading configuration</h1>';
    }
}

async function renderTimeProfiles() {
    try {
        // For demonstration, we'll fetch a single profile. A real implementation would list all profiles.
        const profileId = 29; 
        const response = await fetch(`/api/time-profiles/${profileId}`);
        const profile = await response.json();
        const timeProfilesDiv = document.getElementById('time-profiles');
        timeProfilesDiv.innerHTML = `
            <h2>Time Profile ${profileId}</h2>
            <pre>${JSON.stringify(profile, null, 2)}</pre>
            <button onclick="clearTimeProfiles()">Clear All Time Profiles</button>
        `;
    } catch (err) {
        console.error(err);
        app.innerHTML = '<h1>Error loading time profiles</h1>';
    }
}

async function renderTasks() {
    const tasksDiv = document.getElementById('tasks');
    tasksDiv.innerHTML = `
        <h2>Add Task</h2>
        <form id="addTaskForm">
            <input type="text" name="task" placeholder="Task Type" required>
            <input type="number" name="door" placeholder="Door" required>
            <input type="text" name="valid.from" placeholder="Valid From (YYYY-MM-DD)" required>
            <input type="text" name="valid.to" placeholder="Valid To (YYYY-MM-DD)" required>
            <input type="text" name="weekdays" placeholder="Weekdays (e.g., Monday,Tuesday)" required>
            <input type="text" name="start" placeholder="Start Time (HH:mm)" required>
            <button type="submit">Add Task</button>
        </form>
        <br>
        <button onclick="clearTasks()">Clear All Tasks</button>
    `;

    document.getElementById('addTaskForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            task: formData.get('task'),
            door: parseInt(formData.get('door')),
            valid: {
                from: formData.get('valid.from'),
                to: formData.get('valid.to')
            },
            weekdays: formData.get('weekdays').split(','),
            start: formData.get('start')
        }

        try {
            await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            alert('Task added');
        } catch (err) {
            console.error(err);
            alert('Error adding task');
        }
    });
}

async function renderDevices() {
    try {
        const response = await fetch('/api/devices');
        const devices = await response.json();
        const devicesDiv = document.getElementById('devices');
        
        if (devices.length === 0) {
            devicesDiv.innerHTML = `
                <div style="color: orange;">
                    <h3>No controllers found</h3>
                    <p>Make sure:</p>
                    <ul>
                        <li>Controllers are powered on and connected to the network</li>
                        <li>Controllers are on the same network as this server</li>
                        <li>UDP ports 60000-60001 are accessible</li>
                        <li>Controllers have valid IP addresses</li>
                    </ul>
                    <button onclick="renderDevices()">Refresh Discovery</button>
                </div>
            `;
        } else {
            devicesDiv.innerHTML = `
                <h3>Discovered Controllers (${devices.length})</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Device ID</th>
                            <th>IP Address</th>
                            <th>MAC Address</th>
                            <th>Version</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${devices.map(device => `
                            <tr>
                                <td>${device.deviceId}</td>
                                <td>${device.device.address}</td>
                                <td>${device.device.MAC}</td>
                                <td>${device.device.version}</td>
                                <td style="color: green;">✓ Online</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <button onclick="renderDevices()">Refresh Discovery</button>
            `;
        }
    } catch (err) {
        console.error(err);
        const devicesDiv = document.getElementById('devices');
        devicesDiv.innerHTML = `
            <div style="color: red;">
                <h3>Error discovering controllers</h3>
                <p>${err.message}</p>
                <button onclick="renderDevices()">Retry</button>
            </div>
        `;
    }
}

async function renderAdvanced() {
    const advancedDiv = document.getElementById('advanced');
    advancedDiv.innerHTML = `
        <h2>Door Passcodes</h2>
        <form id="passcodeForm">
            <input type="number" name="doorId" placeholder="Door ID (1-4)" required>
            <input type="text" name="passcodes" placeholder="Passcodes (comma-separated)" required>
            <button type="submit">Set Passcodes</button>
        </form>
        
        <h2>Interlock Mode</h2>
        <form id="interlockForm">
            <select name="mode" required>
                <option value="0">None</option>
                <option value="1">1&2</option>
                <option value="2">3&4</option>
                <option value="3">1&2,3&4</option>
                <option value="4">1&2&3</option>
                <option value="8">1&2&3&4</option>
            </select>
            <button type="submit">Set Interlock</button>
        </form>
        
        <h2>Keypad Activation</h2>
        <form id="keypadForm">
            <label><input type="checkbox" name="keypad1" value="true"> Keypad 1</label>
            <label><input type="checkbox" name="keypad2" value="true"> Keypad 2</label>
            <label><input type="checkbox" name="keypad3" value="true"> Keypad 3</label>
            <label><input type="checkbox" name="keypad4" value="true"> Keypad 4</label>
            <button type="submit">Activate Keypads</button>
        </form>
    `;

    document.getElementById('passcodeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const doorId = formData.get('doorId');
        const passcodes = formData.get('passcodes').split(',').map(p => parseInt(p.trim()));

        try {
            await fetch(`/api/doors/${doorId}/passcodes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ passcodes })
            });
            alert('Passcodes set successfully');
        } catch (err) {
            console.error(err);
            alert('Error setting passcodes');
        }
    });

    document.getElementById('interlockForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const mode = parseInt(formData.get('mode'));

        try {
            await fetch('/api/interlock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode })
            });
            alert('Interlock mode set successfully');
        } catch (err) {
            console.error(err);
            alert('Error setting interlock mode');
        }
    });

    document.getElementById('keypadForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const keypads = {
            1: formData.get('keypad1') === 'true',
            2: formData.get('keypad2') === 'true',
            3: formData.get('keypad3') === 'true',
            4: formData.get('keypad4') === 'true'
        };

        try {
            await fetch('/api/keypads', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ keypads })
            });
            alert('Keypads activated/deactivated successfully');
        } catch (err) {
            console.error(err);
            alert('Error activating/deactivating keypads');
        }
    });
}

async function clearTasks() {
    if (confirm('Are you sure you want to delete all tasks?')) {
        try {
            await fetch('/api/tasks', { method: 'DELETE' });
            alert('Tasks cleared');
        } catch (err) {
            console.error(err);
            alert('Error clearing tasks');
        }
    }
}

async function clearTimeProfiles() {
    if (confirm('Are you sure you want to delete all time profiles?')) {
        try {
            await fetch('/api/time-profiles', { method: 'DELETE' });
            renderTimeProfiles();
        } catch (err) {
            console.error(err);
            alert('Error clearing time profiles');
        }
    }
}


function toggleEdit(button, userId) {
    const row = button.closest('tr');
    const cells = row.querySelectorAll('td[contenteditable]');
    const isEditing = cells[0].contentEditable === 'true';

    cells.forEach(cell => cell.contentEditable = !isEditing);
    button.textContent = isEditing ? 'Edit' : 'Save';

    if (isEditing) {
        saveUser(userId, cells);
    }
}

async function saveUser(userId, cells) {
    const data = {
        name: cells[0].textContent,
        cardNumber: cells[1].textContent,
        permissions: cells[2].textContent
    };

    try {
        await fetch(`/api/users/${userId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
    } catch (err) {
        console.error(err);
        alert('Error saving user');
    }
}

async function deleteUser(userId) {
    if (confirm('Are you sure you want to delete this user?')) {
        try {
            await fetch(`/api/users/${userId}`, { method: 'DELETE' });
            renderUsers();
        } catch (err) {
            console.error(err);
            alert('Error deleting user');
        }
    }
}

function router() {
    const path = window.location.hash.slice(1) || '/';
    app.innerHTML = routes[path] || '<h1>404 Not Found</h1>';

    if (path === '/') {
        renderHome();
    } else if (path === '/users') {
        renderUsers();
    } else if (path === '/events') {
        renderEvents();
    } else if (path === '/config') {
        renderConfig();
    } else if (path === '/time-profiles') {
        renderTimeProfiles();
    } else if (path === '/tasks') {
        renderTasks();
    } else if (path === '/advanced') {
        renderAdvanced();
    } else if (path === '/devices') {
        renderDevices();
    }
}

window.addEventListener('hashchange', router);
window.addEventListener('load', router); 