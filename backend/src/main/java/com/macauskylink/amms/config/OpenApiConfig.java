package com.macauskylink.amms.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * OpenAPI 文档：http://localhost:8080/swagger-ui.html
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI ammsOpenApi() {
        return new OpenAPI().info(new Info()
                .title("AMMS API")
                .version("v1")
                .description("AMMS 航空维修管理系统后端接口"));
    }
}
