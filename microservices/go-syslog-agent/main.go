package main

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"regexp"
	"strings"
	"time"

	"github.com/go-redis/redis/v8"
)

var ctx = context.Background()

type SyslogEntry struct {
	Timestamp time.Time `json:"timestamp"`
	Host      string    `json:"host"`
	Process   string    `json:"process"`
	Message   string    `json:"message"`
	SourceIP  string    `json:"source_ip,omitempty"`
}

func main() {
	redisAddr := os.Getenv("REDIS_URL")
	if redisAddr == "" {
		redisAddr = "localhost:6379"
	}
	rdb := redis.NewClient(&redis.Options{
		Addr: redisAddr,
	})

	logFilePath := os.Getenv("LOG_FILE")
	if logFilePath == "" {
		logFilePath = "/var/log/auth.log" // Default to auth.log for ssh tracking on Ubuntu/Debian
	}
	
	fmt.Printf("SecureSOC Syslog Agent Started. Tailing file: %s\n", logFilePath)

	// Open the file
	file, err := os.Open(logFilePath)
	if err != nil {
		log.Fatalf("Unable to open log file: %v", err)
	}
	defer file.Close()

	// Seek to the end of the file so we only read new lines
	file.Seek(0, os.SEEK_END)
	reader := bufio.NewReader(file)

	ipRegex := regexp.MustCompile(`\b(?:\d{1,3}\.){3}\d{1,3}\b`)

	for {
		line, err := reader.ReadString('\n')
		if err != nil {
			time.Sleep(1 * time.Second) // wait for new data
			continue
		}

		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}

		// Basic Syslog parsing simulation
		parts := strings.SplitN(line, " ", 6)
		
		process := "unknown"
		msg := line
		if len(parts) >= 6 {
			process = parts[4]
			msg = parts[5]
		}
		
		ipMatch := ipRegex.FindString(msg)
		hostName, _ := os.Hostname()

		entry := SyslogEntry{
			Timestamp: time.Now(),
			Host:      hostName,
			Process:   process,
			Message:   msg,
			SourceIP:  ipMatch,
		}

		entryJSON, _ := json.Marshal(entry)
		
		err = rdb.LPush(ctx, "securesoc_syslog_queue", entryJSON).Err()
		if err != nil {
			log.Println("Error pushing syslog to Redis:", err)
		} else {
			log.Printf("Captured and sent Syslog event from %s", process)
		}
	}
}
