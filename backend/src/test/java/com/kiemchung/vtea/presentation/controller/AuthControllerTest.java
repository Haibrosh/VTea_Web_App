package com.kiemchung.vtea.presentation.controller;

import com.kiemchung.vtea.application.service.AuthService;
import com.kiemchung.vtea.domain.dto.request.LoginRequest;
import com.kiemchung.vtea.domain.dto.response.LoginResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AccountExpiredException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

/**
 * Unit test cho AuthController.
 */
@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthService authService;

    @InjectMocks
    private AuthController authController;

    private LoginRequest loginRequest;

    @BeforeEach
    void setUp() {
        loginRequest = new LoginRequest();
        loginRequest.setUsername("staff1");
        loginRequest.setPassword("123456");
    }

    @Test
    void login_Success_Returns200() {
        LoginResponse expected = new LoginResponse("jwt-token", "staff1", "ROLE_STAFF");
        when(authService.login(loginRequest)).thenReturn(expected);

        ResponseEntity<?> res = authController.login(loginRequest);

        assertEquals(200, res.getStatusCode().value());
        assertEquals(expected, res.getBody());
    }

    @Test
    void login_DisabledOrLockedAccount_Returns403WithoutServerErrorPrefix() {
        when(authService.login(loginRequest)).thenThrow(new DisabledException("User is disabled"));
        ResponseEntity<?> disabledRes = authController.login(loginRequest);
        assertEquals(403, disabledRes.getStatusCode().value());
        assertEquals("Tài khoản đã bị khóa hoặc ngừng hoạt động!", disabledRes.getBody());

        doThrow(new LockedException("User account is locked")).when(authService).login(loginRequest);
        ResponseEntity<?> lockedRes = authController.login(loginRequest);
        assertEquals(403, lockedRes.getStatusCode().value());
        assertEquals("Tài khoản đã bị khóa hoặc ngừng hoạt động!", lockedRes.getBody());
    }

    @Test
    void login_BadCredentials_Returns401() {
        when(authService.login(loginRequest)).thenThrow(new BadCredentialsException("Bad credentials"));

        ResponseEntity<?> res = authController.login(loginRequest);

        assertEquals(401, res.getStatusCode().value());
        assertEquals("Sai username hoặc password!", res.getBody());
    }

    @Test
    void login_OtherAuthenticationException_Returns401() {
        when(authService.login(loginRequest)).thenThrow(new AccountExpiredException("Expired"));

        ResponseEntity<?> res = authController.login(loginRequest);

        assertEquals(401, res.getStatusCode().value());
        assertEquals("Xác thực không thành công!", res.getBody());
    }

    @Test
    void login_UnexpectedException_Returns500() {
        when(authService.login(loginRequest)).thenThrow(new RuntimeException("DB error"));

        ResponseEntity<?> res = authController.login(loginRequest);

        assertEquals(500, res.getStatusCode().value());
        assertEquals("Lỗi server: DB error", res.getBody());
    }
}
