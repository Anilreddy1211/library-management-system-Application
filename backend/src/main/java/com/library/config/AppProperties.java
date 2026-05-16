package com.library.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Type-safe configuration properties bound from application.properties
 * Prefix: app
 */
@Configuration
@ConfigurationProperties(prefix = "app")
@Getter
@Setter
public class AppProperties {

    private final Jwt jwt = new Jwt();
    private final OAuth2 oauth2 = new OAuth2();
    private String frontendUrl;

    @Getter @Setter
    public static class Jwt {
        private String secret;
        private long expiration;
        private long refreshExpiration;
    }

    @Getter @Setter
    public static class OAuth2 {
        private List<String> authorizedRedirectUris;
    }
}
