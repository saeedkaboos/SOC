package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io/ioutil"
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"time"

	"github.com/go-redis/redis/v8"
)

var ctx = context.Background()

type RequestLog struct {
	Method    string            `json:"method"`
	Path      string            `json:"path"`
	Headers   map[string]string `json:"headers"`
	Body      string            `json:"body"`
	IP        string            `json:"ip"`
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

	targetUrlRaw := os.Getenv("TARGET_URL")
	if targetUrlRaw == "" {
		targetUrlRaw = "http://localhost:8000" // Default fallback app
	}
	targetUrl, _ := url.Parse(targetUrlRaw)
	proxy := httputil.NewSingleHostReverseProxy(targetUrl)

	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		// Capture request details
		bodyBytes, _ := ioutil.ReadAll(r.Body)
		r.Body = ioutil.NopCloser(bytes.NewBuffer(bodyBytes)) // restore body

		headers := make(map[string]string)
		for k, v := range r.Header {
			headers[k] = v[0]
		}

		logData := RequestLog{
			Method:    r.Method,
			Path:      r.URL.Path + "?" + r.URL.RawQuery,
			Headers:   headers,
			Body:      string(bodyBytes),
			IP:        r.RemoteAddr,
			Timestamp: time.Now(),
		}

		logJSON, _ := json.Marshal(logData)
		
		// Push to Message Broker (Redis List) asynchronously
		go func() {
			err := rdb.LPush(ctx, "securesoc_traffic_queue", logJSON).Err()
			if err != nil {
				log.Println("Error pushing to Redis:", err)
			}
		}()

		// Forward the actual request
		proxy.ServeHTTP(w, r)
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	fmt.Printf("Go Application Sensor Agent running on port %s forwarding to %s\n", port, targetUrl)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
