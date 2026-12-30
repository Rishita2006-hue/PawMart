package com.pawmart.backend;

import com.pawmart.backend.config.JwtProperties;
import com.pawmart.backend.config.RazorpayProperties;
import com.pawmart.backend.config.SupabaseProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({JwtProperties.class, SupabaseProperties.class, RazorpayProperties.class})
public class PawMartBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(PawMartBackendApplication.class, args);
    }
}
