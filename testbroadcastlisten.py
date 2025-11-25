import socket

LISTEN_PORT = 60000

def listen_for_broadcasts():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.bind(('', LISTEN_PORT))  # Bind to all available interfaces
        print(f"Listening for broadcasts on port {LISTEN_PORT}...")
        while True:
            data, addr = sock.recvfrom(1024)  # Buffer size 1024 bytes
            print(f"Received message: '{data.decode()}' from {addr[0]}:{addr[1]}")
            
            # Example: Send a response back to the sender
            response_message = b"Acknowledged!"
            sock.sendto(response_message, addr)
            print(f"Sent response to {addr[0]}:{addr[1]}")

if __name__ == "__main__":
    listen_for_broadcasts()