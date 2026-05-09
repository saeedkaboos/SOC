package main

import (
	"context"
	"encoding/json"
	"flag"
	"log"
	"net"
	"os"
	"strings"
	"time"

	"github.com/go-redis/redis/v8"
	"github.com/google/gopacket"
	"github.com/google/gopacket/layers"
	"github.com/google/gopacket/pcap"
)

var ctx = context.Background()

// PacketEvent represents the parsed data to be sent to Redis
type PacketEvent struct {
	Timestamp time.Time `json:"timestamp"`
	SourceIP  string    `json:"source_ip"`
	DestIP    string    `json:"dest_ip"`
	Protocol  string    `json:"protocol"`
	SrcPort   uint16    `json:"src_port"`
	DstPort   uint16    `json:"dst_port"`
	Length    int       `json:"length"`
}

func main() {
	// Configuration flags
	iface := flag.String("interface", "eth0", "Network interface to sniff on")
	redisAddr := flag.String("redis", "localhost:6379", "Redis server address")
	redisChannel := flag.String("channel", "securesoc_live_traffic", "Redis channel to publish to")
	flag.Parse()

	// 1. Initialize Redis connection
	rdb := redis.NewClient(&redis.Options{
		Addr: getEnv("REDIS_URL", *redisAddr),
	})
	
	// Test Redis connection
	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Fatalf("Failed to connect to Redis: %v", err)
	}

	// 2. Open PCAP Handle
	// SnapLen of 65536 to capture max packet lengths, Promiscuous mode enabled
	handle, err := pcap.OpenLive(*iface, 65536, true, pcap.BlockForever)
	if err != nil {
		log.Fatalf("Error opening device %s: %v", *iface, err)
	}
	defer handle.Close()

	// 3. Set BPF Filter to drop obvious internal loopback noise at the kernel level
	// You can expand this to block out internal -> internal communication
	err = handle.SetBPFFilter("not loopback")
	if err != nil {
		log.Fatalf("Failed to set BPF filter: %v", err)
	}

	log.Printf("Listening on Interface: %s", *iface)
	log.Printf("Streaming to Redis Channel: %s", *redisChannel)

	// 4. Setup async Redis publishing buffered channel (decoupling capture from network IO)
	// We use a large buffer to absorb traffic spikes without blocking the sniffer routine.
	eventChan := make(chan PacketEvent, 10000)
	go publishToRedis(rdb, *redisChannel, eventChan)

	// 5. Setup Fast Decoding Layer Parser
	// Instead of allocating a new Packet object (NewPacket) on every arrival,
	// we pre-allocate the layers and use a DecodingLayerParser. This is infinitely faster.
	var eth layers.Ethernet
	var ip4 layers.IPv4
	var ip6 layers.IPv6
	var tcp layers.TCP
	var udp layers.UDP
	
	parser := gopacket.NewDecodingLayerParser(
		layers.LayerTypeEthernet,
		&eth, &ip4, &ip6, &tcp, &udp,
	)
	
	decoded := make([]gopacket.LayerType, 0, 5)

	// Subnet logic to filter "internal to internal" noise programmatically
	internalRanges := []net.IPNet{
		parseCIDR("10.0.0.0/8"),
		parseCIDR("172.16.0.0/12"),
		parseCIDR("192.168.0.0/16"),
	}

	// 6. Zero-Copy Packet Capture Loop
	for {
		// ZeroCopyReadPacketData returns a slice pointing directly into the ring buffer
		// rather than allocating and copying memory. Massive performance boost!
		data, ci, err := handle.ZeroCopyReadPacketData()
		if err != nil {
			log.Printf("Error reading packet: %v", err)
			continue
		}

		err = parser.DecodeLayers(data, &decoded)
		// Ignore parsing errors for unsupported protocols. We just want TCP/UDP.

		var event PacketEvent
		event.Timestamp = ci.Timestamp
		event.Length = ci.Length

		hasIP := false
		hasTransport := false

		// Fast iteration over decoded layers
		for _, layerType := range decoded {
			switch layerType {
			case layers.LayerTypeIPv4:
				event.SourceIP = ip4.SrcIP.String()
				event.DestIP = ip4.DstIP.String()
				hasIP = true
			case layers.LayerTypeIPv6:
				event.SourceIP = ip6.SrcIP.String()
				event.DestIP = ip6.DstIP.String()
				hasIP = true
			case layers.LayerTypeTCP:
				event.Protocol = "TCP"
				event.SrcPort = uint16(tcp.SrcPort)
				event.DstPort = uint16(tcp.DstPort)
				hasTransport = true
			case layers.LayerTypeUDP:
				event.Protocol = "UDP"
				event.SrcPort = uint16(udp.SrcPort)
				event.DstPort = uint16(udp.DstPort)
				hasTransport = true
			}
		}

		// Only process IP packets with TCP/UDP payload
		if hasIP && hasTransport {
			// Internal Noise Filter (Skip packets where both Src and Dst are Local)
			if isInternal(ip4.SrcIP, internalRanges) && isInternal(ip4.DstIP, internalRanges) {
				continue
			}

			// Non-blocking send to publish channel
			select {
			case eventChan <- event:
			default:
				// If channel is full, we must drop the packet rather than block
				// the Zero Copy ring buffer thread.
				log.Println("Traffic spike! Dropped packet push to prevent bottleneck.")
			}
		}
	}
}

// PublishToRedis reads from the decoupled channel and pushes to Redis
func publishToRedis(rdb *redis.Client, channel string, events <-chan PacketEvent) {
	for event := range events {
		jsonData, err := json.Marshal(event)
		if err != nil {
			continue
		}
		
		// Use PUBLISH for ephemeral real-time pub/sub delivery for D3.js/Sockets
		err = rdb.Publish(ctx, channel, jsonData).Err()
		if err != nil {
			log.Printf("Redis Publish Error: %v", err)
		}
	}
}

// Helpers

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		// allow env overriding with tcp format if deployed in Docker
		if strings.HasPrefix(value, "tcp://") {
			return strings.Replace(value, "tcp://", "", 1)
		}
		return value
	}
	return fallback
}

func parseCIDR(cidr string) net.IPNet {
	_, netw, err := net.ParseCIDR(cidr)
	if err != nil {
		log.Fatalf("Invalid CIDR: %s", cidr)
	}
	return *netw
}

func isInternal(ip net.IP, internalRanges []net.IPNet) bool {
	if ip == nil {
		return false
	}
	for _, network := range internalRanges {
		if network.Contains(ip) {
			return true
		}
	}
	return false
}
