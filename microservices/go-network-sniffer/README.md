# Go Network Sniffer (High Performance)

This microservice acts as a highly performant OSI Layer 2/3 packet sniffer designed for SOC live dashboards.

## Performance Highlights
1. **Zero-Copy Capture**: Uses `handle.ZeroCopyReadPacketData()` which points directly into the BPF ring buffer instead of allocating new `[]byte` arrays on the heap for every single packet.
2. **Pre-allocated Decoding**: Uses `gopacket.NewDecodingLayerParser()` rather than `gopacket.NewPacket()`. Instead of traversing tree structures via interfaces, the layer parser populates predefined structs (`layers.IPv4`, `layers.TCP`, etc.) resulting in virtually zero garbage collection overhead.
3. **Internal Noise Filtering**: Actively skips traffic where `Src IP` AND `Dst IP` both originate from `10.x`, `172.16.x`, or `192.168.x` networks, allowing it to focus on true external attacks without stressing the message broker.
4. **Decoupled Architecture**: Packet sniffing executes synchronously to keep up with the kernel buffer, while the network-bound operations (Publishing to Redis) utilize a separate Go routing pulling from a buffered channel (`make(chan PacketEvent, 10000)`). Spikes drop gracefully via a select statement without staggering the CPU.

## Setup Requirements

Since this library bindings to `libpcap` written in C via cgo, it requires the underlying headers installed on the OS.

```bash
# Ubuntu / Debian
sudo apt-get update
sudo apt-get install libpcap-dev

# RHEL / CentOS
sudo yum install libpcap-devel
```

## Running the module
Running a sniffer requires reading `/dev/net` or equivalent promiscuous mode kernel bindings, which **strictly requires root**.

```bash
cd microservices/go-network-sniffer
go mod tidy
go build -o sniffer main.go

# Run using sudo. Define interface (default is eth0)
sudo ./sniffer -interface eth0 -redis localhost:6379 
```

## Consuming with Node.js/WebSockets
Your backend server can now simply execute `redis.subscribe('securesoc_live_traffic')` and forward it out over socket.io directly to your React / D3.js frontend in real-time.
