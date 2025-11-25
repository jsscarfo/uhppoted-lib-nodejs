import socket

UDP_IP = "192.168.255.255"  # Or your network's broadcast address
UDP_PORT = 60000
MESSAGE = b"Hello, Broadcast!"

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1) # Enable broadcasting
sock.sendto(MESSAGE, (UDP_IP, UDP_PORT))
print("Message sent")