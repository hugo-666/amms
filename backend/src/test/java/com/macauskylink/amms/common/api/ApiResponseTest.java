package com.macauskylink.amms.common.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ApiResponseTest {

    @Test
    void okWrapsDataWithSuccessCode() {
        ApiResponse<String> response = ApiResponse.ok("value");
        assertEquals(0, response.code());
        assertEquals("ok", response.message());
        assertEquals("value", response.data());
    }

    @Test
    void failKeepsCodeAndMessage() {
        ApiResponse<String> response = ApiResponse.fail(1001, "not found");
        assertEquals(1001, response.code());
        assertEquals("not found", response.message());
        assertNull(response.data());
    }

    @Test
    void pageResultNormalizesNullRecords() {
        PageResult<String> page = PageResult.of(null, 0, 1, 10);
        assertTrue(page.records().isEmpty());
        assertEquals(1, page.page());
        assertEquals(10, page.size());
    }
}
