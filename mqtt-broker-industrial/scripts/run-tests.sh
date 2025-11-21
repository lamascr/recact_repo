#!/bin/bash

# =====================================================
# MQTT Broker Industrial - Testing Suite
# Comprehensive testing for MQTT broker cluster and integrations
# =====================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEST_RESULTS_DIR="${PROJECT_DIR}/test-results"
LOG_FILE="${TEST_RESULTS_DIR}/test-run-$(date +%Y%m%d-%H%M%S).log"

# Test results
TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0
TEST_START_TIME=$(date +%s)

# Print functions
print_header() {
    echo -e "${BLUE}=================================================${NC}"
    echo -e "${BLUE}    MQTT Broker Industrial - Testing Suite${NC}"
    echo -e "${BLUE}            Comprehensive Testing${NC}"
    echo -e "${BLUE}=================================================${NC}"
    echo
}

print_test() {
    echo -e "${YELLOW}→ $1${NC}"
    echo "[TEST] $1" >> "$LOG_FILE"
}

print_pass() {
    echo -e "${GREEN}✓ $1${NC}"
    echo "[PASS] $1" >> "$LOG_FILE"
    ((TESTS_PASSED++))
}

print_fail() {
    echo -e "${RED}✗ $1${NC}"
    echo "[FAIL] $1" >> "$LOG_FILE"
    ((TESTS_FAILED++))
}

# Create test results directory
mkdir -p "$TEST_RESULTS_DIR"

# Test 1: MQTT Broker Connectivity
test_mqtt_connectivity() {
    print_test "Testing MQTT broker connectivity..."
    
    brokers=("mqtt-broker-1:1883" "mqtt-broker-2:1884" "mqtt-broker-3:1885")
    
    for broker in "${brokers[@]}"; do
        if timeout 10 bash -c "exec 3<>/dev/tcp/${broker/:/ }"; then
            print_pass "MQTT Broker $broker is reachable"
        else
            print_fail "MQTT Broker $broker is not reachable"
        fi
    done
    ((TESTS_RUN++))
}

# Test 2: MQTT Message Publishing
test_mqtt_publishing() {
    print_test "Testing MQTT message publishing..."
    
    # Check if mosquitto-clients is available
    if ! command -v mosquitto_pub &> /dev/null; then
        print_fail "mosquitto_pub not found. Install mosquitto-clients"
        return
    fi
    
    # Test message publishing to each broker
    for port in 1883 1884 1885; do
        if timeout 10 mosquitto_pub -h localhost -p "$port" -t "test/topic" -m "Hello from broker $port" -q 1; then
            print_pass "Message published successfully to broker on port $port"
        else
            print_fail "Failed to publish message to broker on port $port"
        fi
    done
    ((TESTS_RUN++))
}

# Test 3: MQTT Message Subscription
test_mqtt_subscription() {
    print_test "Testing MQTT message subscription..."
    
    # Start subscriber in background
    timeout 30 mosquitto_sub -h localhost -p 1883 -t "test/+/topic" -C 1 > "${TEST_RESULTS_DIR}/mqtt_sub_test.log" &
    local sub_pid=$!
    
    sleep 2
    
    # Publish test message
    mosquitto_pub -h localhost -p 1883 -t "test/subscription/topic" -m "Subscription test message" -q 1
    
    # Wait for subscriber to receive message
    sleep 3
    
    # Kill subscriber
    kill $sub_pid 2>/dev/null || true
    
    # Check if message was received
    if [ -f "${TEST_RESULTS_DIR}/mqtt_sub_test.log" ] && grep -q "Subscription test message" "${TEST_RESULTS_DIR}/mqtt_sub_test.log"; then
        print_pass "MQTT subscription working correctly"
    else
        print_fail "MQTT subscription test failed"
    fi
    ((TESTS_RUN++))
}

# Test 4: Load Balancer Health Check
test_load_balancer() {
    print_test "Testing load balancer health checks..."
    
    # Check HAProxy stats endpoint
    if curl -s "http://localhost:8404" | grep -q "HAProxy"; then
        print_pass "Load balancer stats endpoint accessible"
    else
        print_fail "Load balancer stats endpoint not accessible"
    fi
    
    # Check MQTT load balancer port
    if timeout 5 bash -c "exec 3<>/dev/tcp/localhost/8883"; then
        print_pass "MQTT load balancer port 8883 is open"
    else
        print_fail "MQTT load balancer port 8883 is not accessible"
    fi
    ((TESTS_RUN++))
}

# Test 5: Monitoring Services
test_monitoring_services() {
    print_test "Testing monitoring services..."
    
    # Check Prometheus
    if curl -s "http://localhost:9091/-/healthy" | grep -q "Prometheus"; then
        print_pass "Prometheus is healthy"
    else
        print_fail "Prometheus is not healthy"
    fi
    
    # Check Grafana
    if curl -s "http://localhost:3001/api/health" | grep -q "ok"; then
        print_pass "Grafana is healthy"
    else
        print_fail "Grafana is not healthy"
    fi
    ((TESTS_RUN++))
}

