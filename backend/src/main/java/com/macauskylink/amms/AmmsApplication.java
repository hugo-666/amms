package com.macauskylink.amms;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AmmsApplication {

    public static void main(String[] args) {
        SpringApplication.run(AmmsApplication.class, args);
    }
}
