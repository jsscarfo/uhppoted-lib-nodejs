# Web Controller Deployment Guide

## Overview
This application provides a web interface for controlling UHPPOTE access controllers. It connects to real UHPPOTE controllers on the network and provides full functionality for door control, user management, and system configuration.

## Network Requirements

### Controller Setup
1. **Network Configuration:**
   - Controllers are on the same network as this server
   - UDP ports 60000-60001 are accessible
   - Controllers have valid IP addresses

2. **Controller Discovery:**
   - Controllers are automatically discovered on startup
   - The application broadcasts to find controllers
   - Multiple controllers are supported

### Environment Variables
Set these environment variables in Railway:

#### For Direct Connection (Recommended):
```
CONTROLLER_IP=192.168.1.251
CONTROLLER_ID=405419896
```
- `CONTROLLER_IP`: The static IP address of your UHPPOTE controller.
- `CONTROLLER_ID`: The serial number of your controller. You may need to find this on the device itself.

#### For Network Discovery (Alternative):
If you don't know the controller's IP, you can use network discovery. Leave `CONTROLLER_IP` blank and set these:
```
BIND_ADDRESS=0.0.0.0
BROADCAST_ADDRESS=255.255.255.255:60000
LISTEN_ADDRESS=0.0.0.0:60001
TIMEOUT=2500
DEBUG=true
```

## Features

### ✅ Implemented Features
- **Door Control:** Remote door opening
- **User Management:** Add, edit, delete users/cards
- **Event Logging:** View controller events
- **Time Profiles:** Create and manage time profiles
- **Task Scheduling:** Add and manage tasks
- **Advanced Controls:** Door passcodes, interlocks, keypad activation
- **Controller Discovery:** Automatic detection of controllers
- **Real-time Status:** Live controller status monitoring
- **Direct Connection:** Option to connect to a specific controller by IP.

### 🔧 Technical Details
- **Backend:** Node.js with Express.js
- **Frontend:** Vanilla JavaScript with client-side routing
- **Library:** Full integration with `uhppoted-lib-nodejs`
- **Protocol:** UDP communication with controllers
- **Security:** Basic authentication system
- **Connection Modes:** Supports both direct connection and network discovery.

## Troubleshooting

### Direct Connection Issues
1. Verify `CONTROLLER_IP` and `CONTROLLER_ID` are correct.
2. Ensure the server can reach the controller's IP address.
3. Check for firewall rules blocking the connection.

### No Controllers Found
1. Check network connectivity
2. Verify controller IP addresses
3. Ensure UDP ports are open
4. Check firewall settings
5. Verify controllers are powered on

## Usage

1. **Access the application** via the provided URL
2. **Login** with the credentials (ACAdmin / iRiLwQY7kY9hzw6)
3. **Check Controllers page** to verify connectivity
4. **Use Home page** for door control
5. **Manage users** through the Users page
6. **View events** in the Events page
7. **Configure system** in the Configuration page

## Security Notes
- Change default credentials in production
- Use HTTPS in production
- Implement proper session management
- Consider network segmentation for controllers 