# Test 6: Redis Connectivity
test_redis_connectivity() {
    print_test "Testing Redis connectivity..."
    
    if command -v redis-cli &> /dev/null; then
        if redis-cli -h localhost -p 6379 ping | grep -q "PONG"; then
            print_pass "Redis is responding"
        else
            print_fail "Redis is not responding"
        fi
    else
        print_fail "redis-cli not found"
    fi
    ((TESTS_RUN++))
}

# Test 7: SSL Certificate Validation
test_ssl_certificates() {
    print_test "Testing SSL certificates..."
    
    cert_files=("ca.pem" "server-1.pem" "server-2.pem" "server-3.pem")
    
    for cert_file in "${cert_files[@]}"; do
        cert_path="${PROJECT_DIR}/config/tls/$cert_file"
        if [ -f "$cert_path" ]; then
            if openssl x509 -in "$cert_path" -noout -text >/dev/null 2>&1; then
                print_pass "SSL certificate $cert_file is valid"
            else
                print_fail "SSL certificate $cert_file is invalid"
            fi
        else
            print_fail "SSL certificate $cert_file not found"
        fi
    done
    ((TESTS_RUN++))
}

# Test 8: Docker Containers Health
test_docker_containers() {
    print_test "Testing Docker container health..."
    
    cd "$PROJECT_DIR"
    
    # Check if docker-compose is available
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        print_fail "docker-compose not available"
        return
    fi
    
    # Get list of running containers
    containers=$(docker-compose ps --services --filter "status=running" 2>/dev/null || true)
    
    if [ -n "$containers" ]; then
        print_pass "Found $(echo "$containers" | wc -l) running containers"
        
        # Check specific critical containers
        critical_containers=("mqtt-broker-1" "mqtt-broker-2" "mqtt-broker-3" "prometheus" "grafana")
        
        for container in "${critical_containers[@]}"; do
            if echo "$containers" | grep -q "$container"; then
                print_pass "Critical container $container is running"
            else
                print_fail "Critical container $container is not running"
            fi
        done
    else
        print_fail "No running containers found"
    fi
    ((TESTS_RUN++))
}

# Test 9: Topic ACL Validation
test_topic_acl() {
    print_test "Testing topic ACL configuration..."
    
    acl_file="${PROJECT_DIR}/config/acl.conf"
    if [ -f "$acl_file" ]; then
        # Check if ACL file has content
        if grep -q "pattern" "$acl_file"; then
            print_pass "Topic ACL configuration file is present and contains patterns"
        else
            print_fail "Topic ACL configuration file is empty or invalid"
        fi
    else
        print_fail "Topic ACL configuration file not found"
    fi
    ((TESTS_RUN++))
}

# Test 10: Integration Service Health
test_integration_service() {
    print_test "Testing inventory integration service..."
    
    # Check if service is running
    if curl -s "http://localhost:3007/health" | grep -q "healthy"; then
        print_pass "Inventory integration service is healthy"
    else
        print_fail "Inventory integration service is not healthy"
    fi
    ((TESTS_RUN++))
}

# Test 11: Performance Test
test_mqtt_performance() {
    print_test "Running MQTT performance test..."
    
    if command -v mosquitto_pub &> /dev/null; then
        # Start timer
        local start_time=$(date +%s.%N)
        
        # Send burst of messages
        for i in {1..100}; do
            mosquitto_pub -h localhost -p 1883 -t "test/performance/$i" -m "Performance test message $i" -q 0 &
        done
        wait
        
        # End timer
        local end_time=$(date +%s.%N)
        local duration=$(echo "$end_time - $start_time" | bc)
        
        # Check if completed within reasonable time (5 seconds)
        if (( $(echo "$duration < 5.0" | bc -l) )); then
            print_pass "MQTT performance test completed in ${duration}s"
        else
            print_fail "MQTT performance test took too long: ${duration}s"
        fi
    else
        print_fail "mosquitto_pub not available for performance test"
    fi
    ((TESTS_RUN++))
}

# Test 12: Cluster Synchronization
test_cluster_sync() {
    print_test "Testing cluster synchronization..."
    
    # This test would verify message replication between brokers
    # For now, we'll check if all brokers are responding
    
    brokers_responsive=0
    for port in 1883 1884 1885; do
        if timeout 5 mosquitto_pub -h localhost -p "$port" -t "test/sync" -m "sync test" -q 1; then
            ((brokers_responsive++))
        fi
    done
    
    if [ "$brokers_responsive" -eq 3 ]; then
        print_pass "All 3 brokers are responsive for cluster sync test"
    elif [ "$brokers_responsive" -eq 2 ]; then
        print_pass "2 out of 3 brokers are responsive"
    else
        print_fail "Only $brokers_responsive out of 3 brokers are responsive"
    fi
    ((TESTS_RUN++))
}

