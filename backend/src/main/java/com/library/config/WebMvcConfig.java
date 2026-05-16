package com.library.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Additional Spring MVC configuration.
 * CORS is handled in SecurityConfig via CorsConfigurationSource bean.
 * This class is kept for any future MVC customisation (interceptors, message converters, etc.)
 */
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {
    // CORS is centrally configured in SecurityConfig.corsConfigurationSource()
    
}
