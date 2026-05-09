package main

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/go-redis/redis/v8"
)

var ctx = context.Background()

type HoneypotEvent struct {
	Endpoint  string            `json:"endpoint"`
	Method    string            `json:"method"`
	SourceIP  string            `json:"source_ip"`
	Headers   map[string]string `json:"headers"`
	Payload   string            `json:"payload"`
	Timestamp time.Time         `json:"timestamp"`
}

func main() {
	redisAddr := os.Getenv("REDIS_URL")
	if redisAddr == "" {
		redisAddr = "localhost:6379"
	}
	rdb := redis.NewClient(&redis.Options{
		Addr: redisAddr,
	})

	// Unified handler for all incoming requests to the honeypot
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		// 1. Extract Details
		bodyBytes, _ := io.ReadAll(r.Body)
		headers := make(map[string]string)
		for k, v := range r.Header {
			headers[k] = v[0]
		}

		event := HoneypotEvent{
			Endpoint:  r.URL.Path,
			Method:    r.Method,
			SourceIP:  r.RemoteAddr,
			Headers:   headers,
			Payload:   string(bodyBytes),
			Timestamp: time.Now(),
		}

		// 2. Fire and Forget immediately to Redis (Write-Only Isolation)
		eventJSON, _ := json.Marshal(event)
		go func() {
			err := rdb.LPush(ctx, "securesoc_honeypot_queue", eventJSON).Err()
			if err != nil {
				log.Println("Error pushing honeypot event to Redis:", err)
			}
		}()

		// 3. Tarpit Simulation (Slow down the response to waste attacker's resources)
		time.Sleep(2 * time.Second)

		// 4. Return Fake Plausible Responses based on common vulnerability scans
		w.Header().Set("Content-Type", "application/json")
		
		switch {
		case strings.Contains(r.URL.Path, "/admin/config.bak"):
			w.Header().Set("Content-Type", "application/octet-stream")
			w.WriteHeader(http.StatusOK)
			// Fake base64 encrypted looking data
			w.Write([]byte("U2FsdGVkX1+zB0m4V/6X10t4xZyG5z...")) 
		
		case strings.Contains(r.URL.Path, "/api/v1/users/export"):
			w.WriteHeader(http.StatusOK)
			// Fake PII data to trick the attacker into downloading and triggering Canary tokens
			w.Write([]byte(`[{"id": 1, "username": "admin", "password_hash": "$2y$10$abcdefghijklmnopqrstuv"}]`))
			
		case strings.Contains(r.URL.Path, ".env"):
			w.Header().Set("Content-Type", "text/plain")
			w.WriteHeader(http.StatusOK)
			w.Write([]byte("DB_HOST=127.0.0.1\nDB_PORT=3306\nDB_DATABASE=production\nDB_PASSWORD=fake_password_123"))

		default:
			// Default catch-all simulating an old vulnerable Apache/IIS server
			w.Header().Set("Server", "Apache/2.4.41 (Ubuntu)")
			w.WriteHeader(http.StatusNotFound)
			w.Write([]byte(`{"error": "Endpoint not found"}`))
		}
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081" // Default alternative port
	}
	
	fmt.Printf("[Honeypot Deception Module] Started and listening on port %s\n", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