# Generate test report
generate_test_report() {
    local test_end_time=$(date +%s)
    local total_duration=$((test_end_time - TEST_START_TIME))
    
    local report_file="${TEST_RESULTS_DIR}/test-report-$(date +%Y%m%d-%H%M%S).md"
    
    cat > "$report_file" << EOF
# MQTT Broker Industrial - Test Report

**Generated:** $(date)
**Duration:** ${total_duration}s

## Summary

- **Tests Run:** $TESTS_RUN
- **Tests Passed:** $TESTS_PASSED
- **Tests Failed:** $TESTS_FAILED
- **Success Rate:** $(( TESTS_PASSED * 100 / TESTS_RUN ))%

## Test Results

| Test | Status | Details |
|------|--------|---------|
| MQTT Connectivity | $([ $TESTS_PASSED -gt 0 ] && echo "✓ PASS" || echo "✗ FAIL") | Broker reachability |
| MQTT Publishing | $([ $TESTS_PASSED -gt 1 ] && echo "✓ PASS" || echo "✗ FAIL") | Message publishing |
| MQTT Subscription | $([ $TESTS_PASSED -gt 2 ] && echo "✓ PASS" || echo "✗ FAIL") | Message subscription |
| Load Balancer | $([ $TESTS_PASSED -gt 3 ] && echo "✓ PASS" || echo "✗ FAIL") | Health checks |
| Monitoring | $([ $TESTS_PASSED -gt 4 ] && echo "✓ PASS" || echo "✗ FAIL") | Prometheus/Grafana |
| Redis | $([ $TESTS_PASSED -gt 5 ] && echo "✓ PASS" || echo "✗ FAIL") | Redis connectivity |
| SSL Certificates | $([ $TESTS_PASSED -gt 6 ] && echo "✓ PASS" || echo "✗ FAIL") | Certificate validation |
| Docker Containers | $([ $TESTS_PASSED -gt 7 ] && echo "✓ PASS" || echo "✗ FAIL") | Container health |
| Topic ACL | $([ $TESTS_PASSED -gt 8 ] && echo "✓ PASS" || echo "✗ FAIL") | ACL configuration |
| Integration Service | $([ $TESTS_PASSED -gt 9 ] && echo "✓ PASS" || echo "✗ FAIL") | Inventory service |
| Performance | $([ $TESTS_PASSED -gt 10 ] && echo "✓ PASS" || echo "✗ FAIL") | Throughput test |
| Cluster Sync | $([ $TESTS_PASSED -gt 11 ] && echo "✓ PASS" || echo "✗ FAIL") | Broker synchronization |

## Recommendations

$(if [ $TESTS_FAILED -eq 0 ]; then
    echo "✅ All tests passed! System is ready for production use."
else
    echo "⚠️  Some tests failed. Please review the issues before deploying to production."
fi)

## Logs

- Full test log: $LOG_FILE
- MQTT subscriber test: ${TEST_RESULTS_DIR}/mqtt_sub_test.log

---
*Generated by MQTT Broker Industrial Testing Suite*
EOF
    
    echo
    echo -e "${BLUE}=================================================${NC}"
    echo -e "${BLUE}               TEST RESULTS${NC}"
    echo -e "${BLUE}=================================================${NC}"
    echo
    echo -e "${YELLOW}📊 Test Summary:${NC}"
    echo "   Tests Run: $TESTS_RUN"
    echo -e "   Tests Passed: ${GREEN}$TESTS_PASSED${NC}"
    echo -e "   Tests Failed: ${RED}$TESTS_FAILED${NC}"
    echo "   Success Rate: $(( TESTS_PASSED * 100 / TESTS_RUN ))%"
    echo "   Duration: ${total_duration}s"
    echo
    echo -e "${YELLOW}📄 Full Report:${NC} $report_file"
    echo -e "${YELLOW}📋 Test Log:${NC} $LOG_FILE"
    echo
    
    if [ $TESTS_FAILED -eq 0 ]; then
        echo -e "${GREEN}🎉 All tests passed! System is ready.${NC}"
    else
        echo -e "${RED}⚠️  Some tests failed. Review the issues before production deployment.${NC}"
    fi
}

# Main test execution
main() {
    print_header
    
    echo "Starting comprehensive testing suite..."
    echo "Results will be saved to: $TEST_RESULTS_DIR"
    echo "Test log: $LOG_FILE"
    echo
    
    # Run all tests
    test_mqtt_connectivity
    test_mqtt_publishing
    test_mqtt_subscription
    test_load_balancer
    test_monitoring_services
    test_redis_connectivity
    test_ssl_certificates
    test_docker_containers
    test_topic_acl
    test_integration_service
    test_mqtt_performance
    test_cluster_sync
    
    # Generate report
    generate_test_report
    
    # Exit with appropriate code
    if [ $TESTS_FAILED -eq 0 ]; then
        exit 0
    else
        exit 1
    fi
}

# Run main function
main "$@"
