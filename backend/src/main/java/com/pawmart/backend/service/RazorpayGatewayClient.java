package com.pawmart.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pawmart.backend.config.RazorpayProperties;
import com.pawmart.backend.exception.BadRequestException;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

@Component
public class RazorpayGatewayClient {

    private static final String RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders";

    private final RazorpayProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public RazorpayGatewayClient(RazorpayProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(6))
                .build();
    }

    public String createOrder(long amountPaise, String currency, String receipt) {
        if (!properties.isConfigured()) {
            throw new BadRequestException(
                    "Razorpay Test Mode is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env."
            );
        }
        if (!properties.isTestKey()) {
            throw new BadRequestException(
                    "Only Razorpay Test Mode keys (rzp_test_...) are permitted. Live keys are blocked."
            );
        }

        try {
            String credentials = properties.keyId().trim() + ":" + properties.keySecret().trim();
            String basicAuth = "Basic " + Base64.getEncoder()
                    .encodeToString(credentials.getBytes(StandardCharsets.UTF_8));

            String body = objectMapper.writeValueAsString(Map.of(
                    "amount", amountPaise,
                    "currency", currency,
                    "receipt", receipt
            ));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(RAZORPAY_ORDERS_URL))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", basicAuth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BadRequestException("Razorpay declined order creation (HTTP " + response.statusCode() + "). Verify your Test API keys.");
            }

            JsonNode root = objectMapper.readTree(response.body());
            String rzpOrderId = root.path("id").asText("");
            if (rzpOrderId.isBlank()) {
                throw new BadRequestException("Razorpay response did not include an order ID.");
            }
            return rzpOrderId;
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Unable to reach Razorpay Test API. Please try again.");
        }
    }
}
